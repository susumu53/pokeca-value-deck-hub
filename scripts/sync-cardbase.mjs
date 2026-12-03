import path from 'node:path';
import { loadCardCatalog, loadEnvLocal, readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';

const rootDir = process.cwd();
loadEnvLocal(rootDir);

const apiKey = process.env.CARDBASE_API_KEY?.trim();

if (!apiKey) {
  console.log('');
  console.log('====================================================================');
  console.log(' [案内] 環境変数 CARDBASE_API_KEY が未設定のため CardBase 同期をスキップします。');
  console.log('====================================================================');
  console.log(' ・CardBase API (https://pokecaai.vercel.app/) で無料APIキーを発行し、');
  console.log('   .env.local に CARDBASE_API_KEY=あなたのキー を追加すると日本語テキスト補完が有効になります。');
  console.log(' ・現在このサイトは TCGdex API (日本語版・キー不要) によりカード詳細を取得しています。');
  console.log('');
  process.exit(0);
}

const { logicalCards } = loadCardCatalog(rootDir);
const snapshotPath = path.join(rootDir, 'src', 'data', 'liveCardbaseSnapshot.json');
const snapshot = readSnapshot(snapshotPath);
snapshot.cards = snapshot.cards || {};

const uniqueTargets = logicalCards.filter((c) => !c.isBasicEnergy).slice(0, 30);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let synced = 0;

for (const card of uniqueTargets) {
  try {
    const url = `https://pokecaai.vercel.app/api/v1/cards?card_name=${encodeURIComponent(card.name)}`;
    const res = await fetch(url, {
      headers: {
        'X-API-Key': apiKey,
      },
    });
    if (!res.ok) {
      console.warn(`CardBase HTTP ${res.status} (${card.name})`);
      continue;
    }
    const json = await res.json();
    const list = Array.isArray(json.data) ? json.data : Array.isArray(json.cards) ? json.cards : [];
    if (list.length > 0) {
      snapshot.cards[card.id] = list[0];
      synced++;
    }
  } catch (err) {
    console.warn(`CardBase error (${card.name}): ${err.message}`);
  }
  await sleep(250);
}

snapshot.updatedAt = new Date().toISOString();
writeSnapshot(snapshotPath, snapshot);
console.log(`CardBase API 同期完了: ${synced} 件`);
