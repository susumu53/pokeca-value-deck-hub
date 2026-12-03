import { generateBlogArticle } from '@/blog/articleGenerator';
import { loadEnvLocal } from '@/blog/envLoader';
import {
  DEFAULT_LIVEDOOR_ATOMPUB_BASE,
  DEFAULT_LIVEDOOR_BLOG_ID,
  DEFAULT_LIVEDOOR_BLOG_URL,
  LivedoorAtomPubClient,
} from '@/blog/livedoorAtomPub';
import { readPublishHistory } from '@/blog/publishHistory';
import { readThumbnailStore } from '@/blog/thumbnailStore';

loadEnvLocal(process.cwd());

const noAi = process.argv.includes('--no-ai') || true;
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  if (!livedoorId || !apiKey) {
    console.error('❌ LIVEDOOR_ID または LIVEDOOR_API_KEY が未設定です。');
    process.exit(1);
  }

  const history = readPublishHistory();
  if (history.records.length === 0) {
    console.log('更新対象の記事履歴がありません。');
    return;
  }

  const thumbStore = readThumbnailStore();
  if (Object.keys(thumbStore.urls).length === 0) {
    console.error('❌ data/livedoor-thumbnails.json に画像URLがありません。先に npm.cmd run livedoor:thumbnails を実行してください。');
    process.exit(1);
  }

  const client = new LivedoorAtomPubClient({
    livedoorId,
    apiKey,
    blogId,
    blogUrl,
    atomPubBaseUrl,
  });

  // 古い投稿から順番に更新（トップページの並び順・公開状態を維持）
  const records = [...history.records].reverse();
  let updated = 0;

  for (const rec of records) {
    const article = await generateBlogArticle({
      articleType: rec.articleType,
      asOfDateJst: rec.asOfDateJst,
      targetCardId: rec.targetCardId,
      targetHistoryId: rec.targetHistoryId,
      geminiOptions: { enableAi: !noAi },
    });

    if (!article.compliance.valid) {
      console.error(`❌ コンプライアンスエラー (${rec.postId}): ${article.compliance.errors.join('; ')}`);
      continue;
    }

    const res = await client.updateArticle(rec.postId, {
      title: article.title,
      htmlBody: article.htmlBody,
      categoryName: article.categoryName,
      publish: rec.publishMode === 'publish',
    });

    updated += 1;
    console.log(`✅ 更新完了 [${rec.categoryName}] ID=${res.postId} (${res.postUrl})`);
    await sleep(2000);
  }

  console.log(`既存記事のサムネイル反映完了: ${updated} / ${records.length} 件`);
}

main().catch((err) => {
  console.error('❌ 一括更新エラー:', err instanceof Error ? err.message : err);
  process.exit(1);
});
