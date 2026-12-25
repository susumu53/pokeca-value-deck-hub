import fs from 'node:fs';
import path from 'node:path';
import { generateBlogArticle } from '@/blog/articleGenerator';
import { getArgValue, loadEnvLocal } from '@/blog/envLoader';
import { renderPreviewDocument } from '@/blog/htmlTemplates';
import { readPublishHistory } from '@/blog/publishHistory';
import { BlogArticleType, PublishSlot } from '@/blog/types';

loadEnvLocal(process.cwd());

const args = process.argv.slice(2);
const typeArg = (getArgValue(args, '--type=') ?? 'auto') as BlogArticleType | 'auto';
const slotArg = getArgValue(args, '--slot=') as PublishSlot | undefined;
const cardArg = getArgValue(args, '--card=');
const deckArg = getArgValue(args, '--deck=');
const animeArg = getArgValue(args, '--anime=');
const dateArg = getArgValue(args, '--date=');
const outArg = getArgValue(args, '--out=');
const noAi = args.includes('--no-ai');

async function main(): Promise<void> {
  const history = readPublishHistory();
  const article = await generateBlogArticle({
    articleType: typeArg,
    slot: slotArg,
    targetCardId: cardArg,
    targetDeckSlug: deckArg,
    targetAnime: animeArg,
    asOfDateJst: dateArg,
    history,
    geminiOptions: {
      enableAi: !noAi,
    },
  });

  if (!article.compliance.valid) {
    console.error('❌ コンプライアンス検証エラー:');
    for (const err of article.compliance.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const previewDir = path.join(process.cwd(), 'preview');
  if (!fs.existsSync(previewDir)) {
    fs.mkdirSync(previewDir, { recursive: true });
  }

  const html = renderPreviewDocument(article);
  const targetSuffix = article.targetCardId
    ? `-${article.targetCardId}`
    : article.targetDeckSlug
      ? `-${article.targetDeckSlug}`
      : article.targetAnimeKey
        ? `-${article.targetAnimeKey}`
        : '';
  const datedFileName = `${article.asOfDateJst}-${article.articleType}${targetSuffix}.html`;
  const primaryOut = outArg
    ? path.resolve(process.cwd(), outArg)
    : path.join(previewDir, datedFileName);
  const latestOut = path.join(previewDir, 'latest-article.html');

  fs.mkdirSync(path.dirname(primaryOut), { recursive: true });
  fs.writeFileSync(primaryOut, html, 'utf8');
  fs.writeFileSync(latestOut, html, 'utf8');

  console.log('✅ ブログ記事プレビューを生成しました');
  console.log(`  種別       : ${article.articleType}`);
  console.log(`  カテゴリ   : ${article.categoryName}`);
  console.log(`  タイトル   : ${article.title}`);
  console.log(`  サムネイル : ${article.eyecatchUrl ?? 'なし'} (${article.eyecatchSource ?? '-'})`);
  console.log(`  解説生成   : ${article.generatedBy}${article.model ? ` (${article.model})` : ''}`);
  console.log(`  重複キー   : ${article.dedupeKey}`);
  console.log(`  コンプラ   : PASS`);
  console.log(`  保存先     : ${primaryOut}`);
  console.log(`  最新リンク : ${latestOut}`);
}

main().catch((err) => {
  console.error('❌ 記事生成エラー:', err instanceof Error ? err.message : err);
  process.exit(1);
});
