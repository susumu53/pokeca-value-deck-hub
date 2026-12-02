import fs from 'node:fs';
import path from 'node:path';
import { readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';

const rootDir = process.cwd();
const csvPath = path.join(rootDir, 'data', 'manual-price-overrides.csv');
const snapshotPath = path.join(rootDir, 'src', 'data', 'liveMarketSnapshot.json');

if (!fs.existsSync(csvPath)) {
  console.error(`CSVファイルが見つかりません: ${csvPath}`);
  process.exit(1);
}

const raw = fs.readFileSync(csvPath, 'utf8').trim();
const lines = raw.split(/\r?\n/).filter((line) => line.trim() !== '');

if (lines.length <= 1) {
  console.log('data/manual-price-overrides.csv にデータ行がないため処理をスキップしました。');
  process.exit(0);
}

const snapshot = readSnapshot(snapshotPath);
snapshot.cards = snapshot.cards || {};

function parseOptionalInt(val) {
  if (val === undefined || val === null || val.trim() === '') return undefined;
  const num = Number(val.trim());
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : undefined;
}

let updatedCount = 0;

for (let i = 1; i < lines.length; i++) {
  const cols = lines[i].split(',').map((c) => c.trim());
  const [
    physicalCardId,
    shopMinRaw,
    fleaMedianRaw,
    buybackMaxRaw,
    shopName,
    evidenceUrl,
    fetchedAt,
    note,
  ] = cols;

  if (!physicalCardId) continue;

  const shopMinPrice = parseOptionalInt(shopMinRaw);
  const fleaMarketMedian = parseOptionalInt(fleaMedianRaw);
  const buybackMaxPrice = parseOptionalInt(buybackMaxRaw);

  snapshot.cards[physicalCardId] = {
    ...snapshot.cards[physicalCardId],
    sourceType: 'manual_csv',
    ...(shopMinPrice !== undefined ? { shopMinPrice } : {}),
    ...(fleaMarketMedian !== undefined ? { fleaMarketMedian } : {}),
    ...(buybackMaxPrice !== undefined ? { buybackMaxPrice } : {}),
    shopName: shopName || '手動実測調査',
    evidenceUrl: evidenceUrl || null,
    thumbnailUrl: snapshot.cards[physicalCardId]?.thumbnailUrl ?? null,
    fetchedAt: fetchedAt || new Date().toISOString(),
    note: note || 'CSV手動オーバーライドにより更新',
  };
  updatedCount++;
}

snapshot.updatedAt = new Date().toISOString();
writeSnapshot(snapshotPath, snapshot);
console.log(`CSV同期完了: ${updatedCount} 件の価格・根拠を liveMarketSnapshot.json に反映しました。`);
