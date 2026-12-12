import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import { loadEnvLocal, readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';

const rootDir = process.cwd();
loadEnvLocal(rootDir);

const appId = process.env.YAHOO_APP_ID?.trim();
const referer = process.env.YAHOO_REFERER?.trim() || 'https://pokmon.doorblog.jp/';
const vcSid = process.env.VALUECOMMERCE_SID?.trim();
const vcPid = process.env.VALUECOMMERCE_PID?.trim();

if (!appId) {
  console.error('YAHOO_APP_ID が未設定です。.env.local を確認してください。');
  process.exit(1);
}

function loadTop20Entries() {
  const filePath = path.join(rootDir, 'src', 'data', 'currentHighValueReport.ts');
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const moduleObj = { exports: {} };
  const context = vm.createContext({
    module: moduleObj,
    exports: moduleObj.exports,
    require: () => ({}),
    process,
  });
  vm.runInContext(transpiled.outputText, context, { filename: filePath });
  return moduleObj.exports.CURRENT_HIGH_VALUE_TOP20;
}

const NOISE_PATTERN =
  /オリパ|くじ|福袋|BOX|ボックス|未開封|パック|スリーブ|ローダー|ケース|ファイル|プレイマット|レプリカ|海外版|英語版|中国語|韓国語|保証なし|デッキシールド|2枚セット|3枚セット|まとめ売り|連番/i;

const GRADED_PATTERN = /\b(?:PSA|ARS|BGS|CGC)\s*\d+/i;

function normalizeText(str) {
  return String(str || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, '');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function wrapAffiliateUrl(url) {
  if (vcSid && vcPid) {
    return `https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=${encodeURIComponent(vcSid)}&pid=${encodeURIComponent(vcPid)}&vc_url=${encodeURIComponent(url)}`;
  }
  return url;
}

async function fetchYahooItems(query) {
  const params = new URLSearchParams({
    appid: appId,
    query,
    results: '15',
    image_size: '600',
    sort: '-score',
  });
  const res = await fetch(
    `https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch?${params.toString()}`,
    { headers: { Referer: referer } },
  );
  if (res.status === 429) {
    await sleep(1800);
    const retry = await fetch(
      `https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch?${params.toString()}`,
      { headers: { Referer: referer } },
    );
    if (!retry.ok) throw new Error(`HTTP ${retry.status}`);
    return retry.json();
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

function pickBestHit(hits, entry) {
  const valid = [];
  for (const h of hits) {
    const name = String(h.name || '');
    const price = Number(h.price || 0);
    const thumb = h.exImage?.url || h.image?.medium || '';
    const url = String(h.url || '');
    if (!name || !url || !thumb.includes('c.yimg.jp')) continue;
    if (price < entry.minPriceYen) continue;
    if (NOISE_PATTERN.test(name)) continue;

    const normName = normalizeText(name);
    const allTokensPresent = entry.mustMatchTokens.every((tok) =>
      normName.includes(normalizeText(tok)),
    );
    if (!allTokensPresent) continue;

    valid.push({
      name,
      price,
      thumb,
      url,
      shopName: String(h.seller?.name || 'Yahoo!ショップ'),
      isInStock: Boolean(h.inStock),
      isGraded: GRADED_PATTERN.test(name),
    });
  }

  if (valid.length === 0) return null;

  valid.sort((a, b) => {
    if (a.isGraded !== b.isGraded) return a.isGraded ? 1 : -1;
    if (a.isInStock !== b.isInStock) return a.isInStock ? -1 : 1;
    return a.price - b.price;
  });

  return valid[0];
}

const top20 = loadTop20Entries();
const marketSnap = readSnapshot(path.join(rootDir, 'src', 'data', 'liveMarketSnapshot.json'));
const outPath = path.join(rootDir, 'src', 'data', 'liveReportThumbnails.json');
const prevReportSnap = fs.existsSync(outPath)
  ? JSON.parse(fs.readFileSync(outPath, 'utf8'))
  : { updatedAt: null, cards: {} };

const cardsOut = { ...(prevReportSnap.cards || {}) };
let okCount = 0;

console.log(`現行高額TOP20 カード画像・実売価格同期開始 (${top20.length}件)...`);

for (let i = 0; i < top20.length; i++) {
  const entry = top20[i];
  let chosen = null;

  try {
    const json1 = await fetchYahooItems(entry.yahooQuery);
    chosen = pickBestHit(Array.isArray(json1.hits) ? json1.hits : [], entry);

    if (!chosen && entry.yahooFallbackQuery) {
      await sleep(450);
      const json2 = await fetchYahooItems(entry.yahooFallbackQuery);
      chosen = pickBestHit(Array.isArray(json2.hits) ? json2.hits : [], entry);
    }
  } catch (err) {
    console.warn(`[${entry.rank}/${top20.length}] ! ${entry.cardName}: ${err.message}`);
  }

  if (chosen) {
    cardsOut[entry.id] = {
      cardId: entry.id,
      shopMinPrice: chosen.price,
      shopName: chosen.shopName,
      evidenceUrl: wrapAffiliateUrl(chosen.url),
      thumbnailUrl: chosen.thumb,
      matchedItemName: chosen.name.slice(0, 70),
      fetchedAt: new Date().toISOString(),
    };
    okCount++;
    console.log(
      `[${entry.rank}/${top20.length}] ✓ ${entry.cardName}: ${chosen.price.toLocaleString('ja-JP')}円 @ ${chosen.shopName}${chosen.isGraded ? ' [鑑定品]' : ''}`,
    );
  } else if (
    entry.existingSnapshotCardId &&
    marketSnap.cards?.[entry.existingSnapshotCardId]?.thumbnailUrl
  ) {
    const m = marketSnap.cards[entry.existingSnapshotCardId];
    cardsOut[entry.id] = {
      cardId: entry.id,
      shopMinPrice: m.shopMinPrice ?? entry.rawSellMidYen,
      shopName: m.shopName ?? 'Yahoo!ショップ',
      evidenceUrl: m.evidenceUrl,
      thumbnailUrl: m.thumbnailUrl,
      matchedItemName: m.note ?? entry.cardName,
      fetchedAt: m.fetchedAt ?? new Date().toISOString(),
    };
    okCount++;
    console.log(`[${entry.rank}/${top20.length}] ✓ ${entry.cardName}: 既存スナップショット画像再利用`);
  } else if (cardsOut[entry.id]?.thumbnailUrl) {
    okCount++;
    console.log(`[${entry.rank}/${top20.length}] ✓ ${entry.cardName}: キャッシュ画像保持`);
  } else {
    console.log(`[${entry.rank}/${top20.length}] - ${entry.cardName}: 一致画像なし`);
  }

  if (i < top20.length - 1) {
    await sleep(600);
  }
}

writeSnapshot(outPath, {
  updatedAt: new Date().toISOString(),
  cards: cardsOut,
});

console.log(`同期完了: ${okCount}/${top20.length} 件の画像を取得 -> ${outPath}`);
