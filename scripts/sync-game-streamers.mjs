import fs from 'node:fs';
import path from 'node:path';
import { readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';
import {
  ANIME_BOT_USER_AGENT,
  fetchWithRetryBackoff,
  parseNiconicoSnapshot,
  runSerialWithDelay,
} from '../src/lib/animeSyncCore.mjs';
import {
  aggregateTwitchStreamsAnonymously,
  isNonGameYoutubeEntry,
  parseYoutubeChannelRssXml,
  purgeExpiredYoutubeStreamerItems,
  sanitizeTwitchClips,
} from '../src/lib/gameStreamerSyncCore.mjs';
import { matchGameTitleFromText } from '../src/lib/gameTitleMatcherCore.mjs';

const rootDir = process.cwd();
const snapshotPath = path.join(rootDir, 'src', 'data', 'liveGameStreamersSnapshot.json');
const steamSnapshotPath = path.join(rootDir, 'src', 'data', 'liveSteamSnapshot.json');
const channelsConfigPath = path.join(rootDir, 'config', 'game-streamers.json');

const prev = readSnapshot(snapshotPath);
const nowIso = new Date().toISOString();
const jstDateStr = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);

function loadExtraSteamTitles() {
  try {
    if (!fs.existsSync(steamSnapshotPath)) return [];
    const steam = JSON.parse(fs.readFileSync(steamSnapshotPath, 'utf8'));
    const all = [
      ...(steam.topSellers ?? []),
      ...(steam.specials ?? []),
      ...(steam.newReleases ?? []),
      ...(steam.appDetails ?? []),
    ];
    return all
      .filter((x) => x && x.name && x.appId)
      .map((x) => ({ name: x.name, appId: x.appId }));
  } catch {
    return [];
  }
}

async function syncTwitch() {
  const clientId = (process.env.TWITCH_CLIENT_ID ?? '').trim();
  const clientSecret = (process.env.TWITCH_CLIENT_SECRET ?? '').trim();
  if (!clientId || !clientSecret) {
    console.log('- Twitch Helix API: TWITCH_CLIENT_ID/SECRET 未設定のためスキップ');
    return {
      status: 'skipped-no-credentials',
      language: 'ja',
      topGames: prev.twitch?.topGames ?? [],
      clips: prev.twitch?.clips ?? [],
      gameContinuityHistory: prev.twitch?.gameContinuityHistory ?? {},
    };
  }
  try {
    const tokenRes = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'client_credentials',
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!tokenRes.ok) throw new Error(`Twitch OAuth HTTP ${tokenRes.status}`);
    const { access_token: accessToken } = await tokenRes.json();
    const authHeaders = {
      'Client-Id': clientId,
      Authorization: `Bearer ${accessToken}`,
      'User-Agent': ANIME_BOT_USER_AGENT,
    };

    const streamsRes = await fetchWithRetryBackoff(
      'https://api.twitch.tv/helix/streams?language=ja&first=100',
      { headers: authHeaders, timeoutMs: 12000 },
    );
    if (!streamsRes.ok) throw new Error(`Twitch Get Streams HTTP ${streamsRes.status}`);
    const streamsJson = await streamsRes.json();
    const { topGames, gameContinuityHistory } = aggregateTwitchStreamsAnonymously(
      streamsJson.data ?? [],
      prev.twitch?.gameContinuityHistory ?? {},
      jstDateStr,
      25,
    );

    const startedAt = new Date(Date.now() - 7 * 86400000).toISOString();
    const clipPool = [];
    for (const game of topGames.slice(0, 5)) {
      const clipRes = await fetchWithRetryBackoff(
        `https://api.twitch.tv/helix/clips?game_id=${encodeURIComponent(game.gameId)}&first=5&started_at=${encodeURIComponent(startedAt)}`,
        { headers: authHeaders, timeoutMs: 10000 },
      );
      if (clipRes.ok) {
        const clipJson = await clipRes.json();
        for (const c of clipJson.data ?? []) {
          clipPool.push({ ...c, game_name: game.gameName });
        }
      }
    }
    const clips = sanitizeTwitchClips(clipPool, 15);
    console.log(`✓ Twitch Helix (匿名集計): ゲーム=${topGames.length}件 / クリップ=${clips.length}件`);
    return {
      status: 'ok',
      language: 'ja',
      topGames,
      clips,
      gameContinuityHistory,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`✗ Twitch Helix 失敗（既存匿名集計保持）: ${message}`);
    return {
      status: prev.twitch?.topGames?.length ? 'cached' : 'error',
      language: 'ja',
      topGames: prev.twitch?.topGames ?? [],
      clips: prev.twitch?.clips ?? [],
      gameContinuityHistory: prev.twitch?.gameContinuityHistory ?? {},
      error: message,
    };
  }
}

