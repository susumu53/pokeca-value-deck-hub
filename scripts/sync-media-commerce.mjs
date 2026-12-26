import fs from 'node:fs';
import path from 'node:path';
import { loadEnvLocal, readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';
import {
  buildAnimeCommerceQueries,
  buildSpotlightWorkTargets,
  GAME_COMMERCE_SPECS,
  selectBestCommerceHit,
  selectMultipleCommerceHits,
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

class QuotaExceededError extends Error {
  constructor(message) {
    super(message);
    this.name = 'QuotaExceededError';
  }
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
    if (res.status === 429) {
      throw new QuotaExceededError(`HTTP 429: ${body.slice(0, 160)}`);
    }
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
const workGalleries = { ...(prev.workGalleries ?? {}) };
let errorCount = 0;

let quotaExceeded = false;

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
    if (err instanceof QuotaExceededError) {
      console.warn('  ⛔ Yahoo! API 回数上限（HTTP 429）のため残りの同期を中断します。');
      quotaExceeded = true;
      break;
    }
  }
  await sleep(350);
}

// Per-anime image galleries for individual spotlight & ranking articles
const spotlightTargets = buildSpotlightWorkTargets(animeSources, 14);
console.log(`作品別ギャラリー同期開始 (${spotlightTargets.length}作品)...`);
let galleryCount = 0;
let skippedCached = 0;
if (!quotaExceeded) {
  for (const target of spotlightTargets) {
    if (Array.isArray(workGalleries[target.workKey]) && workGalleries[target.workKey].length >= 2) {
      skippedCached += 1;
      continue;
    }
    const workItems = [];
    const subQueries = [
      { q: `${target.displayTitle} コミック`, badge: '原作コミック' },
      { q: `${target.displayTitle} アニメ Blu-ray`, badge: 'Blu-ray・関連' },
    ];
    for (const sq of subQueries) {
      if (workItems.length >= 3) break;
      try {
        const hits = await fetchYahooHits(sq.q);
        const picked = selectMultipleCommerceHits(
          hits,
          {
            id: `work-${target.workKey}`,
            pillar: 'anime',
            badge: sq.badge,
            query: sq.q,
            amazonKeyword: sq.q,
            workTitle: target.displayTitle,
            workKey: target.workKey,
          },
          wrapYahooUrl,
          3 - workItems.length,
        );
        for (const item of picked) {
          if (!workItems.some((w) => w.imageUrl === item.imageUrl)) {
            workItems.push(item);
          }
        }
      } catch (err) {
        errorCount += 1;
        console.warn(`  ❌ [gallery/${target.displayTitle}] ${err instanceof Error ? err.message : err}`);
        if (err instanceof QuotaExceededError) {
          console.warn('  ⛔ Yahoo! API 回数上限（HTTP 429）のためギャラリー同期を中断します。');
          quotaExceeded = true;
          break;
        }
      }
      await sleep(350);
    }
    if (workItems.length > 0) {
      workGalleries[target.workKey] = workItems;
      galleryCount += 1;
      console.log(`  ✅ [gallery/${target.displayTitle}] ${workItems.length}枚取得`);
    }
    if (quotaExceeded) break;
  }
}
if (skippedCached > 0) {
  console.log(`  ↺ 既存キャッシュ再利用: ${skippedCached}作品`);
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
  workGalleries,
  ...(errorCount > 0 ? { error: `${errorCount} queries failed` } : {}),
});

console.log(`完了: status=${status}, animeItems=${finalAnime.length}, gameItems=${finalGame.length}, workGalleries=${galleryCount}作品(累計${Object.keys(workGalleries).length})`);
