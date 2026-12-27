import fs from 'node:fs';
import path from 'node:path';
import { readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';
import {
  ANIME_BOT_USER_AGENT,
  extractAnimeTitleFromVideoTitle,
  extractNewsSearchKeywordsFromFeeds,
  fetchWithRetryBackoff,
  filterNetflixJapanRows,
  mergeSpotlightDossier,
  parseAniListBatchPayload,
  parseAniListDeepDossierPayload,
  parseAniListNewsTopicMediaMatch,
  parseAniListNextSeasonPayload,
  parseAnimeYoutubePvRss,
  parseKitsuTrending,
  parseKitsuWorkSearch,
  parseMediaWikiExtractPayload,
  parseNetflixTsv,
  parseNiconicoSnapshot,
  parseNiconicoWorkReaction,
  parseSyoboiRssJson,
  parseWikipediaSpotlightSections,
  parseWikipediaSummaryPayload,
  purgeExpiredYoutubeCache,
  resolveCurrentAniListSeason,
  resolveCurrentAnnictSeason,
  resolveNextAniListSeason,
  runSerialWithDelay,
  sanitizeAnnictWorks,
} from '../src/lib/animeSyncCore.mjs';
import {
  extractCleanDisplayTitle,
  normalizeAnimeWorkKey,
} from '../src/lib/mediaCommerceCore.mjs';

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

async function syncAniList() {
  const flag = (process.env.ENABLE_ANILIST ?? '').trim().toLowerCase();
  const { season, seasonYear } = resolveCurrentAniListSeason();
  const next = resolveNextAniListSeason();
  if (flag === '0' || flag === 'false') {
    console.log('- AniList GraphQL API: ENABLE_ANILIST 無効化設定のためスキップ');
    return {
      status: 'skipped-disabled',
      season,
      seasonYear,
      works: prev.anilist?.works ?? [],
      nextSeason: prev.anilist?.nextSeason ?? next.season,
      nextSeasonYear: prev.anilist?.nextSeasonYear ?? next.seasonYear,
      nextSeasonWorks: prev.anilist?.nextSeasonWorks ?? [],
    };
  }
  const query = `query ($season: MediaSeason, $seasonYear: Int, $nextSeason: MediaSeason, $nextSeasonYear: Int, $country: CountryCode) {
    seasonal: Page(page: 1, perPage: 50) {
      media(type: ANIME, season: $season, seasonYear: $seasonYear, status_in: [RELEASING, FINISHED], sort: [POPULARITY_DESC], countryOfOrigin: $country, isAdult: false) {
        id title { native romaji english } averageScore meanScore popularity trending episodes format status season seasonYear
        externalLinks { site url type }
        studios(isMain: true) { nodes { name } }
        trailer { id site }
      }
    }
    seasonalPage2: Page(page: 2, perPage: 35) {
      media(type: ANIME, season: $season, seasonYear: $seasonYear, status_in: [RELEASING, FINISHED], sort: [POPULARITY_DESC], countryOfOrigin: $country, isAdult: false) {
        id title { native romaji english } averageScore meanScore popularity trending episodes format status season seasonYear
        externalLinks { site url type }
        studios(isMain: true) { nodes { name } }
        trailer { id site }
      }
    }
    trending: Page(page: 1, perPage: 25) {
      media(type: ANIME, status: RELEASING, sort: [TRENDING_DESC, POPULARITY_DESC], countryOfOrigin: $country, isAdult: false) {
        id title { native romaji english } averageScore meanScore popularity trending episodes format status season seasonYear
        externalLinks { site url type }
        studios(isMain: true) { nodes { name } }
        trailer { id site }
      }
    }
    nextSeason: Page(page: 1, perPage: 15) {
      media(type: ANIME, season: $nextSeason, seasonYear: $nextSeasonYear, sort: [POPULARITY_DESC], countryOfOrigin: $country, isAdult: false) {
        id title { native } popularity favourites episodes format source genres
        startDate { year month day }
        studios(isMain: true) { nodes { name } }
        trailer { id site }
        externalLinks { site url type }
        relations { edges { relationType(version: 2) node { type } } }
      }
    }
  }`;
  try {
    const res = await fetchWithRetryBackoff('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query,
        variables: {
          season,
          seasonYear,
          nextSeason: next.season,
          nextSeasonYear: next.seasonYear,
          country: 'JP',
        },
      }),
      timeoutMs: 15000,
      maxRetries: 1,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    const works = parseAniListBatchPayload(payload, 95);
    const nextSeasonWorks = parseAniListNextSeasonPayload(payload, 15);

    // Verify up to 10 next-season trailers via YouTube oEmbed (14-day cache reuse)
    const prevNextById = new Map(
      (prev.anilist?.nextSeasonWorks ?? []).map((w) => [w.id, w]),
    );
    const TTL_MS = 14 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();
    let nextVerifiedCount = 0;
    let checks = 0;
    for (const item of nextSeasonWorks) {
      if (!item.trailerYoutubeId) continue;
      const prevItem = prevNextById.get(item.id);
      if (
        prevItem?.verifiedTrailer?.videoId === item.trailerYoutubeId &&
        prevItem.verifiedTrailer.verifiedAt &&
        nowMs - Date.parse(prevItem.verifiedTrailer.verifiedAt) <= TTL_MS
      ) {
        item.verifiedTrailer = prevItem.verifiedTrailer;
        nextVerifiedCount += 1;
        continue;
      }
      if (checks >= 10) continue;
      checks += 1;
      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
          `https://www.youtube.com/watch?v=${item.trailerYoutubeId}`,
        )}&format=json`;
        const oeRes = await fetchWithRetryBackoff(oembedUrl, {
          timeoutMs: 8000,
          maxRetries: 1,
        });
        if (oeRes.ok) {
          const oe = await oeRes.json();
          item.verifiedTrailer = {
            videoId: item.trailerYoutubeId,
            title: String(oe?.title || `${item.nativeTitle} 公式PV`).trim(),
            channelName: String(oe?.author_name || '公式YouTube').trim(),
            verifiedAt: nowIso,
          };
          nextVerifiedCount += 1;
        }
      } catch {
        // Leave verifiedTrailer null
      }
    }

    console.log(
      `✓ AniList GraphQL (${season} ${seasonYear}): 今期=${works.length}作品 / 来期(${next.season} ${next.seasonYear})=${nextSeasonWorks.length}作品 (PV検証=${nextVerifiedCount}本・画像URL除外済み)`,
    );
    return {
      status: 'ok',
      season,
      seasonYear,
      works,
      nextSeason: next.season,
      nextSeasonYear: next.seasonYear,
      nextSeasonWorks,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`✗ AniList GraphQL 失敗（既存キャッシュ保持）: ${message}`);
    return {
      status: prev.anilist?.works?.length ? 'cached' : 'error',
      season,
      seasonYear,
      works: prev.anilist?.works ?? [],
      nextSeason: prev.anilist?.nextSeason ?? next.season,
      nextSeasonYear: prev.anilist?.nextSeasonYear ?? next.seasonYear,
      nextSeasonWorks: prev.anilist?.nextSeasonWorks ?? [],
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
    const matchedTitle = entry.matchedTitle ?? extractAnimeTitleFromVideoTitle(entry.title);
    byId.set(entry.videoId, {
      ...entry,
      ...(matchedTitle ? { matchedTitle } : {}),
    });
  }
  const merged = Array.from(byId.values())
    .sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')))
    .slice(0, 60);

  // Optional 1-unit YouTube Data API v3 batch stats enrichment (30-day TTL enforced above)
  const ytKey = (process.env.YOUTUBE_API_KEY ?? '').trim();
  let enrichedCount = 0;
  if (ytKey && merged.length > 0) {
    try {
      const ids = merged.slice(0, 50).map((e) => e.videoId).filter(Boolean);
      const statsUrl = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(ids.join(','))}&key=${encodeURIComponent(ytKey)}`;
      const statsRes = await fetchWithRetryBackoff(statsUrl, { timeoutMs: 12000, maxRetries: 1 });
      if (statsRes.ok) {
        const statsJson = await statsRes.json();
        const statsMap = new Map();
        for (const item of Array.isArray(statsJson?.items) ? statsJson.items : []) {
          const vc = Number(item?.statistics?.viewCount);
          if (item?.id && Number.isFinite(vc) && vc >= 0) {
            statsMap.set(String(item.id), vc);
          }
        }
        for (const entry of merged) {
          if (statsMap.has(entry.videoId)) {
            entry.viewCount = statsMap.get(entry.videoId);
            entry.fetchedAt = nowIso;
            enrichedCount += 1;
          }
        }
        console.log(`✓ YouTube Data API v3 PV再生数補完: ${enrichedCount}/${ids.length}件`);
      } else {
        console.warn(`✗ YouTube Data API v3 PV再生数補完スキップ: HTTP ${statsRes.status}`);
      }
    } catch {
      console.warn('✗ YouTube Data API v3 PV再生数補完失敗（RSSのみ継続）');
    }
  }

  // Verify up to 8 newest distinct-work entries via YouTube oEmbed (drop unembeddable 401/403/404)
  const seenWorkNorms = new Set();
  const droppedIds = new Set();
  let oembedChecks = 0;
  for (const entry of merged) {
    if (oembedChecks >= 8) break;
    if (entry.oembedVerified === true) {
      const k = normForTrailerMatch(entry.matchedTitle ?? entry.title);
      if (k) seenWorkNorms.add(k);
      continue;
    }
    const workKey = normForTrailerMatch(entry.matchedTitle ?? entry.title);
    if (workKey && seenWorkNorms.has(workKey)) continue;
    if (workKey) seenWorkNorms.add(workKey);
    oembedChecks += 1;
    try {
      const oeRes = await fetchWithRetryBackoff(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(
          `https://www.youtube.com/watch?v=${entry.videoId}`,
        )}&format=json`,
        { timeoutMs: 8000, maxRetries: 0 },
      );
      if (oeRes.ok) {
        entry.oembedVerified = true;
      } else if (oeRes.status === 401 || oeRes.status === 403 || oeRes.status === 404) {
        droppedIds.add(entry.videoId);
      }
    } catch {
      // Leave unverified on transient network error
    }
  }
  const finalMerged =
    droppedIds.size > 0 ? merged.filter((e) => !droppedIds.has(e.videoId)) : merged;

  const status =
    okCount === channels.length ? 'ok' : okCount > 0 ? 'partial' : finalMerged.length > 0 ? 'cached' : 'error';
  console.log(`✓ 公式アニメYouTube PV RSS (${status}): ${okCount}/${channels.length}ch / 合計${finalMerged.length}動画`);
  return { status, entries: finalMerged };
}

const WORK_PROFILE_SKIP_PATTERN = /特別編成|特番|放送休止|声優と夜あそび|関連特番|X年後の関係者たち|WEBラジオ|生配信|大忘年会/i;
const WORK_PROFILE_CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const FORCE_REFRESH_PROFILES = process.argv.includes('--refresh-profiles');

async function fetchWikipediaSummaryForTitle(title) {
  const extractCandidates = [title, `${title} (漫画)`, `${title} (アニメ)`];
  for (const cand of extractCandidates) {
    try {
      const apiUrl = `https://ja.wikipedia.org/w/api.php?action=query&format=json&prop=extracts&explaintext=1&exchars=1000&redirects=1&titles=${encodeURIComponent(cand)}`;
      const res = await fetchWithRetryBackoff(apiUrl, { timeoutMs: 10000, maxRetries: 1 });
      if (!res.ok) continue;
      const parsed = parseMediaWikiExtractPayload(await res.json());
      if (parsed) return parsed;
    } catch {
      // Fall through to next candidate / REST summary
    }
  }
  const restCandidates = [title, `${title}_(漫画)`, `${title}_(アニメ)`];
  for (const cand of restCandidates) {
    try {
      const url = `https://ja.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cand)}`;
      const res = await fetchWithRetryBackoff(url, { timeoutMs: 10000, maxRetries: 1 });
      if (!res.ok) continue;
      const parsed = parseWikipediaSummaryPayload(await res.json());
      if (parsed) return parsed;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

async function fetchKitsuMetadataForTitle(title) {
  const endpoints = [
    `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(title)}&page[limit]=3&include=categories&fields[categories]=title`,
    `https://kitsu.app/api/edge/anime?filter[text]=${encodeURIComponent(title)}&page[limit]=3&include=categories&fields[categories]=title`,
  ];
  for (const url of endpoints) {
    try {
      const res = await fetchWithRetryBackoff(url, { timeoutMs: 10000, maxRetries: 1 });
      if (!res.ok) continue;
      const parsed = parseKitsuWorkSearch(await res.json(), title);
      if (parsed) return parsed;
    } catch {
      // Fallback to next host
    }
  }
  return null;
}

function collectCandidateAnimeTitles(sources, maxCount = 56) {
  const targets = [];
  const seenKeys = new Set();

  const push = (rawTitle, allowAscii = false) => {
    if (targets.length >= maxCount) return;
    if (typeof rawTitle !== 'string') return;
    if (!allowAscii && !/[\u3040-\u30ff\u3400-\u9fff]/.test(rawTitle)) return;
    if (WORK_PROFILE_SKIP_PATTERN.test(rawTitle)) return;
    const cleaned = extractCleanDisplayTitle(
      rawTitle.replace(/\s*(?:第\s*[\d一二三四五六七八九十百〇零]+\s*話|[\d一二三四五六七八九十百〇零]+話|#\d+|EP\.?\s*\d+)[\s\S]*$/i, ''),
    )
      .replace(/[\s(（\[【]+$/g, '')
      .trim();
    const shortCleaned = cleaned.length > 48 ? cleaned.split(/\s+/)[0]?.slice(0, 48) || cleaned.slice(0, 48) : cleaned;
    const workKey = normalizeAnimeWorkKey(shortCleaned);
    if (!shortCleaned || shortCleaned.length < 2 || !workKey) return;
    if (seenKeys.has(workKey)) return;
    seenKeys.add(workKey);
    targets.push({ workKey, title: shortCleaned });
  };

  for (const w of (sources.annict?.works ?? []).slice(0, 25)) {
    push(w?.title);
  }
  for (const v of [...(sources.niconico?.byViews ?? []), ...(sources.niconico?.byComments ?? [])]) {
    push(v?.title);
  }
  for (const e of sources.netflix?.japanTop10 ?? []) {
    push(e?.showTitle);
  }
  // Known English Netflix anime localized
  if ((sources.netflix?.japanTop10 ?? []).some((e) => /apothecary/i.test(e?.showTitle ?? ''))) {
    push('薬屋のひとりごと');
  }
  if ((sources.netflix?.japanTop10 ?? []).some((e) => /fool\s*night/i.test(e?.showTitle ?? ''))) {
    push('フールナイト');
  }
  // Prioritize first 15 unique non-rerun broadcast slots so anime-vod-broadcast-guide has full metadata & PVs
  for (const b of (sources.syoboi?.todayTomorrow ?? [])) {
    if (b?.flagLabel === '再放送') continue;
    push(b?.title, true);
  }
  for (const b of (sources.syoboi?.highlights7Days ?? [])) {
    if (b?.flagLabel === '再放送') continue;
    push(b?.title);
  }
  for (const pv of sources.youtubePvCache?.entries ?? []) {
    if (pv?.matchedTitle) push(pv.matchedTitle);
  }
  for (const k of sources.kitsu?.trending ?? []) {
    if (k?.japaneseTitle) push(k.japaneseTitle);
  }
  for (const w of sources.anilist?.works ?? []) {
    push(w?.nativeTitle);
  }
  return targets;
}

function normForTrailerMatch(raw) {
  return String(raw ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/^(?:tv|劇場版|映画)?\s*アニメ\s*/i, '')
    .replace(/(?:第\s*\d+\s*期|season\s*\d+|\d+期|part\s*\d+)/gi, '')
    .replace(
      /([\u3040-\u30ff\u3400-\u9fff])\s*(?:ii|iii|iv)(?=$|[\s\u3000【】\[\]「」『』()（）!！?？.,。、・:：])/gi,
      '$1',
    )
    .replace(/\s*[~〜～][^~〜～]{16,}[~〜～]\s*/g, '')
    .replace(/[\s\u3000【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_~〜]/g, '')
    .trim();
}

async function syncOfficialTrailers(sources, workProfiles) {
  const profiles = Object.values(workProfiles);
  const ytEntries = Array.isArray(sources.youtubePvCache?.entries)
    ? sources.youtubePvCache.entries
    : [];
  const anilistWorks = Array.isArray(sources.anilist?.works)
    ? sources.anilist.works
    : [];
  const themePattern = /主題歌|OP|ED|ノンクレジット|オープニング|エンディング|テーマ|MV/i;
  const TTL_MS = 14 * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const tasks = [];

  // Prioritize profiles present in todayTomorrow so scheduled broadcast works always get oEmbed verified
  const syoboiSetForOembed = new Set(
    (sources.syoboi?.todayTomorrow ?? [])
      .filter((b) => b?.title && b.flagLabel !== '再放送' && !WORK_PROFILE_SKIP_PATTERN.test(b.title))
      .map((b) => normForTrailerMatch(b.title))
      .filter((k) => k.length >= 2),
  );
  const profilesSorted = [...profiles].sort(
    (a, b) =>
      Number(syoboiSetForOembed.has(normForTrailerMatch(b?.title ?? ''))) -
      Number(syoboiSetForOembed.has(normForTrailerMatch(a?.title ?? ''))),
  );
  for (const profile of profilesSorted) {
    if (!profile?.title) continue;
    const pNorm = normForTrailerMatch(profile.title);
    if (!pNorm || pNorm.length < 2) continue;
    const isMovie = /劇場版|映画/.test(profile.title);

    const rssMatches = ytEntries
      .filter((e) => {
        if (!e?.videoId || !/^[A-Za-z0-9_-]{11}$/.test(e.videoId)) return false;
        const mNorm = normForTrailerMatch(e.matchedTitle ?? '');
        if (!mNorm || mNorm.length < 2) return false;
        return mNorm === pNorm;
      })
      .sort((a, b) => Number(themePattern.test(b.title)) - Number(themePattern.test(a.title)));

    const anilistHit = anilistWorks.find((w) => {
      if (!w?.trailerYoutubeId || !w?.nativeTitle) return false;
      if (/劇場版|映画/.test(w.nativeTitle) !== isMovie) return false;
      const wNorm = normForTrailerMatch(w.nativeTitle);
      if (!wNorm) return false;
      if (wNorm === pNorm) return true;
      return wNorm.length >= 6 && pNorm.length >= 6 && (wNorm.startsWith(pNorm) || pNorm.startsWith(wNorm));
    });

    const candidateIds = Array.from(
      new Set([
        ...rssMatches.map((e) => e.videoId),
        ...(anilistHit?.trailerYoutubeId ? [anilistHit.trailerYoutubeId] : []),
        ...(profile.youtubeVideoId && /^[A-Za-z0-9_-]{11}$/.test(profile.youtubeVideoId)
          ? [profile.youtubeVideoId]
          : []),
      ]),
    );
    if (candidateIds.length === 0) continue;

    const cached = profile.officialTrailer;
    if (
      cached?.videoId &&
      candidateIds.includes(cached.videoId) &&
      cached.verifiedAt &&
      nowMs - Date.parse(cached.verifiedAt) <= TTL_MS
    ) {
      continue;
    }

    if (tasks.length < 40) {
      tasks.push({ profile, candidateIds });
    }
  }

  let verifiedCount = 0;
  let failedCount = 0;
  if (tasks.length > 0) {
    await runSerialWithDelay(
      tasks.map(({ profile, candidateIds }) => async () => {
        let resolved = null;
        for (const vid of candidateIds.slice(0, 2)) {
          try {
            const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
              `https://www.youtube.com/watch?v=${vid}`,
            )}&format=json`;
            const res = await fetchWithRetryBackoff(oembedUrl, {
              timeoutMs: 8000,
              maxRetries: 1,
            });
            if (res.ok) {
              const data = await res.json();
              resolved = {
                videoId: vid,
                title: String(data?.title || `${profile.title} 公式PV`).trim(),
                channelName: String(data?.author_name || '公式YouTube').trim(),
                verifiedAt: nowIso,
              };
              break;
            }
          } catch {
            // Try next candidate ID
          }
        }
        if (resolved) {
          profile.officialTrailer = resolved;
          verifiedCount += 1;
        } else {
          profile.officialTrailer = null;
          failedCount += 1;
        }
      }),
      100,
    );
  }

  console.log(
    `✓ 公式YouTube oEmbed 検証: チェック=${tasks.length}件 / 有効=${verifiedCount}件 / 非許可・無効=${failedCount}件`,
  );
}

function cleanAniListSearchTerm(rawTitle) {
  return String(rawTitle ?? '')
    .replace(/[<>〈〉《》『』「」]/g, '')
    .replace(/\(\s*\d{4}\s*\)|（\s*\d{4}\s*）/g, '')
    .replace(/\s*[~〜～][^~〜～]{8,}[~〜～]\s*/g, '')
    .replace(/\s*シーズン\s*\d+/gi, '')
    .replace(/\s+高嶺の花[\s\S]*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function enrichMissingTrailersFromAniList(sources, workProfiles) {
  const flag = (process.env.ENABLE_ANILIST ?? '').trim().toLowerCase();
  if (flag === '0' || flag === 'false') return;

  const anilistWorks = Array.isArray(sources.anilist?.works) ? sources.anilist.works : [];
  const syoboiNormSet = new Set(
    (sources.syoboi?.todayTomorrow ?? [])
      .filter((b) => b?.title && b.flagLabel !== '再放送' && !WORK_PROFILE_SKIP_PATTERN.test(b.title))
      .map((b) => normForTrailerMatch(b.title))
      .filter((k) => k.length >= 2),
  );
  const TTL_MS = 14 * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();

  const targets = [];
  const profilesList = Object.values(workProfiles);
  // Prioritize scheduled broadcast titles first
  profilesList.sort(
    (a, b) =>
      Number(syoboiNormSet.has(normForTrailerMatch(b?.title ?? ''))) -
      Number(syoboiNormSet.has(normForTrailerMatch(a?.title ?? ''))),
  );

  for (const profile of profilesList) {
    if (targets.length >= 22) break;
    if (!profile?.title) continue;
    const pNorm = normForTrailerMatch(profile.title);
    if (!pNorm || pNorm.length < 2) continue;
    const hasFreshTrailer =
      profile.officialTrailer?.videoId &&
      profile.officialTrailer.verifiedAt &&
      nowMs - Date.parse(profile.officialTrailer.verifiedAt) <= TTL_MS;
    if (hasFreshTrailer) continue;
    const hasUncheckedYt =
      profile.youtubeVideoId &&
      /^[A-Za-z0-9_-]{11}$/.test(profile.youtubeVideoId) &&
      profile.officialTrailer === undefined;
    if (hasUncheckedYt) continue;
    const alreadyInBatch = anilistWorks.some((w) => {
      if (!w?.trailerYoutubeId || !w?.nativeTitle) return false;
      const wNorm = normForTrailerMatch(w.nativeTitle);
      return wNorm === pNorm || (wNorm.length >= 6 && pNorm.length >= 6 && (wNorm.startsWith(pNorm) || pNorm.startsWith(wNorm)));
    });
    if (alreadyInBatch) continue;
    const searchTerm = cleanAniListSearchTerm(profile.title);
    if (searchTerm.length < 2) continue;
    targets.push({ profile, searchTerm, pNorm });
  }

  if (targets.length === 0) return;

  const fields = targets
    .map(
      (t, i) =>
        `m${i}: Page(page: 1, perPage: 1) { media(search: ${JSON.stringify(t.searchTerm)}, type: ANIME, isAdult: false) { id title { native } trailer { id site } episodes format status } }`,
    )
    .join('\n');
  const query = `query {\n${fields}\n}`;

  try {
    const res = await fetchWithRetryBackoff('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query }),
      timeoutMs: 15000,
      maxRetries: 1,
    });
    if (!res.ok) {
      console.warn(`✗ AniList 放送予定PV補完スキップ: HTTP ${res.status}`);
      return;
    }
    const json = await res.json();
    let matched = 0;
    for (let i = 0; i < targets.length; i += 1) {
      const m = json?.data?.[`m${i}`]?.media?.[0];
      if (!m) continue;
      const { profile, pNorm } = targets[i];
      const nNorm = normForTrailerMatch(m.title?.native ?? '');
      const overlaps =
        nNorm &&
        (nNorm === pNorm ||
          (nNorm.length >= 3 && pNorm.includes(nNorm)) ||
          (pNorm.length >= 3 && nNorm.includes(pNorm)) ||
          (nNorm.length >= 4 && pNorm.length >= 4 && nNorm.slice(0, 4) === pNorm.slice(0, 4)));
      if (!overlaps) continue;
      if (
        /^youtube$/i.test(String(m.trailer?.site ?? '')) &&
        /^[A-Za-z0-9_-]{11}$/.test(String(m.trailer?.id ?? '').trim())
      ) {
        profile.youtubeVideoId = String(m.trailer.id).trim();
        matched += 1;
      }
      if (!profile.episodeCount && typeof m.episodes === 'number' && m.episodes > 0) {
        profile.episodeCount = m.episodes;
      }
      if (!profile.subtype && typeof m.format === 'string' && m.format.trim()) {
        profile.subtype = m.format === 'MOVIE' ? 'movie' : m.format;
      }
    }
    console.log(`✓ AniList 放送予定PV補完 (1 POST): 検索=${targets.length}件 / 動画ID取得=${matched}件`);
  } catch (err) {
    console.warn(`✗ AniList 放送予定PV補完失敗: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function syncWorkProfiles(sources, prevProfiles = {}) {
  const merged = { ...(prevProfiles && typeof prevProfiles === 'object' ? prevProfiles : {}) };
  const candidates = collectCandidateAnimeTitles(sources, 56);
  const nowMs = Date.now();
  const toFetch = [];

  for (const cand of candidates) {
    const cached = merged[cand.workKey];
    const ageMs = cached?.fetchedAt ? nowMs - Date.parse(cached.fetchedAt) : Infinity;
    const isFresh =
      !FORCE_REFRESH_PROFILES &&
      Number.isFinite(ageMs) &&
      ageMs >= 0 &&
      ageMs <= WORK_PROFILE_CACHE_TTL_MS &&
      (Boolean(cached?.jaSummary) || (Array.isArray(cached?.genres) && cached.genres.length > 0));
    if (!isFresh) {
      toFetch.push(cand);
    }
  }

  const batch = FORCE_REFRESH_PROFILES ? toFetch.slice(0, 48) : toFetch.slice(0, 26);
  let wikiHits = 0;
  let kitsuHits = 0;

  if (batch.length > 0) {
    await runSerialWithDelay(
      batch.map((cand) => async () => {
        const [wiki, kitsu] = await Promise.all([
          fetchWikipediaSummaryForTitle(cand.title),
          fetchKitsuMetadataForTitle(cand.title),
        ]);
        if (wiki?.jaSummary) wikiHits += 1;
        if (kitsu?.genres?.length) kitsuHits += 1;
        const prevEntry = merged[cand.workKey];
        merged[cand.workKey] = {
          workKey: cand.workKey,
          title: cand.title,
          jaSummary: wiki?.jaSummary ?? prevEntry?.jaSummary ?? null,
          genres: kitsu?.genres?.length ? kitsu.genres : prevEntry?.genres ?? [],
          episodeCount: kitsu?.episodeCount ?? prevEntry?.episodeCount ?? null,
          status: kitsu?.status ?? prevEntry?.status ?? null,
          startDate: kitsu?.startDate ?? prevEntry?.startDate ?? null,
          subtype: kitsu?.subtype ?? prevEntry?.subtype ?? null,
          averageRating: kitsu?.averageRating ?? prevEntry?.averageRating ?? null,
          wikipediaUrl: wiki?.wikipediaUrl ?? prevEntry?.wikipediaUrl ?? null,
          youtubeVideoId: kitsu?.youtubeVideoId ?? prevEntry?.youtubeVideoId ?? null,
          officialTrailer: prevEntry?.officialTrailer ?? null,
          dossier: prevEntry?.dossier ?? null,
          fetchedAt: nowIso,
        };
      }),
      300,
    );
  }

  console.log(
    `✓ 作品メタデータ同期 (Wikipedia JP + Kitsu): 対象=${candidates.length} / 新規取得=${batch.length} (wiki=${wikiHits}, kitsu=${kitsuHits}) / 累計キャッシュ=${Object.keys(merged).length}件`,
  );
  return merged;
}

async function fetchFullWikipediaExtract(title) {
  try {
    const url = `https://ja.wikipedia.org/w/api.php?action=query&format=json&prop=extracts&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`;
    const res = await fetchWithRetryBackoff(url, { timeoutMs: 12000, maxRetries: 1 });
    if (!res.ok) return '';
    const json = await res.json();
    const page = Object.values(json?.query?.pages ?? {})[0];
    if (!page || page.missing) return '';
    return String(page.extract ?? '');
  } catch {
    return '';
  }
}

async function fetchNiconicoWorkReaction(title) {
  const q = String(title ?? '')
    .replace(/[<>〈〉《》『』「」]/g, '')
    .replace(/\s*[~〜～][^~〜～]{8,}[~〜～]\s*/g, '')
    .trim()
    .slice(0, 22);
  if (q.length < 2) return [];
  const url = `https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search?q=${encodeURIComponent(q)}&targets=title,tags&fields=contentId,title,viewCounter,commentCounter,mylistCounter,likeCounter,startTime&_sort=-commentCounter&_limit=15&_context=pokmon-doorblog-spotlight`;
  try {
    const res = await fetchWithRetryBackoff(url, { timeoutMs: 12000, maxRetries: 1 });
    if (!res.ok) return [];
    return parseNiconicoWorkReaction(await res.json(), title, 3);
  } catch {
    return [];
  }
}

async function fetchAniListDeepDossier(title) {
  const flag = (process.env.ENABLE_ANILIST ?? '').trim().toLowerCase();
  if (flag === '0' || flag === 'false') return null;
  const search = String(title ?? '')
    .replace(/[<>〈〉《》『』「」]/g, '')
    .replace(/\s*[~〜～][^~〜～]{8,}[~〜～]\s*/g, '')
    .trim();
  if (search.length < 2) return null;
  const query = `query ($search: String) {
    Page(page: 1, perPage: 5) {
      media(search: $search, type: ANIME, countryOfOrigin: "JP", isAdult: false, sort: [POPULARITY_DESC]) {
        id title { native } status format episodes duration season seasonYear source isAdult
        averageScore meanScore popularity favourites
        trailer { id site }
        recommendations(sort: [RATING_DESC], perPage: 6) {
          nodes {
            rating
            mediaRecommendation {
              title { native }
              averageScore
              seasonYear
              format
              isAdult
            }
          }
        }
        rankings { rank type allTime year season }
        tags { name rank isMediaSpoiler isGeneralSpoiler }
        stats {
          scoreDistribution { score amount }
          statusDistribution { status amount }
        }
        studios(isMain: true) { nodes { name } }
        externalLinks { site url type }
        characters(sort: [ROLE, RELEVANCE, ID], perPage: 6) {
          edges {
            role
            node { name { native } }
            voiceActors(language: JAPANESE, sort: [RELEVANCE, ID]) { name { native } }
          }
        }
        staff(sort: [RELEVANCE, ID], perPage: 10) {
          edges {
            role
            node { name { native } }
          }
        }
        relations {
          edges {
            relationType(version: 2)
            node { type format title { native } seasonYear episodes status }
          }
        }
      }
    }
  }`;
  try {
    const res = await fetchWithRetryBackoff('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables: { search } }),
      timeoutMs: 12000,
      maxRetries: 1,
    });
    if (!res.ok) return null;
    return parseAniListDeepDossierPayload(await res.json());
  } catch {
    return null;
  }
}

async function verifySpotlightOfficialVideos(candidateTrailers, fallbackProfileTrailer, cleanTitle) {
  const candidates = [];
  const seen = new Set();
  const pushCand = (vid, seasonLabel = null) => {
    if (typeof vid !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(vid) || seen.has(vid)) return;
    seen.add(vid);
    candidates.push({ videoId: vid, seasonLabel });
  };
  for (const c of Array.isArray(candidateTrailers) ? candidateTrailers : []) {
    pushCand(c?.videoId, c?.seasonLabel ?? null);
  }
  if (fallbackProfileTrailer?.videoId) {
    pushCand(fallbackProfileTrailer.videoId, null);
  }

  const verified = [];
  for (const cand of candidates.slice(0, 4)) {
    if (verified.length >= 3) break;
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${cand.videoId}`,
      )}&format=json`;
      const res = await fetchWithRetryBackoff(oembedUrl, {
        timeoutMs: 8000,
        maxRetries: 1,
      });
      if (!res.ok) continue;
      const data = await res.json();
      verified.push({
        videoId: cand.videoId,
        title: String(data?.title || `${cleanTitle} 公式PV`).trim(),
        channelName: String(data?.author_name || '公式YouTube').trim(),
        seasonLabel: cand.seasonLabel,
      });
    } catch {
      // Skip invalid or unembeddable trailer
    }
  }
  return verified;
}

async function syncSpotlightDossiers(sources, workProfiles) {
  const TTL_MS = 14 * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const priorityKeys = new Set();

  // Prioritize already-published anime-work-spotlight titles from publish-history.json
  try {
    const histPath = path.join(process.cwd(), 'data', 'publish-history.json');
    if (fs.existsSync(histPath)) {
      const hist = JSON.parse(fs.readFileSync(histPath, 'utf8'));
      for (const rec of Array.isArray(hist?.records) ? hist.records : []) {
        if (rec?.articleType === 'anime-work-spotlight' && rec?.targetAnimeKey) {
          priorityKeys.add(normForTrailerMatch(rec.targetAnimeKey));
        }
      }
    }
  } catch {
    // Ignore history read failure
  }
  for (const w of (sources.annict?.works ?? []).slice(0, 12)) {
    if (w?.title) priorityKeys.add(normForTrailerMatch(w.title));
  }

  const allProfiles = Object.values(workProfiles).filter((p) => p?.title);
  const scoreProfile = (p) => {
    const pNorm = normForTrailerMatch(p.title);
    let score = 0;
    for (const pk of priorityKeys) {
      if (pk && pNorm && (pk === pNorm || (pk.length >= 4 && (pk.includes(pNorm) || pNorm.includes(pk))))) {
        score += 100;
        break;
      }
    }
    if ((sources.annict?.works ?? []).some((w) => normForTrailerMatch(w?.title) === pNorm)) {
      score += 40;
    }
    if ((sources.niconico?.byViews ?? []).some((v) => normForTrailerMatch(v?.title ?? '').includes(pNorm))) {
      score += 20;
    }
    return score;
  };

  const ordered = [...allProfiles].sort((a, b) => scoreProfile(b) - scoreProfile(a));
  const targets = [];
  for (const profile of ordered) {
    if (targets.length >= 14) break;
    if (scoreProfile(profile) === 0 && targets.length >= 8) break;
    const d = profile.dossier;
    const isFresh =
      !FORCE_REFRESH_PROFILES &&
      d?.fetchedAt &&
      nowMs - Date.parse(d.fetchedAt) <= TTL_MS &&
      Boolean(d?.viewerReception) &&
      Array.isArray(d?.fanRecommendations) &&
      Array.isArray(d?.officialVideos) &&
      (Boolean(d.storyPremise) || (Array.isArray(d.characters) && d.characters.length > 0));
    if (isFresh) continue;
    targets.push(profile);
  }

  let okCount = 0;
  let charTotal = 0;
  let receptionCount = 0;
  let pvVideoTotal = 0;
  let recCount = 0;
  if (targets.length > 0) {
    await runSerialWithDelay(
      targets.map((profile) => async () => {
        const cleanTitle = extractCleanDisplayTitle(profile.title).replace(/[\s(（\[【]+$/g, '').trim();
        let mainWiki = await fetchFullWikipediaExtract(cleanTitle);
        if (!mainWiki) {
          mainWiki =
            (await fetchFullWikipediaExtract(`${cleanTitle} (漫画)`)) ||
            (await fetchFullWikipediaExtract(`${cleanTitle} (小説)`)) ||
            (await fetchFullWikipediaExtract(`${cleanTitle} (アニメ)`));
        }
        const subWiki =
          mainWiki && /===+\s*主題歌\s*===+/.test(mainWiki) && /===+\s*制作\s*===+/.test(mainWiki)
            ? ''
            : await fetchFullWikipediaExtract(`${cleanTitle} (アニメ)`);
        const [anilistParsed, nicoEpisodes] = await Promise.all([
          fetchAniListDeepDossier(cleanTitle),
          fetchNiconicoWorkReaction(cleanTitle),
        ]);
        const verifiedVideos = await verifySpotlightOfficialVideos(
          anilistParsed?.candidateTrailers ?? [],
          profile.officialTrailer ?? null,
          cleanTitle,
        );
        if (!profile.officialTrailer && verifiedVideos[0]) {
          profile.officialTrailer = {
            videoId: verifiedVideos[0].videoId,
            title: verifiedVideos[0].title,
            channelName: verifiedVideos[0].channelName || '公式YouTube',
            verifiedAt: nowIso,
          };
        }
        const wikiParsed = parseWikipediaSpotlightSections(mainWiki, subWiki);
        const merged = mergeSpotlightDossier(
          wikiParsed,
          anilistParsed,
          nowIso,
          nicoEpisodes,
          verifiedVideos,
        );
        profile.dossier = merged;
        if (merged.storyPremise || merged.characters.length > 0 || merged.themeSongs.length > 0) {
          okCount += 1;
          charTotal += merged.characters.length;
        }
        if (merged.viewerReception) {
          receptionCount += 1;
        }
        pvVideoTotal += merged.officialVideos.length;
        if (merged.fanRecommendations.length > 0) {
          recCount += 1;
        }
      }),
      350,
    );
  }

  console.log(
    `✓ 作品深掘りカルテ同期 (Wikipedia全文 + AniList Cast/Staff/評価統計/類似投票 + 公式複数PV + ニコニコ各話反応): 対象=${targets.length}件 / 充実=${okCount}件 (キャラ計${charTotal}名, 評価統計=${receptionCount}件, 公式PV計${pvVideoTotal}本, 類似投票=${recCount}件)`,
  );
}

console.log(`商用安全アニメデータ同期開始 (UA: ${ANIME_BOT_USER_AGENT})`);
const [annict, syoboi, netflix, niconico, kitsu, anilist, youtubePvCache] = await Promise.all([
  syncAnnict(),
  syncSyoboi(),
  syncNetflix(),
  syncNiconicoAnime(),
  syncKitsu(),
  syncAniList(),
  syncYoutubePvCache(),
]);

const workProfiles = await syncWorkProfiles(
  { annict, syoboi, netflix, niconico, kitsu, anilist, youtubePvCache },
  prev.workProfiles ?? {},
);

await enrichMissingTrailersFromAniList(
  { annict, syoboi, netflix, niconico, kitsu, anilist, youtubePvCache },
  workProfiles,
);

await syncOfficialTrailers(
  { annict, syoboi, netflix, niconico, kitsu, anilist, youtubePvCache },
  workProfiles,
);

async function syncNewsTopicMedia(prevNewsTopicMedia = {}) {
  const flag = (process.env.ENABLE_ANILIST ?? '').trim().toLowerCase();
  if (flag === '0' || flag === 'false') return prevNewsTopicMedia;
  const feedsPath = path.join(process.cwd(), 'src', 'data', 'liveAnimeGameFeedsSnapshot.json');
  if (!fs.existsSync(feedsPath)) return prevNewsTopicMedia;

  let animeItems = [];
  try {
    const feeds = JSON.parse(fs.readFileSync(feedsPath, 'utf8'));
    animeItems = Array.isArray(feeds?.animeItems) ? feeds.animeItems : [];
  } catch {
    return prevNewsTopicMedia;
  }

  const keywords = extractNewsSearchKeywordsFromFeeds(animeItems, 8);
  const nextMap = { ...prevNewsTopicMedia };
  const TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const toFetch = [];

  for (const kw of keywords) {
    const cached = nextMap[kw];
    if (cached?.fetchedAt && nowMs - Date.parse(cached.fetchedAt) <= TTL_MS && cached.videoId) {
      continue;
    }
    toFetch.push(kw);
  }

  const query = `query ($search: String) {
    Page(page: 1, perPage: 3) {
      media(search: $search, type: ANIME, isAdult: false, sort: [POPULARITY_DESC]) {
        title { native }
        trailer { id site }
        externalLinks { site url type }
      }
    }
  }`;

  let matchedCount = 0;
  let videoCount = 0;
  if (toFetch.length > 0) {
    await runSerialWithDelay(
      toFetch.map((kw) => async () => {
        try {
          const res = await fetchWithRetryBackoff('https://graphql.anilist.co', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({ query, variables: { search: kw } }),
            timeoutMs: 10000,
            maxRetries: 1,
          });
          if (!res.ok) return;
          const match = parseAniListNewsTopicMediaMatch(await res.json(), kw);
          if (!match) {
            nextMap[kw] = { keyword: kw, videoId: null, fetchedAt: nowIso };
            return;
          }
          matchedCount += 1;
          let videoId = null;
          let videoTitle = null;
          let channelName = null;
          if (match.trailerYoutubeId) {
            const oeRes = await fetchWithRetryBackoff(
              `https://www.youtube.com/oembed?url=${encodeURIComponent(
                `https://www.youtube.com/watch?v=${match.trailerYoutubeId}`,
              )}&format=json`,
              { timeoutMs: 8000, maxRetries: 0 },
            );
            if (oeRes.ok) {
              const oe = await oeRes.json();
              videoId = match.trailerYoutubeId;
              videoTitle = String(oe?.title || `${match.matchedNativeTitle} 公式PV`).trim();
              channelName = String(oe?.author_name || '公式YouTube').trim();
              videoCount += 1;
            }
          }
          nextMap[kw] = {
            keyword: kw,
            matchedNativeTitle: match.matchedNativeTitle,
            videoId,
            videoTitle,
            channelName,
            officialSiteUrl: match.officialSiteUrl,
            netflixUrl: match.netflixUrl,
            fetchedAt: nowIso,
          };
        } catch {
          // Keep existing cache on transient error
        }
      }),
      350,
    );
  }

  // Keep only entries refreshed within 21 days so snapshot stays compact
  const pruned = {};
  for (const [k, v] of Object.entries(nextMap)) {
    if (v?.fetchedAt && nowMs - Date.parse(v.fetchedAt) <= 21 * 24 * 60 * 60 * 1000) {
      pruned[k] = v;
    }
  }
  console.log(
    `✓ ニュース公式PV・公式サイト紐付け: 対象=${keywords.length}件 / 新規照会=${toFetch.length}件 (作品一致=${matchedCount}, PV検証=${videoCount})`,
  );
  return pruned;
}

await syncSpotlightDossiers(
  { annict, syoboi, netflix, niconico, kitsu, anilist, youtubePvCache },
  workProfiles,
);

const newsTopicMedia = await syncNewsTopicMedia(prev.newsTopicMedia ?? {});

writeSnapshot(snapshotPath, {
  fetchedAt: nowIso,
  annict,
  syoboi,
  netflix,
  niconico,
  kitsu,
  anilist,
  youtubePvCache,
  workProfiles,
  newsTopicMedia,
});
console.log('商用安全アニメデータ同期完了 → src/data/liveAnimeSourcesSnapshot.json');
