import fs from 'node:fs';
import path from 'node:path';
import { readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';
import {
  ANIME_BOT_USER_AGENT,
  fetchWithRetryBackoff,
  filterNetflixJapanRows,
  parseAnimeYoutubePvRss,
  parseKitsuTrending,
  parseNetflixTsv,
  parseNiconicoSnapshot,
  parseSyoboiRssJson,
  purgeExpiredYoutubeCache,
  resolveCurrentAnnictSeason,
  runSerialWithDelay,
  sanitizeAnnictWorks,
} from '../src/lib/animeSyncCore.mjs';

const snapshotPath = path.join(process.cwd(), 'src', 'data', 'liveAnimeSourcesSnapshot.json');
const prev = readSnapshot(snapshotPath);
const nowIso = new Date().toISOString();

async function syncAnnict() {
  const token = (process.env.ANNICT_ACCESS_TOKEN ?? '').trim();
  const season = resolveCurrentAnnictSeason();
  if (!token) {
    console.log('- Annict API: ANNICT_ACCESS_TOKEN 未設定のためスキップ');
    return { status: 'skipped-no-token', season, works: prev.annict?.works ?? [] };
  }
  try {
    const url = `https://api.annict.com/v1/works?filter_season=${encodeURIComponent(season)}&sort_watchers_count=desc&per_page=30`;
    const res = await fetchWithRetryBackoff(url, {
      headers: { Authorization: `Bearer ${token}` },
      timeoutMs: 12000,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const works = sanitizeAnnictWorks(data.works ?? []);
    console.log(`✓ Annict API (${season}): ${works.length}作品取得（画像URL除外済み）`);
    return { status: 'ok', season, works };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`✗ Annict API 失敗（既存保持）: ${message}`);
    return { status: 'error', season, works: prev.annict?.works ?? [], error: message };
  }
}

async function syncSyoboi() {
  try {
    const [todayTomorrowRes, highlightsRes] = await runSerialWithDelay(
      [
        () =>
          fetchWithRetryBackoff('https://cal.syoboi.jp/rss2.php?alt=json&days=2', {
            timeoutMs: 12000,
            maxRetries: 1,
          }),
        () =>
          fetchWithRetryBackoff('https://cal.syoboi.jp/rss2.php?alt=json&days=7&filter=1', {
            timeoutMs: 12000,
            maxRetries: 1,
          }),
      ],
      1250,
    );
    if (!todayTomorrowRes.ok) throw new Error(`rss2 days=2 HTTP ${todayTomorrowRes.status}`);
    if (!highlightsRes.ok) throw new Error(`rss2 days=7 HTTP ${highlightsRes.status}`);
    const todayTomorrow = parseSyoboiRssJson(await todayTomorrowRes.json(), 35);
    const highlights7Days = parseSyoboiRssJson(await highlightsRes.json(), 35);
    console.log(
      `✓ しょぼいカレンダー（直列1.25s待機）: 直近=${todayTomorrow.length}件 / 新番組・最終回=${highlights7Days.length}件`,
    );
    return {
      status: 'ok',
      fetchedAt: nowIso,
      todayTomorrow,
      highlights7Days,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`✗ しょぼいカレンダー失敗（既存キャッシュ保持）: ${message}`);
    return {
      status: prev.syoboi?.todayTomorrow?.length ? 'cached' : 'error',
      fetchedAt: prev.syoboi?.fetchedAt,
      todayTomorrow: prev.syoboi?.todayTomorrow ?? [],
      highlights7Days: prev.syoboi?.highlights7Days ?? [],
      error: message,
    };
  }
}

async function syncNetflix() {
  let globalEntries = prev.netflix?.globalNonEnglishTop10 ?? [];
  let japanEntries = prev.netflix?.japanTop10 ?? [];
  let latestWeek = prev.netflix?.latestWeek;
  let globalOk = false;
  let japanOk = false;
  const errors = [];

  try {
    const res = await fetchWithRetryBackoff(
      'https://www.netflix.com/tudum/top10/data/all-weeks-global.tsv',
      { timeoutMs: 20000, maxRetries: 1 },
    );
    if (!res.ok) throw new Error(`Global TSV HTTP ${res.status}`);
    const parsed = parseNetflixTsv(await res.text(), 15);
    if (parsed.entries.length > 0) {
      globalEntries = parsed.entries;
      latestWeek = parsed.latestWeek ?? latestWeek;
      globalOk = true;
    }
  } catch (err) {
    errors.push(`global: ${err instanceof Error ? err.message : String(err)}`);
  }

  try {
    const res = await fetchWithRetryBackoff(
      'https://www.netflix.com/tudum/top10/data/all-weeks-countries.tsv',
      { timeoutMs: 30000, maxRetries: 0 },
    );
    if (!res.ok) throw new Error(`Countries TSV HTTP ${res.status}`);
    const parsedJp = filterNetflixJapanRows(await res.text(), 15);
    if (parsedJp.entries.length > 0) {
      japanEntries = parsedJp.entries;
      latestWeek = parsedJp.latestWeek ?? latestWeek;
      japanOk = true;
    }
  } catch (err) {
    errors.push(`japan: ${err instanceof Error ? err.message : String(err)}`);
  }

  const status = globalOk && japanOk ? 'ok' : globalOk || japanOk ? 'partial' : globalEntries.length ? 'cached' : 'error';
  console.log(
    `✓ Netflix Tudum TSV (${status}): week=${latestWeek ?? '-'} / global=${globalEntries.length}件 / japan=${japanEntries.length}件`,
  );
  return {
    status,
    ...(latestWeek ? { latestWeek } : {}),
    japanTop10: japanEntries,
    globalNonEnglishTop10: globalEntries,
    ...(errors.length > 0 ? { error: errors.join('; ') } : {}),
  };
}

async function syncNiconicoAnime() {
  const sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10) + 'T00:00:00+09:00';
  const baseParams = `q=${encodeURIComponent('アニメ')}&targets=tagsExact&fields=contentId,title,viewCounter,commentCounter,mylistCounter,startTime&filters[startTime][gte]=${encodeURIComponent(sinceDate)}&_limit=15&_context=animegame-blog`;
  try {
    const [viewsRes, commentsRes] = await runSerialWithDelay(
      [
        () => fetchWithRetryBackoff(`https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search?${baseParams}&_sort=-viewCounter`, { timeoutMs: 12000 }),
        () => fetchWithRetryBackoff(`https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search?${baseParams}&_sort=-commentCounter`, { timeoutMs: 12000 }),
      ],
      400,
    );
    if (!viewsRes.ok || !commentsRes.ok) {
      throw new Error(`HTTP views=${viewsRes.status} comments=${commentsRes.status}`);
    }
    const byViews = parseNiconicoSnapshot(await viewsRes.json(), 15);
    const byComments = parseNiconicoSnapshot(await commentsRes.json(), 15);
    console.log(`✓ ニコニコ動画（アニメ・直近30日）: 再生=${byViews.length}件 / コメ=${byComments.length}件`);
    return { status: 'ok', byViews, byComments };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`✗ ニコニコ動画アニメ同期失敗（既存保持）: ${message}`);
    return {
      status: prev.niconico?.byViews?.length ? 'cached' : 'error',
      byViews: prev.niconico?.byViews ?? [],
      byComments: prev.niconico?.byComments ?? [],
      error: message,
    };
  }
}

