import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { generateBlogArticle } from '@/blog/articleGenerator';
import { getArgValue, loadEnvLocal } from '@/blog/envLoader';
import { renderPreviewDocument } from '@/blog/htmlTemplates';
import {
  appendPublishRecord,
  hasAlreadyPublished,
  readPublishHistory,
  writePublishHistory,
} from '@/blog/publishHistory';
import {
  DEFAULT_SEESAA_BLOG_ID,
  DEFAULT_SEESAA_BLOG_SUBDOMAIN,
  DEFAULT_SEESAA_RPC_URL,
  SeesaaXmlRpcClient,
} from '@/blog/seesaaXmlRpc';
import { BlogArticleType } from '@/blog/types';

loadEnvLocal(process.cwd());

const args = process.argv.slice(2);
const shouldSync = args.includes('--sync');
const isDryRun = args.includes('--dry-run');
const isDraft = args.includes('--draft');
const isForce = args.includes('--force');
const noAi = args.includes('--no-ai');
const typeArg = (getArgValue(args, '--type=') ?? 'auto') as BlogArticleType | 'auto';
const cardArg = getArgValue(args, '--card=');
const dateArg = getArgValue(args, '--date=');

async function main(): Promise<void> {
  if (shouldSync) {
    console.log('=== Step 1: 最新データ同期 (scripts/sync-all.mjs) ===');
    execFileSync('node', ['scripts/sync-all.mjs'], { stdio: 'inherit' });
  }

  const history = readPublishHistory();
  const article = await generateBlogArticle({
    articleType: typeArg,
    targetCardId: cardArg,
    asOfDateJst: dateArg,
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
  console.log(`  解説生成   : ${article.generatedBy}${article.model ? ` (${article.model})` : ''}`);
  console.log(`  公開モード : ${isDryRun ? 'DRY-RUN (送信なし)' : isDraft ? '下書き (draft)' : '即時公開 (publish)'}`);
  console.log(`  重複キー   : ${article.dedupeKey}`);
  console.log(`  プレビュー : ${latestPreviewPath}`);

  if (!isForce && hasAlreadyPublished(history, article.dedupeKey)) {
    console.log(`⏭ 重複防止: "${article.dedupeKey}" は既に投稿済みのためスキップします（強制再投稿は --force を指定）。`);
    return;
  }

  if (isDryRun) {
    console.log('✅ DRY-RUN 完了: コンプライアンス検証・重複チェックともに正常です（Seesaaへの送信はスキップしました）。');
    return;
  }

  const email = (process.env.SEESAA_EMAIL ?? '').trim();
  const password = process.env.SEESAA_PASSWORD ?? '';
  const blogId = (process.env.SEESAA_BLOG_ID ?? DEFAULT_SEESAA_BLOG_ID).trim() || DEFAULT_SEESAA_BLOG_ID;
  const blogSubdomain =
    (process.env.SEESAA_BLOG_SUBDOMAIN ?? DEFAULT_SEESAA_BLOG_SUBDOMAIN).trim() ||
    DEFAULT_SEESAA_BLOG_SUBDOMAIN;
  const rpcUrl = (process.env.SEESAA_RPC_URL ?? DEFAULT_SEESAA_RPC_URL).trim() || DEFAULT_SEESAA_RPC_URL;

  if (!email || !password) {
    console.error('');
    console.error('❌ SEESAA_EMAIL または SEESAA_PASSWORD が未設定のため自動投稿できません。');
    console.error('   .env.local（ローカル実行）または GitHub Secrets（定期実行）に以下を設定してください:');
    console.error('     SEESAA_EMAIL=登録メールアドレス');
    console.error('     SEESAA_PASSWORD=ログインパスワード');
    console.error(`     SEESAA_BLOG_ID=${blogId}`);
    console.error(`     SEESAA_BLOG_SUBDOMAIN=${blogSubdomain}`);
    process.exit(1);
  }

  console.log('');
  console.log(`=== Step 3: Seesaa XML-RPC 投稿 (${blogSubdomain}.seesaa.net / ID: ${blogId}) ===`);
  const client = new SeesaaXmlRpcClient({
    endpoint: rpcUrl,
    blogId,
    blogSubdomain,
    username: email,
    password,
  });

  const publishFlag = !isDraft;
  const result = await client.publishArticle({
    title: article.title,
    htmlBody: article.htmlBody,
    categoryName: article.categoryName,
    keywords: article.keywords,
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
    publishMode: publishFlag ? 'publish' : 'draft',
    targetCardId: article.targetCardId,
  });
  writePublishHistory(nextHistory);

  console.log('✅ Seesaa ブログへの投稿が完了しました！');
  console.log(`  記事ID     : ${result.postId}`);
  console.log(`  推測URL    : ${result.postUrl}`);
  console.log(`  カテゴリ一致: ${result.categoryMatched ? 'はい' : 'いいえ（未登録のためデフォルト）'}`);
  if (result.warnings.length > 0) {
    console.log('  警告:');
    for (const w of result.warnings) {
      console.log(`    - ${w}`);
    }
  }
}

main().catch((err) => {
  console.error('❌ 自動投稿エラー:', err instanceof Error ? err.message : err);
  process.exit(1);
});
