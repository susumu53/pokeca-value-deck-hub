import fs from 'node:fs';
import path from 'node:path';
import { loadEnvLocal, readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';
import {
  buildAnimeCommerceQueries,
  GAME_COMMERCE_SPECS,
  selectBestCommerceHit,
} from '../src/lib/mediaCommerceCore.mjs';

const rootDir = process.cwd();
loadEnvLocal(rootDir);

const snapshotPath = path.join(rootDir, 'src', 'data', 'liveMediaCommerceSnapshot.json');
const prev = readSnapshot(snapshotPath);
const nowIso = new Date().toISOString();

function loadAffiliateDefaults() {
  try {
    const cfgPath = path.join(rootDir, 'config', 'affiliate.json');
    if (!fs.existsSync(cfgPath)) return {};
    return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  } catch {
    return {};
  }
}

const affiliateCfg = loadAffiliateDefaults();
const appId = process.env.YAHOO_APP_ID?.trim() || '';
const referer = process.env.YAHOO_REFERER?.trim() || 'https://pokmon.doorblog.jp/';
const vcSid = process.env.VALUECOMMERCE_SID?.trim() || affiliateCfg.valueCommerceSid || '';
const vcPid = process.env.VALUECOMMERCE_PID?.trim() || affiliateCfg.valueCommercePid || '';

function wrapYahooUrl(rawUrl) {
  if (vcSid && vcPid) {
    return `https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=${encodeURIComponent(vcSid)}&pid=${encodeURIComponent(vcPid)}&vc_url=${encodeURIComponent(rawUrl)}`;
  }
  return rawUrl;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

if (!appId) {
  console.log('YAHOO_APP_ID 未設定のため media commerce 同期をスキップします（既存キャッシュ維持）。');
  if (!fs.existsSync(snapshotPath)) {
    writeSnapshot(snapshotPath, {
      fetchedAt: nowIso,
      status: 'skipped-no-appid',
      animeItems: [],
      gameItems: [],
    });
  }
  process.exit(0);
}

async function fetchYahooHits(query, retried = false) {
  const params = new URLSearchParams({
    appid: appId,
    query,
    results: '10',
    in_stock: 'true',
    image_size: '600',
    sort: '-score',
  });
  const endpoint = `https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch?${params.toString()}`;
  const res = await fetch(endpoint, {
    headers: { Referer: referer },
    signal: AbortSignal.timeout(12000),
  });
  if ((res.status === 429 || res.status >= 500) && !retried) {
    await sleep(1500);
    return fetchYahooHits(query, true);
  }
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`HTTP ${res.status}: ${body.slice(0, 160)}`);
  }
  const data = await res.json();
  return Array.isArray(data?.hits) ? data.hits : [];
}

const animeSources = readSnapshot(path.join(rootDir, 'src', 'data', 'liveAnimeSourcesSnapshot.json'));
const feeds = readSnapshot(path.join(rootDir, 'src', 'data', 'liveAnimeGameFeedsSnapshot.json'));
const animeSpecs = buildAnimeCommerceQueries(animeSources, feeds, 8);

console.log(`Yahoo!ショッピング API V3 メディア物販同期開始 (anime=${animeSpecs.length}, game=${GAME_COMMERCE_SPECS.length})...`);

const animeItems = [];
const gameItems = [];
let errorCount = 0;

for (const spec of [...animeSpecs, ...GAME_COMMERCE_SPECS]) {
  try {
    const hits = await fetchYahooHits(spec.query);
    const picked = selectBestCommerceHit(hits, spec, wrapYahooUrl);
    if (picked) {
      if (spec.pillar === 'anime') animeItems.push(picked);
      else gameItems.push(picked);
      console.log(`  ✅ [${spec.pillar}/${spec.id}] ¥${picked.priceYen.toLocaleString('ja-JP')} ${picked.title}`);
    } else {
      console.log(`  ⚠ [${spec.pillar}/${spec.id}] 条件一致商品なし (${spec.query})`);
    }
  } catch (err) {
    errorCount += 1;
    console.warn(`  ❌ [${spec.pillar}/${spec.id}] ${err instanceof Error ? err.message : err}`);
  }
  await sleep(350);
}

const finalAnime = animeItems.length > 0 ? animeItems : prev.animeItems ?? [];
const finalGame = gameItems.length > 0 ? gameItems : prev.gameItems ?? [];
const status =
  animeItems.length === 0 && gameItems.length === 0 && errorCount > 0
    ? 'error'
    : errorCount > 0
      ? 'partial'
      : 'ok';

writeSnapshot(snapshotPath, {
  fetchedAt: nowIso,
  status,
  animeItems: finalAnime,
  gameItems: finalGame,
  ...(errorCount > 0 ? { error: `${errorCount} queries failed` } : {}),
});

console.log(`完了: status=${status}, animeItems=${finalAnime.length}, gameItems=${finalGame.length}`);
