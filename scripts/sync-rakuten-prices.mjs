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

const appId = process.env.RAKUTEN_APP_ID?.trim();
const affiliateId = process.env.RAKUTEN_AFFILIATE_ID?.trim();

if (!appId) {
  console.error('');
  console.error('====================================================================');
  console.error(' [エラー] 環境変数 RAKUTEN_APP_ID が設定されていません。');
  console.error('====================================================================');
  console.error(' 1. 楽天ウェブサービス (https://webservice.rakuten.co.jp/) へログイン');
  console.error(' 2.「アプリID発行」から無料で Application ID を発行（審査不要）');
  console.error(' 3. プロジェクトルートに .env.local を作成し以下を記載してください:');
  console.error('    RAKUTEN_APP_ID=あなたのアプリID');
  console.error('    RAKUTEN_AFFILIATE_ID=任意のアフィリエイトID');
  console.error(' 4. 再度 `npm.cmd run sync:rakuten` を実行してください。');
  console.error('');
  process.exit(1);
}

const { logicalCards, physicalCards } = loadCardCatalog(rootDir);
const { selectBestRakutenItem } = loadMarketSyncModule(rootDir);
const logicalMap = new Map(logicalCards.map((c) => [c.id, c]));

const snapshotPath = path.join(rootDir, 'src', 'data', 'liveMarketSnapshot.json');
const snapshot = readSnapshot(snapshotPath);
snapshot.cards = snapshot.cards || {};

const targetCards = physicalCards.filter(
  (card) => card.ungraded.shopMinPrice !== null && !card.id.includes('thin-promo'),
);

const limitArg = process.argv.find((arg) => arg.startsWith('--limit='));
const maxItems = limitArg ? Math.max(1, Number(limitArg.split('=')[1])) : targetCards.length;
const queue = targetCards.slice(0, maxItems);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchRakutenItems(keyword) {
  const params = new URLSearchParams({
    applicationId: appId,
    keyword,
    hits: '20',
    availability: '1',
    sort: '+itemPrice',
    NGKeyword: 'オリパ くじ 福袋 スリーブ デッキシールド プレイマット',
  });
  if (affiliateId) {
    params.set('affiliateId', affiliateId);
  }

  const endpoint = `https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601?${params.toString()}`;
  const res = await fetch(endpoint);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

console.log(`楽天市場API 同期開始: 対象 ${queue.length} 件 (レート制限対策のため約1.1秒/件で取得)`);

let successCount = 0;
let skippedCount = 0;

for (let i = 0; i < queue.length; i++) {
  const card = queue[i];
  const logical = logicalMap.get(card.logicalCardId);
  if (!logical) continue;

  const query = `ポケモンカード ${logical.name} ${card.cardNumber}`;
  try {
    const json = await fetchRakutenItems(query);
    const items = Array.isArray(json.Items) ? json.Items : [];
    const match = selectBestRakutenItem(items, logical.name, card.cardNumber);

    if (match) {
      snapshot.cards[card.id] = {
        ...snapshot.cards[card.id],
        sourceType: 'rakuten_api',
        shopMinPrice: match.minPrice,
        stockCount: match.itemCount,
        shopName: match.shopName,
        evidenceUrl: match.evidenceUrl,
        thumbnailUrl: match.thumbnailUrl,
        fetchedAt: new Date().toISOString(),
        note: `楽天市場「${match.matchedItemName.slice(0, 40)}」より取得`,
      };
      successCount++;
      console.log(
        `[${i + 1}/${queue.length}] ✓ ${logical.name} (${card.cardNumber}): ${match.minPrice}円 @ ${match.shopName}`,
      );
    } else {
      skippedCount++;
      console.log(
        `[${i + 1}/${queue.length}] - ${logical.name} (${card.cardNumber}): 一致する実在庫なし（既存値維持）`,
      );
    }
  } catch (err) {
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
console.log(`同期完了: 更新 ${successCount} 件 / スキップ ${skippedCount} 件`);
console.log(`出力先: ${snapshotPath}`);