async function syncYoutubeStandalone(extraSteamTitles) {
  let channels = [];
  try {
    const cfg = JSON.parse(fs.readFileSync(channelsConfigPath, 'utf8'));
    channels = (cfg.channels ?? []).filter((c) => c.enabled && c.platform === 'youtube');
  } catch (err) {
    console.warn(`✗ config/game-streamers.json 読込失敗: ${err.message}`);
  }

  const freshItems = [];
  let okCount = 0;
  for (const ch of channels) {
    try {
      const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(ch.channelId)}`;
      const res = await fetchWithRetryBackoff(rssUrl, { timeoutMs: 10000, maxRetries: 1 });
      if (!res.ok) continue;
      const parsed = parseYoutubeChannelRssXml(await res.text(), {
        channelId: ch.channelId,
        displayName: ch.displayName,
        fetchedAt: nowIso,
        maxItems: 4,
      });
      for (const item of parsed) {
        item.matchedGame = matchGameTitleFromText(item.title, extraSteamTitles);
        if (!isNonGameYoutubeEntry(item.title, item.url, item.matchedGame)) {
          freshItems.push(item);
        }
      }
      okCount += 1;
    } catch {
      // Skip failing individual channel gracefully
    }
  }

  // Optional videos.list batch enrichment (NEVER calls search.list)
  let enrichedWithApi = false;
  const ytApiKey = (process.env.YOUTUBE_API_KEY ?? '').trim();
  if (ytApiKey && freshItems.length > 0) {
    try {
      const ids = Array.from(new Set(freshItems.map((i) => i.videoId))).slice(0, 50);
      const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics,liveStreamingDetails&id=${encodeURIComponent(ids.join(','))}&key=${encodeURIComponent(ytApiKey)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (res.ok) {
        const json = await res.json();
        const statsMap = new Map();
        for (const v of json.items ?? []) {
          statsMap.set(v.id, v);
        }
        for (const item of freshItems) {
          const st = statsMap.get(item.videoId);
          if (!st) continue;
          const views = Number(st.statistics?.viewCount);
          const ccu = Number(st.liveStreamingDetails?.concurrentViewers);
          item.viewCount = Number.isFinite(views) ? views : null;
          item.concurrentViewers = Number.isFinite(ccu) ? ccu : null;
        }
        enrichedWithApi = true;
      } else {
        console.warn(`⚠ YouTube videos.list 失敗 (HTTP ${res.status}): RSSのみで継続`);
      }
    } catch (err) {
      console.warn(
        `⚠ YouTube videos.list 失敗 (${err instanceof Error ? err.message : String(err)}): RSSのみで継続`,
      );
    }
  }

  const existing = purgeExpiredYoutubeStreamerItems(
    prev.youtubeStandalone?.items ?? [],
    Date.now(),
    30,
  );
  const existingById = new Map(existing.map((item) => [item.videoId, item]));
  const byId = new Map();
  for (const item of freshItems) {
    const prevItem = existingById.get(item.videoId);
    if (prevItem) {
      if (item.viewCount == null && prevItem.viewCount != null) {
        item.viewCount = prevItem.viewCount;
      }
      if (item.concurrentViewers == null && prevItem.concurrentViewers != null) {
        item.concurrentViewers = prevItem.concurrentViewers;
      }
    }
    if (!byId.has(item.videoId)) {
      byId.set(item.videoId, item);
    }
  }
  for (const item of existing) {
    if (!byId.has(item.videoId)) {
      byId.set(item.videoId, item);
    }
  }
  const merged = purgeExpiredYoutubeStreamerItems(Array.from(byId.values()), Date.now(), 30)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 40);

  const matchedCount = merged.filter((i) => i.matchedGame !== null).length;
  const status =
    okCount === channels.length && okCount > 0
      ? 'ok'
      : okCount > 0
        ? 'partial'
        : merged.length > 0
          ? 'cached'
          : 'error';
  console.log(
    `✓ YouTube無料RSS（独立表示・0ユニット）: ${okCount}/${channels.length}ch / 保持=${merged.length}件 (ゲーム推定=${matchedCount}件, API補完=${enrichedWithApi})`,
  );

  return {
    status,
    enrichedWithApi,
    items: merged,
  };
}

async function syncNiconicoGameVideos() {
  const sinceDate =
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10) + 'T00:00:00+09:00';
  const baseParams = `q=${encodeURIComponent('実況プレイ動画')}&targets=tagsExact&fields=contentId,title,viewCounter,commentCounter,mylistCounter,startTime&filters[startTime][gte]=${encodeURIComponent(sinceDate)}&_limit=15&_context=animegame-blog`;
  try {
    const [viewsRes, commentsRes] = await runSerialWithDelay(
      [
        () =>
          fetchWithRetryBackoff(
            `https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search?${baseParams}&_sort=-viewCounter`,
            { timeoutMs: 12000 },
          ),
        () =>
          fetchWithRetryBackoff(
            `https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search?${baseParams}&_sort=-commentCounter`,
            { timeoutMs: 12000 },
          ),
      ],
      400,
    );
    if (!viewsRes.ok || !commentsRes.ok) {
      throw new Error(`HTTP views=${viewsRes.status} comments=${commentsRes.status}`);
    }
    const byViews = parseNiconicoSnapshot(await viewsRes.json(), 15);
    const byComments = parseNiconicoSnapshot(await commentsRes.json(), 15);
    console.log(`✓ ニコニコ動画（実況プレイ・直近30日）: 再生=${byViews.length}件 / コメ=${byComments.length}件`);
    return { status: 'ok', byViews, byComments };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`✗ ニコニコ実況同期失敗（既存保持）: ${message}`);
    return {
      status: prev.niconicoGameVideos?.byViews?.length ? 'cached' : 'error',
      byViews: prev.niconicoGameVideos?.byViews ?? [],
      byComments: prev.niconicoGameVideos?.byComments ?? [],
      error: message,
    };
  }
}

console.log('ゲーム配信者データ同期開始...');
const extraTitles = loadExtraSteamTitles();
const [twitch, youtubeStandalone, niconicoGameVideos] = await Promise.all([
  syncTwitch(),
  syncYoutubeStandalone(extraTitles),
  syncNiconicoGameVideos(),
]);

writeSnapshot(snapshotPath, {
  fetchedAt: nowIso,
  twitch,
  youtubeStandalone,
  niconicoGameVideos,
});
console.log('ゲーム配信者データ同期完了 → src/data/liveGameStreamersSnapshot.json');
