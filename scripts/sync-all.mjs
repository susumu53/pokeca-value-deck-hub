import { execFileSync } from 'node:child_process';

function runStep(label, args) {
  console.log('');
  console.log(`=== ${label} ===`);
  execFileSync('node', args, { stdio: 'inherit' });
}

runStep('1/4 TCGdex API (日本語カード詳細 & Cardmarket相場)', ['scripts/sync-tcgdex.mjs']);
runStep('2/4 Limitless TCG API (世界大会リアルタイムメタ)', ['scripts/sync-limitless.mjs']);
runStep('3/4 国内主要メディア 公式RSS (ポケカ飯 / ポケカブック)', ['scripts/sync-feeds.mjs']);
runStep('4/4 Yahoo!ショッピングAPI (未取得カード追加同期)', [
  'scripts/sync-yahoo-prices.mjs',
  '--only-missing',
  '--limit=15',
]);