async function syncKitsu() {
  try {
    const res = await fetchWithRetryBackoff('https://kitsu.app/api/edge/trending/anime?limit=15', {
      timeoutMs: 12000,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const trending = parseKitsuTrending(await res.json(), 15);
    console.log(`✓ Kitsu Trending: ${trending.length}作品`);
    return { status: 'ok', trending };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`✗ Kitsu Trending 失敗（既存保持）: ${message}`);
    return {
      status: prev.kitsu?.trending?.length ? 'cached' : 'error',
      trending: prev.kitsu?.trending ?? [],
      error: message,
    };
  }
}

async function syncYoutubePvCache() {
  const purged = purgeExpiredYoutubeCache(prev.youtubePvCache?.entries ?? [], Date.now(), 30);
  const cfgPath = path.join(process.cwd(), 'config', 'anime-pv-channels.json');
  let channels = [];
  try {
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      channels = Array.isArray(parsed?.channels)
        ? parsed.channels.filter((c) => c?.enabled && c?.channelId)
        : [];
    }
  } catch {
    channels = [];
  }

  if (channels.length === 0) {
    return { status: 'skipped-no-key', entries: purged };
  }

  const fetchedEntries = [];
  let okCount = 0;
  for (const ch of channels) {
    try {
      const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(ch.channelId)}`;
      const res = await fetchWithRetryBackoff(url, { timeoutMs: 9000, maxRetries: 1 });
      if (!res.ok) continue;
      const xml = await res.text();
      const parsed = parseAnimeYoutubePvRss(xml, ch.name, nowIso, 6);
      fetchedEntries.push(...parsed);
      okCount += 1;
    } catch {
      // Skip individual channel errors cleanly
    }
  }

  const byId = new Map();
  for (const entry of [...fetchedEntries, ...purged]) {
    if (!entry?.videoId || byId.has(entry.videoId)) continue;
    byId.set(entry.videoId, entry);
  }
  const merged = Array.from(byId.values())
    .sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')))
    .slice(0, 60);

  const status =
    okCount === channels.length ? 'ok' : okCount > 0 ? 'partial' : merged.length > 0 ? 'cached' : 'error';
  console.log(`✓ 公式アニメYouTube PV RSS (${status}): ${okCount}/${channels.length}ch / 合計${merged.length}動画`);
  return { status, entries: merged };
}

console.log(`商用安全アニメデータ同期開始 (UA: ${ANIME_BOT_USER_AGENT})`);
const [annict, syoboi, netflix, niconico, kitsu, youtubePvCache] = await Promise.all([
  syncAnnict(),
  syncSyoboi(),
  syncNetflix(),
  syncNiconicoAnime(),
  syncKitsu(),
  syncYoutubePvCache(),
]);

writeSnapshot(snapshotPath, {
  fetchedAt: nowIso,
  annict,
  syoboi,
  netflix,
  niconico,
  kitsu,
  youtubePvCache,
});
console.log('商用安全アニメデータ同期完了 → src/data/liveAnimeSourcesSnapshot.json');
