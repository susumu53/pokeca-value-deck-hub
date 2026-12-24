import { execFileSync } from 'node:child_process';

function runStep(label, args) {
  console.log('');
  console.log(`=== ${label} ===`);
  try {
    execFileSync('node', args, { stdio: 'inherit' });
  } catch (err) {
    console.warn(`⚠ ${label} でエラーが発生しましたが、既存スナップショットを保持して続行します:`, err instanceof Error ? err.message : err);
  }
}

runStep('1/10 アニメ・ゲーム多系統 RSS/Atom', ['scripts/sync-anime-game-feeds.mjs']);
runStep('2/10 商用安全アニメAPI (Annict/しょぼい/Netflix/ニコニコ/Kitsu)', ['scripts/sync-anime-sources.mjs']);
runStep('3/10 Steam公式API群 (セール/売れ筋/新作/実同接/好評率)', ['scripts/sync-steam-store.mjs']);
runStep('4/10 ゲーム配信者データ (Twitch匿名集計/YouTube無料RSS/ニコニコ実況)', ['scripts/sync-game-streamers.mjs']);
runStep('5/10 TCGdex API (日本語カード詳細 & Cardmarket相場)', ['scripts/sync-tcgdex.mjs']);
runStep('6/10 Limitless TCG API (世界大会リアルタイムメタ)', ['scripts/sync-limitless.mjs']);
runStep(
  '7/10 国内外ポケカ情報源 RSS/Atom (公式/大会/ショップ/ニュース/note/PokéBeach)',
  ['scripts/sync-feeds.mjs'],
);
runStep('8/10 BOOKOFF公式 高価買取リスト (実測買取価格)', ['scripts/sync-bookoff-buyback.mjs']);
runStep('9/10 Yahoo!ショッピングAPI (未取得カード追加同期)', [
  'scripts/sync-yahoo-prices.mjs',
  '--only-missing',
  '--limit=15',
]);
runStep('10/10 日次実測価格ログ記録 (data/daily-price-log.json)', [
  'scripts/record-price-log.mjs',
]);
