import { execFileSync } from 'node:child_process';

function runStep(label, args) {
  console.log('');
  console.log(`=== ${label} ===`);
  execFileSync('node', args, { stdio: 'inherit' });
}

runStep('1/6 TCGdex API (日本語カード詳細 & Cardmarket相場)', ['scripts/sync-tcgdex.mjs']);
runStep('2/6 Limitless TCG API (世界大会リアルタイムメタ)', ['scripts/sync-limitless.mjs']);
runStep(
  '3/6 国内外ポケカ情報源 RSS/Atom (公式/大会/ショップ/ニュース/note/PokéBeach)',
  ['scripts/sync-feeds.mjs'],
);
runStep('4/6 BOOKOFF公式 高価買取リスト (実測買取価格)', ['scripts/sync-bookoff-buyback.mjs']);
runStep('5/6 Yahoo!ショッピングAPI (未取得カード追加同期)', [
  'scripts/sync-yahoo-prices.mjs',
  '--only-missing',
  '--limit=15',
]);
runStep('6/6 日次実測価格ログ記録 (data/daily-price-log.json)', [
  'scripts/record-price-log.mjs',
]);
