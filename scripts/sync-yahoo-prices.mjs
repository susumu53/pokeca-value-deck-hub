import path from 'node:path';
import {
  loadCardCatalog,
  loadEnvLocal,
  loadMarketSyncModule,
  readSnapshot,
  writeSnapshot,
} from './lib/syncHelpers.mjs';

const rootDir = process.cwd();
loadEnvLocal(rootDir);

const appId = process.env.YAHOO_APP_ID?.trim();
const referer =
  process.env.YAHOO_REFERER?.trim() || 'https://pokmon.doorblog.jp/';
const vcSid = process.env.VALUECOMMERCE_SID?.trim();
const vcPid = process.env.VALUECOMMERCE_PID?.trim();

if (!appId) {
  console.error('');
  console.error('====================================================================');
  console.error(' [エラー] 環境変数 YAHOO_APP_ID が設定されていません。');
  console.error('====================================================================');
  console.error(' 1. Yahoo! JAPAN デベロッパーネットワークで Client ID を発行');
  console.error(' 2. プロジェクトルートに .env.local を作成し以下を記載してください:');
  console.error('    YAHOO_APP_ID=あなたのClient_ID');
  console.error('    YAHOO_REFERER=登録したサイトURL');
  console.error(' 3. 再度 `npm.cmd run sync:yahoo` を実行してください。');
  console.error('');
  process.exit(1);
}

const { logicalCards, physicalCards } = loadCardCatalog(rootDir);
const { selectBestYahooItem } = loadMarketSyncModule(rootDir);
const logicalMap = new Map(logicalCards.map((c) => [c.id, c]));

const snapshotPath = path.join(rootDir, 'src', 'data', 'liveMarketSnapshot.json');
const snapshot = readSnapshot(snapshotPath);
snapshot.cards = snapshot.cards || {};

const onlyMissing = process.argv.includes('--only-missing');
const refreshLive = process.argv.includes('--refresh-live');
const baseTargets = physicalCards.filter(
  (card) => card.ungraded.shopMinPrice !== null && !card.id.includes('thin-promo'),
);
const targetCards = refreshLive
  ? baseTargets.filter((card) => Boolean(snapshot.cards[card.id]))
  : onlyMissing
    ? baseTargets.filter((card) => !snapshot.cards[card.id]?.thumbnailUrl)
    : baseTargets;

const limitArg = process.argv.find((arg) => arg.startsWith('--limit='));
const maxItems = limitArg ? Math.max(1, Number(limitArg.split('=')[1])) : targetCards.length;
const queue = targetCards.slice(0, maxItems);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function wrapAffiliateUrl(url) {
  if (vcSid && vcPid) {
    return `https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=${encodeURIComponent(vcSid)}&pid=${encodeURIComponent(vcPid)}&vc_url=${encodeURIComponent(url)}`;
  }
  return url;
}

async function fetchYahooItems(query, retried = false) {
  const params = new URLSearchParams({
    appid: appId,
    query,
    results: '20',
    in_stock: 'true',
    image_size: '600',
    sort: '+price',
  });

  const endpoint = `https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch?${params.toString()}`;
  const res = await fetch(endpoint, {
    headers: {
      Referer: referer,
    },
  });

  if ((res.status === 429 || res.status >= 500) && !retried) {
    await sleep(1500);
    return fetchYahooItems(query, true);
  }

  if (!res.ok) {
    const body = await res.text();
    const err = new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

console.log(
  `Yahoo!ショッピングAPI 同期開始: 対象 ${queue.length} 件 (image_size=600${onlyMissing ? ', --only-missing' : ''})`,
);

let successCount = 0;
let skippedCount = 0;
let rateLimited = false;

for (let i = 0; i < queue.length; i++) {
  const card = queue[i];
  const logical = logicalMap.get(card.logicalCardId);
  if (!logical) continue;

  const primaryQuery =
    card.rarity === 'MASTER_BALL'
      ? `ポケモンカード ${logical.name} ${card.cardNumber} マスターボール`
      : `ポケモンカード ${logical.name} ${card.cardNumber}`;

  const matchOptions = {
    setCode: card.setCode,
    rarity: card.rarity,
    isBasicEnergy: logical.isBasicEnergy,
  };

  try {
    const primaryJson = await fetchYahooItems(primaryQuery);
    const primaryHits = Array.isArray(primaryJson.hits) ? primaryJson.hits : [];
    let match = selectBestYahooItem(primaryHits, logical.name, card.cardNumber, matchOptions);

    if (!match) {
      await sleep(400);
      const fallbackQuery = logical.isBasicEnergy
        ? `ポケモンカード ${logical.name}`
        : `ポケモンカード ${logical.name} ${card.setCode}`;
      const fallbackJson = await fetchYahooItems(fallbackQuery);
      const fallbackHits = Array.isArray(fallbackJson.hits) ? fallbackJson.hits : [];
      match = selectBestYahooItem(fallbackHits, logical.name, card.cardNumber, matchOptions);
    }

    if (match) {
      const wrappedListings = Array.isArray(match.listings)
        ? match.listings.map((item) => ({
            shopName: item.shopName,
            price: item.price,
            url: wrapAffiliateUrl(item.url),
            matchedItemName: item.matchedItemName?.slice(0, 60),
          }))
        : undefined;

      snapshot.cards[card.id] = {
        ...snapshot.cards[card.id],
        sourceType: 'yahoo_api',
        shopMinPrice: match.minPrice,
        shopMedianPrice: match.medianPrice ?? match.minPrice,
        shopMaxPrice: match.maxPrice ?? match.minPrice,
        stockCount: match.itemCount,
        shopName: match.shopName,
        evidenceUrl: wrapAffiliateUrl(match.evidenceUrl),
        thumbnailUrl: match.thumbnailUrl,
        shopListings: wrappedListings,
        fetchedAt: new Date().toISOString(),
        note: `Yahoo!ショッピング「${match.matchedItemName.slice(0, 40)}」より取得`,
      };
      successCount++;
      console.log(
        `[${i + 1}/${queue.length}] ✓ ${logical.name} (${card.setCode} ${card.cardNumber}): ${match.minPrice}円 @ ${match.shopName}${match.thumbnailUrl ? ' [画像あり]' : ''}`,
      );
    } else {
      skippedCount++;
      console.log(
        `[${i + 1}/${queue.length}] - ${logical.name} (${card.setCode} ${card.cardNumber}): 一致する実在庫なし（既存値維持）`,
      );
    }
  } catch (err) {
    if (err.status === 429) {
      rateLimited = true;
      console.warn('');
      console.warn(
        `[${i + 1}/${queue.length}] ! レート制限到達のため中断しました。制限リセット後に \`npm.cmd run sync:yahoo -- --only-missing\` で続きから再開できます。`,
      );
      break;
    }
    skippedCount++;
    console.warn(`[${i + 1}/${queue.length}] ! ${logical.name}: 取得エラー (${err.message})`);
  }

  if (i < queue.length - 1) {
    await sleep(1100);
  }
}

snapshot.updatedAt = new Date().toISOString();
writeSnapshot(snapshotPath, snapshot);

console.log('');
console.log(
  `同期${rateLimited ? '中断' : '完了'}: 更新 ${successCount} 件 / スキップ ${skippedCount} 件`,
);
console.log(`出力先: ${snapshotPath}`);
