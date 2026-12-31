import { generateBlogArticle } from '@/blog/articleGenerator';
import { getArgValue, loadEnvLocal } from '@/blog/envLoader';
import {
  DEFAULT_LIVEDOOR_ATOMPUB_BASE,
  DEFAULT_LIVEDOOR_BLOG_ID,
  DEFAULT_LIVEDOOR_BLOG_URL,
  LivedoorAtomPubClient,
} from '@/blog/livedoorAtomPub';
import { readPublishHistory } from '@/blog/publishHistory';
import { readThumbnailStore } from '@/blog/thumbnailStore';
import { AnimeGameArticleType, BlogArticleType } from '@/blog/types';

loadEnvLocal(process.cwd());

const args = process.argv.slice(2);
const noAi = args.includes('--no-ai');
const onlyMedia = args.includes('--only-media');
const includeDrafts = args.includes('--include-drafts');
const isDryRun = args.includes('--dry-run');
const postIdsArg = getArgValue(args, '--post-ids=');
const postIdFilter = postIdsArg
  ? new Set(
      postIdsArg
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    )
  : null;

const MEDIA_TYPES: ReadonlySet<BlogArticleType> = new Set<AnimeGameArticleType>([
  'anime-work-spotlight',
  'anime-strongest-character',
  'anime-strongest-ranking',
  'anime-strongest-matchup',
  'anime-beauty-character',
  'anime-beauty-ranking',
  'anime-morning-digest',
  'anime-composite-ranking',
  'anime-vod-broadcast-guide',
  'upcoming-anime-watchlist',
  'anime-niconico-netflix-trend',
  'game-streamer-popular',
  'game-hidden-gems-and-sales',
  'game-want-to-play-radar',
  'game-streamer-buzz-digest',
  'weekly-anime-game-wrapup',
]);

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
  if (!isDryRun && (!livedoorId || !apiKey)) {
    console.error('❌ LIVEDOOR_ID または LIVEDOOR_API_KEY が未設定です。');
    process.exit(1);
  }

  const history = readPublishHistory();
  if (history.records.length === 0) {
    console.log('更新対象の記事履歴がありません。');
    return;
  }

  const thumbStore = readThumbnailStore();
  if (!isDryRun && Object.keys(thumbStore.urls).length === 0) {
    console.error('❌ data/livedoor-thumbnails.json に画像URLがありません。先に npm.cmd run livedoor:thumbnails を実行してください。');
    process.exit(1);
  }

  const client =
    !isDryRun && livedoorId && apiKey
      ? new LivedoorAtomPubClient({
          livedoorId,
          apiKey,
          blogId,
          blogUrl,
          atomPubBaseUrl,
        })
      : null;

  // postIdごとに最新の履歴のみ残し、古い投稿から順番に更新（トップページの並び順・公開状態を維持）
  const seenPostIds = new Set<string>();
  const dedupedNewestFirst = history.records.filter((rec) => {
    if (seenPostIds.has(rec.postId)) return false;
    seenPostIds.add(rec.postId);
    return true;
  });

  const records = dedupedNewestFirst
    .filter((rec) => {
      if (postIdFilter && !postIdFilter.has(rec.postId)) return false;
      if (onlyMedia && !MEDIA_TYPES.has(rec.articleType)) return false;
      if (!includeDrafts && rec.publishMode !== 'publish') return false;
      return true;
    })
    .reverse();

  if (records.length === 0) {
    console.log('条件に一致する更新対象記事がありません。');
    return;
  }

  let updated = 0;

  for (const rec of records) {
    const article = await generateBlogArticle({
      articleType: rec.articleType,
      asOfDateJst: rec.asOfDateJst,
      targetCardId: rec.targetCardId,
      targetHistoryId: rec.targetHistoryId,
      targetDeckSlug: rec.targetDeckSlug,
      targetAnime: rec.targetAnimeKey,
      geminiOptions: { enableAi: !noAi },
    });

    if (!article.compliance.valid) {
      console.error(`❌ コンプライアンスエラー (${rec.postId}): ${article.compliance.errors.join('; ')}`);
      continue;
    }

    if (
      onlyMedia &&
      !isDryRun &&
      article.domain !== 'anime' &&
      !article.htmlBody.includes('ag-eyecatch-img')
    ) {
      console.error(`❌ アイキャッチ画像が未反映のためスキップ (${rec.postId} / ${rec.articleType})`);
      continue;
    }

    if (isDryRun || !client) {
      console.log(
        `🧪 DRY-RUN 対象 [${rec.categoryName}] ID=${rec.postId} type=${rec.articleType} hasEyecatch=${article.htmlBody.includes('ag-eyecatch-img')}`,
      );
      updated += 1;
      continue;
    }

    const res = await client.updateArticle(rec.postId, {
      title: article.title,
      htmlBody: article.htmlBody,
      categoryName: rec.categoryName,
      publish: rec.publishMode === 'publish',
    });

    updated += 1;
    console.log(`✅ 更新完了 [${rec.categoryName}] ID=${res.postId} (${res.postUrl})`);
    await sleep(2000);
  }

  console.log(
    `${isDryRun ? 'DRY-RUN確認' : '既存記事のサムネイル反映'}完了: ${updated} / ${records.length} 件`,
  );
}

main().catch((err) => {
  console.error('❌ 一括更新エラー:', err instanceof Error ? err.message : err);
  process.exit(1);
});
