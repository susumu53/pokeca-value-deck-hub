import fs from 'node:fs';
import path from 'node:path';
import {
  loadDailyPriceLogModule,
  readSnapshot,
  writeSnapshot,
} from './lib/syncHelpers.mjs';

const rootDir = process.cwd();
const { appendDailyPriceLog } = loadDailyPriceLogModule(rootDir);

const liveMarket = readSnapshot(path.join(rootDir, 'src', 'data', 'liveMarketSnapshot.json'));
const liveTcgdex = readSnapshot(path.join(rootDir, 'src', 'data', 'liveTcgdexSnapshot.json'));
const logPath = path.join(rootDir, 'data', 'daily-price-log.json');

const existingLog = fs.existsSync(logPath)
  ? JSON.parse(fs.readFileSync(logPath, 'utf8'))
  : { updatedAt: null, cards: {} };

const jstDate = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
const nextLog = appendDailyPriceLog(existingLog, liveMarket, liveTcgdex, jstDate, 90);

fs.mkdirSync(path.dirname(logPath), { recursive: true });
writeSnapshot(logPath, nextLog);

console.log(
  `日次価格ログ記録完了 (${jstDate}): 追跡銘柄 ${Object.keys(nextLog.cards).length} 件`,
);
