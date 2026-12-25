import path from 'node:path';
import { readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';
import { ANIME_BOT_USER_AGENT } from '../src/lib/animeSyncCore.mjs';
import {
  parseSteamAppDetail,
  parseSteamFeaturedCategories,
  parseSteamMostPlayed,
  parseSteamReviewHistogram,
} from '../src/lib/steamParserCore.mjs';

const snapshotPath = path.join(process.cwd(), 'src', 'data', 'liveSteamSnapshot.json');
const prev = readSnapshot(snapshotPath);
const nowIso = new Date().toISOString();

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, timeoutMs = 12000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': ANIME_BOT_USER_AGENT },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

console.log('Steam公式API群（日本ストア・週間TOP・実同接・好評率）同期開始...');

try {
  const featuredRaw = await fetchJson(
    'https://store.steampowered.com/api/featuredcategories?cc=jp&l=japanese',
  );
  const featured = parseSteamFeaturedCategories(featuredRaw);

  await sleep(250);
  const mostPlayedRaw = await fetchJson(
    'https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/',
  );
  const mostPlayed = parseSteamMostPlayed(mostPlayedRaw, 25);

  const EXCLUDED_APP_IDS = new Set([431960, 250820, 993090, 388080, 1493710]);
  const candidateIds = Array.from(
    new Set([
      ...mostPlayed.slice(0, 8).map((m) => m.appId),
      ...featured.specials.slice(0, 6).map((s) => s.appId),
      ...featured.topSellers.slice(0, 4).map((t) => t.appId),
      ...featured.newReleases.slice(0, 6).map((n) => n.appId),
    ]),
  )
    .filter((id) => !EXCLUDED_APP_IDS.has(id))
    .slice(0, 20);

  const appDetails = [];
  for (const appId of candidateIds) {
    try {
      const [detailRaw, ccuRaw, histRaw] = await Promise.all([
        fetchJson(`https://store.steampowered.com/api/appdetails?appids=${appId}&l=japanese&cc=jp`),
        fetchJson(`https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${appId}`).catch(() => null),
        fetchJson(`https://store.steampowered.com/appreviewhistogram/${appId}?l=japanese`).catch(() => null),
      ]);
      const currentPlayers =
        typeof ccuRaw?.response?.player_count === 'number' ? ccuRaw.response.player_count : null;
      const reviews = histRaw ? parseSteamReviewHistogram(histRaw) : null;
      const detail = parseSteamAppDetail(appId, detailRaw, currentPlayers, reviews);
      if (detail) {
        appDetails.push(detail);
      }
    } catch {
      // Skip individual failing app gracefully
    }
    await sleep(300);
  }

  writeSnapshot(snapshotPath, {
    fetchedAt: nowIso,
    status: appDetails.length > 0 ? 'ok' : 'partial',
    specials: featured.specials,
    topSellers: featured.topSellers,
    newReleases: featured.newReleases,
    comingSoon: featured.comingSoon,
    mostPlayed,
    appDetails,
  });

  console.log(
    `✓ Steam同期完了: specials=${featured.specials.length} / topSellers=${featured.topSellers.length} / newReleases=${featured.newReleases.length} / mostPlayed=${mostPlayed.length} / appDetails=${appDetails.length}`,
  );
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.warn(`✗ Steam同期失敗（既存スナップショット保持）: ${message}`);
  writeSnapshot(snapshotPath, {
    fetchedAt: prev.fetchedAt ?? nowIso,
    status: prev.appDetails?.length ? 'cached' : 'error',
    specials: prev.specials ?? [],
    topSellers: prev.topSellers ?? [],
    newReleases: prev.newReleases ?? [],
    comingSoon: prev.comingSoon ?? [],
    mostPlayed: prev.mostPlayed ?? [],
    appDetails: prev.appDetails ?? [],
    error: message,
  });
}
