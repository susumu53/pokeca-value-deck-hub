import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { generateBlogArticle, resolveAutoArticleType } from '@/blog/articleGenerator';
import { getArgValue, loadEnvLocal } from '@/blog/envLoader';
import { renderPreviewDocument } from '@/blog/htmlTemplates';
import {
  DEFAULT_LIVEDOOR_ATOMPUB_BASE,
  DEFAULT_LIVEDOOR_BLOG_ID,
  DEFAULT_LIVEDOOR_BLOG_URL,
  LivedoorAtomPubClient,
} from '@/blog/livedoorAtomPub';
import {
  appendPublishRecord,
  hasAlreadyPublished,
  readPublishHistory,
  writePublishHistory,
} from '@/blog/publishHistory';
import {
  resolveEffectiveSlot,
  resolveScheduledArticleType,
} from '@/blog/scheduleRouter';
import { resolveThumbnailInput } from '@/blog/thumbnailUploader';
import { BlogArticleType, PublishSlot } from '@/blog/types';
import { getJstDateString } from '@/lib/financialMetrics';

loadEnvLocal(process.cwd());

const args = process.argv.slice(2);
const shouldSync = args.includes('--sync');
const isDryRun = args.includes('--dry-run');
const isDraft = args.includes('--draft');
const isForce = args.includes('--force');
const noAi = args.includes('--no-ai');
const typeArg = (getArgValue(args, '--type=') ?? 'auto') as BlogArticleType | 'auto';
const slotArg = getArgValue(args, '--slot=') as PublishSlot | undefined;
const cardArg = getArgValue(args, '--card=');
const deckArg = getArgValue(args, '--deck=');
const animeArg = getArgValue(args, '--anime=');
const dateArg = getArgValue(args, '--date=');
const thumbnailArg = getArgValue(args, '--thumbnail=');

async function main(): Promise<void> {
  if (shouldSync) {
    console.log('=== Step 1: 最新データ同期 (scripts/sync-all.mjs) ===');
    execFileSync('node', ['scripts/sync-all.mjs'], { stdio: 'inherit' });
  }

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

  if (!isDryRun && (!livedoorId || !apiKey)) {
    console.error('');
    console.error('❌ LIVEDOOR_ID または LIVEDOOR_API_KEY が未設定のため自動投稿できません。');
    console.error('   .env.local（ローカル実行）または GitHub Secrets（定期実行）に以下を設定してください:');
    console.error('     LIVEDOOR_ID=あなたのlivedoor ID');
    console.error('     LIVEDOOR_API_KEY=AtomPub用APIキー');
    console.error(`     LIVEDOOR_BLOG_ID=${blogId}`);
    console.error(`     LIVEDOOR_BLOG_URL=${blogUrl}`);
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
      : undefined;

  const targetDateJst = dateArg ?? getJstDateString();
  const effectiveSlot = slotArg ? resolveEffectiveSlot(slotArg) : undefined;
  const targetArticleType: BlogArticleType =
    typeArg === 'auto'
      ? effectiveSlot
        ? resolveScheduledArticleType(targetDateJst, effectiveSlot)
        : resolveAutoArticleType(targetDateJst)
      : typeArg;

  const resolvedThumb = await resolveThumbnailInput({
    thumbnailArg,
    articleType: targetArticleType,
    client,
    isDryRun,
  });

  const hasExplicitThumbnailArg = Boolean(thumbnailArg?.trim());
  const history = readPublishHistory();
  const article = await generateBlogArticle({
    articleType: typeArg,
    slot: slotArg,
    targetCardId: cardArg,
    targetDeckSlug: deckArg,
    targetAnime: animeArg,
    asOfDateJst: targetDateJst,
    eyecatchUrl: hasExplicitThumbnailArg ? (resolvedThumb.eyecatchUrl ?? undefined) : undefined,
    fallbackEyecatchUrl: hasExplicitThumbnailArg ? undefined : (resolvedThumb.eyecatchUrl ?? undefined),
    history,
    geminiOptions: {
      enableAi: !noAi,
    },
  });

  if (!article.compliance.valid) {
    console.error('❌ コンプライアンス検証に失敗したため投稿を中止しました:');
    for (const err of article.compliance.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const previewDir = path.join(process.cwd(), 'preview');
  if (!fs.existsSync(previewDir)) {
    fs.mkdirSync(previewDir, { recursive: true });
  }
  const latestPreviewPath = path.join(previewDir, 'latest-article.html');
  fs.writeFileSync(latestPreviewPath, renderPreviewDocument(article), 'utf8');

  console.log('');
  console.log('=== Step 2: 記事生成 & 事前チェック ===');
  console.log(`  タイトル   : ${article.title}`);
  console.log(`  カテゴリ   : ${article.categoryName}`);
  console.log(`  種別       : ${article.articleType}`);
  const loggedThumb =
    article.eyecatchSource === 'none'
      ? 'なし'
      : (article.eyecatchUrl ?? resolvedThumb.eyecatchUrl ?? 'なし');
  console.log(`  サムネイル : ${loggedThumb} (${article.eyecatchSource ?? resolvedThumb.note})`);
  console.log(`  解説生成   : ${article.generatedBy}${article.model ? ` (${article.model})` : ''}`);
  console.log(`  公開モード : ${isDryRun ? 'DRY-RUN (送信なし)' : isDraft ? '下書き (draft)' : '即時公開 (publish)'}`);
  console.log(`  重複キー   : ${article.dedupeKey}`);
  console.log(`  プレビュー : ${latestPreviewPath}`);

  if (!isForce && hasAlreadyPublished(history, article.dedupeKey)) {
    console.log(`⏭ 重複防止: "${article.dedupeKey}" は既に投稿済みのためスキップします（強制再投稿は --force を指定）。`);
    return;
  }

  if (isDryRun || !client) {
    console.log('✅ DRY-RUN 完了: コンプライアンス検証・重複チェックともに正常です（Livedoorへの送信はスキップしました）。');
    return;
  }

  console.log('');
  console.log(`=== Step 3: Livedoor AtomPub 投稿 (${blogUrl} / ID: ${blogId}) ===`);

  const publishFlag = !isDraft;
  const result = await client.publishArticle({
    title: article.title,
    htmlBody: article.htmlBody,
    categoryName: article.categoryName,
    publish: publishFlag,
  });

  const nextHistory = appendPublishRecord(history, {
    publishedAt: new Date().toISOString(),
    asOfDateJst: article.asOfDateJst,
    articleType: article.articleType,
    dedupeKey: article.dedupeKey,
    title: article.title,
    categoryName: article.categoryName,
    postId: result.postId,
    postUrl: result.postUrl,
    publishMode: result.publishMode,
    targetCardId: article.targetCardId,
    targetHistoryId: article.targetHistoryId,
    targetDeckSlug: article.targetDeckSlug,
    targetAnimeKey: article.targetAnimeKey,
  });
  writePublishHistory(nextHistory);

  console.log('✅ Livedoor ブログへの投稿が完了しました！');
  console.log(`  記事ID   : ${result.postId}`);
  console.log(`  公開URL  : ${result.postUrl}`);
  console.log(`  カテゴリ : ${article.categoryName}`);
}

main().catch((err) => {
  console.error('❌ 自動投稿エラー:', err instanceof Error ? err.message : err);
  process.exit(1);
});
