import { ARTICLE_CATEGORY_MAP } from '@/blog/articleGenerator';
import { loadEnvLocal } from '@/blog/envLoader';
import {
  DEFAULT_SEESAA_BLOG_ID,
  DEFAULT_SEESAA_BLOG_SUBDOMAIN,
  DEFAULT_SEESAA_RPC_URL,
  SeesaaXmlRpcClient,
} from '@/blog/seesaaXmlRpc';

loadEnvLocal(process.cwd());

const email = (process.env.SEESAA_EMAIL ?? '').trim();
const password = process.env.SEESAA_PASSWORD ?? '';
const blogId = (process.env.SEESAA_BLOG_ID ?? DEFAULT_SEESAA_BLOG_ID).trim() || DEFAULT_SEESAA_BLOG_ID;
const blogSubdomain =
  (process.env.SEESAA_BLOG_SUBDOMAIN ?? DEFAULT_SEESAA_BLOG_SUBDOMAIN).trim() ||
  DEFAULT_SEESAA_BLOG_SUBDOMAIN;
const rpcUrl = (process.env.SEESAA_RPC_URL ?? DEFAULT_SEESAA_RPC_URL).trim() || DEFAULT_SEESAA_RPC_URL;

async function main(): Promise<void> {
  console.log('=== Seesaa ブログ XML-RPC 接続診断 ===');
  console.log(`対象ブログID     : ${blogId}`);
  console.log(`対象サブドメイン : ${blogSubdomain} (https://${blogSubdomain}.seesaa.net/)`);
  console.log(`エンドポイント   : ${rpcUrl}`);

  if (!email || !password) {
    console.error('');
    console.error('[未設定] .env.local に SEESAA_EMAIL と SEESAA_PASSWORD が設定されていません。');
    console.error('以下の形式で .env.local に追記してから再実行してください:');
    console.error('  SEESAA_EMAIL=登録メールアドレス');
    console.error('  SEESAA_PASSWORD=ログインパスワード');
    console.error(`  SEESAA_BLOG_ID=${blogId}`);
    console.error(`  SEESAA_BLOG_SUBDOMAIN=${blogSubdomain}`);
    process.exit(1);
  }

  const client = new SeesaaXmlRpcClient({
    endpoint: rpcUrl,
    blogId,
    blogSubdomain,
    username: email,
    password,
  });

  const blogs = await client.getUsersBlogs();
  const resolved = await client.resolveTargetBlog();
  console.log(`認証成功！保有ブログ数: ${blogs.length}`);
  for (const b of blogs) {
    const marker =
      b.blogid === resolved.blogId || b.url.includes(blogSubdomain) ? ' <-- TARGET' : '';
    console.log(`  - [${b.blogid}] ${b.blogName} (${b.url})${marker}`);
  }

  console.log(`解決済み投稿先: blogid=${resolved.blogId}, url=${resolved.blogUrl}`);

  if (!blogs.some((b) => b.blogid === resolved.blogId || b.url.includes(blogSubdomain))) {
    console.warn(
      `⚠ 指定した blogId "${blogId}" / サブドメイン "${blogSubdomain}" が一覧に見つかりませんでした。設定を確認してください。`,
    );
  }

  const categories = await client.getCategoryList();
  console.log('');
  console.log(`登録済みカテゴリ数: ${categories.length}`);
  for (const c of categories) {
    console.log(`  - [${c.categoryId}] ${c.categoryName}`);
  }

  const recommended = Object.values(ARTICLE_CATEGORY_MAP);
  const existingNames = new Set(categories.map((c) => c.categoryName.trim()));
  const missing = recommended.filter((name) => !existingNames.has(name));

  if (missing.length > 0) {
    console.log('');
    console.log('💡 Seesaa管理画面で以下のカテゴリを事前作成すると自動で振り分けられます:');
    for (const m of missing) {
      console.log(`  - ${m}`);
    }
  } else {
    console.log('');
    console.log('✅ 推奨カテゴリ4種がすべてSeesaa側に登録されています。');
  }
}

main().catch((err) => {
  console.error('❌ Seesaa接続テストに失敗しました:', err instanceof Error ? err.message : err);
  process.exit(1);
});
