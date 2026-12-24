import path from 'node:path';
import { readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';
import {
  ANIME_GAME_BOT_USER_AGENT,
  ANIME_GAME_FEED_SOURCES,
  classifyAndDedupeAnimeGameItems,
  parseAnimeGameFeedXml,
} from '../src/lib/animeGameFeedsCore.mjs';

const snapshotPath = path.join(process.cwd(), 'src', 'data', 'liveAnimeGameFeedsSnapshot.json');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchText(url, timeoutMs = 12000) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': ANIME_GAME_BOT_USER_AGENT,
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.text();
}

console.log(`アニメ・ゲームRSS/Atom (${ANIME_GAME_FEED_SOURCES.length}ソース) 同期開始...`);

const collected = [];
const statuses = [];

for (const source of ANIME_GAME_FEED_SOURCES) {
  try {
    const xml = await fetchText(source.url);
    const items = parseAnimeGameFeedXml(xml, source);
    statuses.push({
      sourceId: source.sourceId,
      sourceName: source.sourceName,
      sourceCategory: source.sourceCategory,
      ok: items.length > 0,
      itemCount: items.length,
    });
    collected.push(...items);
    console.log(`✓ [${source.sourceCategory}] ${source.sourceName}: ${items.length}件`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    statuses.push({
      sourceId: source.sourceId,
      sourceName: source.sourceName,
      sourceCategory: source.sourceCategory,
      ok: false,
      itemCount: 0,
      error: message,
    });
    console.warn(`✗ [${source.sourceCategory}] ${source.sourceName}: ${message}`);
  }
  await sleep(250);
}

const grouped = classifyAndDedupeAnimeGameItems(collected);
if (grouped.animeItems.length === 0 && grouped.gameItems.length === 0) {
  const prev = readSnapshot(snapshotPath);
  const prevAnime = Array.isArray(prev.animeItems) ? prev.animeItems : [];
  const prevGame = Array.isArray(prev.gameItems) ? prev.gameItems : [];
  console.warn(`⚠ 全ソース0件のため既存スナップショットを保持 (anime=${prevAnime.length}, game=${prevGame.length})`);
  writeSnapshot(snapshotPath, {
    fetchedAt: prev.fetchedAt ?? new Date().toISOString(),
    sourceCount: ANIME_GAME_FEED_SOURCES.length,
    statuses,
    animeItems: prevAnime,
    gameItems: prevGame,
  });
} else {
  writeSnapshot(snapshotPath, {
    fetchedAt: new Date().toISOString(),
    sourceCount: ANIME_GAME_FEED_SOURCES.length,
    statuses,
    animeItems: grouped.animeItems,
    gameItems: grouped.gameItems,
  });
  console.log(
    `アニメ・ゲームRSS同期完了: anime=${grouped.animeItems.length}件 / game=${grouped.gameItems.length}件`,
  );
}
