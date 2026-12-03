import { loadEnvLocal } from '@/blog/envLoader';
import {
  DEFAULT_LIVEDOOR_ATOMPUB_BASE,
  DEFAULT_LIVEDOOR_BLOG_ID,
  DEFAULT_LIVEDOOR_BLOG_URL,
  LivedoorAtomPubClient,
} from '@/blog/livedoorAtomPub';

loadEnvLocal(process.cwd());

const livedoorId = (process.env.LIVEDOOR_ID ?? '').trim();
const apiKey = (process.env.LIVEDOOR_API_KEY ?? '').trim();
const blogId =
  (process.env.LIVEDOOR_BLOG_ID ?? DEFAULT_LIVEDOOR_BLOG_ID).trim() ||
  DEFAULT_LIVEDOOR_BLOG_ID;
const blogUrl =
  (process.env.LIVEDOOR_BLOG_URL ?? DEFAULT_LIVEDOOR_BLOG_URL).trim() ||
  DEFAULT_LIVEDOOR_BLOG_URL;
const atomPubBaseUrl =
  (process.env.LIVEDOOR_ATOMPUB_BASE ?? DEFAULT_LIVEDOOR_ATOMPUB_BASE).trim() ||
  DEFAULT_LIVEDOOR_ATOMPUB_BASE;

async function main(): Promise<void> {
  console.log('=== Livedoor ブログ AtomPub 接続診断 ===');
  console.log(`対象ブログID  : ${blogId}`);
  console.log(`対象ブログURL : ${blogUrl}`);
  console.log(`エンドポイント: ${atomPubBaseUrl}/${blogId}/article`);

  if (!livedoorId || !apiKey) {
    console.error('');
    console.error('[未設定] .env.local に LIVEDOOR_ID と LIVEDOOR_API_KEY が設定されていません。');
    console.error('以下の形式で .env.local に追記してから再実行してください:');
    console.error('  LIVEDOOR_ID=あなたのlivedoor ID');
    console.error('  LIVEDOOR_API_KEY=AtomPub用APIキー');
    console.error(`  LIVEDOOR_BLOG_ID=${blogId}`);
    console.error(`  LIVEDOOR_BLOG_URL=${blogUrl}`);
    process.exit(1);
  }

  const client = new LivedoorAtomPubClient({
    livedoorId,
    apiKey,
    blogId,
    blogUrl,
    atomPubBaseUrl,
  });

  const status = await client.checkConnection();
  console.log('✅ Livedoor AtomPub 認証成功！');
  console.log(`  ブログタイトル : ${status.blogTitle ?? '(取得なし)'}`);
  if (status.categories.length > 0) {
    console.log(`  検出カテゴリ   : ${status.categories.join(', ')}`);
  } else {
    console.log('  検出カテゴリ   : （初回投稿時にカテゴリ名が自動作成されます）');
  }
}

main().catch((err) => {
  console.error('❌ Livedoor接続テストに失敗しました:', err instanceof Error ? err.message : err);
  process.exit(1);
});
