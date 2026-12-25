import fs from 'node:fs';
import path from 'node:path';
import { loadAffiliateConfig } from '@/blog/affiliate';
import { selectLeadCardProfile } from '@/blog/articleGenerator';
import { loadEnvLocal } from '@/blog/envLoader';
import { DEFAULT_LIVEDOOR_BLOG_URL } from '@/blog/livedoorAtomPub';
import {
  buildAffiliateSidebarWidgetHtml,
  buildBlogCustomCss,
  buildGlobalNavMenuHtml,
  buildMobileHeaderMenuHtml,
  extractLivedoorCategoryMap,
} from '@/blog/menuBuilder';
import { readPublishHistory } from '@/blog/publishHistory';
import { HISTORICAL_ASSET_CASE_STUDIES } from '@/data/historicalAssets';
import { buildAllFinancialProfiles } from '@/lib/financialMetrics';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';

loadEnvLocal(process.cwd());

const args = process.argv.slice(2);
const isOffline = args.includes('--offline');
const blogUrl =
  (process.env.LIVEDOOR_BLOG_URL ?? DEFAULT_LIVEDOOR_BLOG_URL).trim() ||
  DEFAULT_LIVEDOOR_BLOG_URL;

const FALLBACK_CATEGORY_MAP: Record<string, string> = {
  市況レポート: `${blogUrl.replace(/\/+$/, '')}/archives/cat_281281.html`,
  今期アニメランキング: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291564.html`,
  配信人気ゲーム: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291565.html`,
  アニメ最新ニュース: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291603.html`,
  アニメ配信・放送ガイド: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291604.html`,
  アニメ話題・トレンド: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291605.html`,
  隠れた名作・面白いゲーム: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291606.html`,
  やってみたい新作・体験版: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291607.html`,
  週次トレンドまとめ: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291608.html`,
  ポケモン: `${blogUrl.replace(/\/+$/, '')}/archives/cat_291610.html`,
};

async function fetchCategoryMap(): Promise<Record<string, string>> {
  if (isOffline) {
    return { ...FALLBACK_CATEGORY_MAP };
  }

  try {
    const res = await fetch(blogUrl, {
      headers: {
        'User-Agent': 'PokecaAssetResearchBlog/1.0',
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.warn(`⚠ ${blogUrl} 取得失敗 (HTTP ${res.status})。既知カテゴリマップを使用します。`);
      return { ...FALLBACK_CATEGORY_MAP };
    }
    const html = await res.text();
    const extracted = extractLivedoorCategoryMap(html);
    return { ...FALLBACK_CATEGORY_MAP, ...extracted };
  } catch (err) {
    console.warn(
      `⚠ カテゴリ自動取得をスキップします: ${err instanceof Error ? err.message : String(err)}`,
    );
    return { ...FALLBACK_CATEGORY_MAP };
  }
}

const NON_POKECA_PREFIXES = ['anime-', 'upcoming-anime-', 'game-streamer-', 'game-hidden-', 'game-want-', 'weekly-anime-'];

function isPokecaThumbEligible(articleType: string): boolean {
  return !NON_POKECA_PREFIXES.some((prefix) => articleType.startsWith(prefix));
}

function buildPublishedCardThumbMap(): Record<string, string> {
  const history = readPublishHistory();
  const profiles = buildAllFinancialProfiles(getLogicalCards(), getPhysicalCards(), getDecks());
  const map: Record<string, string> = {};

  for (const rec of history.records) {
    if (!isPokecaThumbEligible(rec.articleType)) {
      continue;
    }
    const preferredIds = rec.targetHistoryId
      ? HISTORICAL_ASSET_CASE_STUDIES.find((c) => c.id === rec.targetHistoryId)
          ?.relatedPhysicalCardIds ?? []
      : [];
    const preferredProfiles = preferredIds
      .map((id) => profiles.find((p) => p.physicalCard.id === id))
      .filter((p): p is NonNullable<typeof p> => p !== undefined);

    const lead = selectLeadCardProfile(
      rec.articleType,
      profiles,
      preferredProfiles,
      rec.targetCardId,
    );
    const thumb = lead?.physicalCard.marketEvidence?.thumbnailUrl;
    if (rec.postId && thumb) {
      map[rec.postId] = thumb;
    }
  }
  return map;
}

async function main(): Promise<void> {
  const categoryMap = await fetchCategoryMap();
  const cardThumbMap = buildPublishedCardThumbMap();
  const rootDir = process.cwd();
  const templatesDir = path.join(rootDir, 'templates');
  const previewDir = path.join(rootDir, 'preview');

  fs.mkdirSync(templatesDir, { recursive: true });
  fs.mkdirSync(previewDir, { recursive: true });

  const affiliateConfig = loadAffiliateConfig(rootDir);
  const globalNavHtml = buildGlobalNavMenuHtml(categoryMap, blogUrl, cardThumbMap);
  const mobileNavHtml = buildMobileHeaderMenuHtml(categoryMap, blogUrl);
  const affiliateWidgetHtml = buildAffiliateSidebarWidgetHtml(affiliateConfig, blogUrl);
  const customCss = buildBlogCustomCss();

  const globalNavPath = path.join(templatesDir, 'global_nav_menu.html');
  const mobileNavPath = path.join(templatesDir, 'mobile_header_menu.html');
  const affiliateWidgetPath = path.join(templatesDir, 'affiliate_sidebar_widget.html');
  const cssPath = path.join(templatesDir, 'blog_custom_style.css');
  const previewPath = path.join(previewDir, 'menu-preview.html');

  fs.writeFileSync(globalNavPath, `${globalNavHtml}\n`, 'utf8');
  fs.writeFileSync(mobileNavPath, `${mobileNavHtml}\n`, 'utf8');
  fs.writeFileSync(affiliateWidgetPath, `${affiliateWidgetHtml}\n`, 'utf8');
  fs.writeFileSync(cssPath, `${customCss}\n`, 'utf8');

  const previewDoc = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>アニメとゲーム　anime　game - メニュープレビュー</title>
  <style>${customCss}</style>
</head>
<body style="margin:0;">
  <div id="blog-header">
    <h1 id="blog-title"><a href="${blogUrl}">アニメとゲーム　anime　game</a></h1>
    <p id="blog-description">アニメランキング・ゲーム配信トレンド・ポケモンカード相場＆デッキ構築を横断整理</p>
  </div>
  ${globalNavHtml}
  <main style="max-width:980px;margin:0 auto;padding:0 16px;">
    <article class="article">
      <div class="article-date">2026-12-24</div>
      <h2 class="article-title"><a href="#">【サンプル】ホームページ風2段メニュー＆デザイン適用イメージ</a></h2>
      <p>管理画面に <code>global_nav_menu.html</code> と <code>blog_custom_style.css</code> を貼り付けると、アニメ（紫）・ゲーム（青）・ポケカ統合（金）のカラーアクセント付きでこのように表示されます。</p>
      <div class="article-continue"><a href="#">記事を読む →</a></div>
    </article>
    <h3>スマホ版フリーエリア用プレビュー（2段横スクロール）</h3>
    ${mobileNavHtml}
  </main>
</body>
</html>
`;
  fs.writeFileSync(previewPath, previewDoc, 'utf8');

  console.log('✅ Livedoor ホームページ風メニュー・CSSを生成しました');
  console.log(`  対象ブログ       : ${blogUrl}`);
  console.log(`  検出カテゴリ数       : ${Object.keys(categoryMap).length}件 (${Object.keys(categoryMap).join(', ') || 'なし'})`);
  console.log(`  カードサムネ登録数   : ${Object.keys(cardThumbMap).length}件`);
  console.log(`  PC用メニューHTML     : ${globalNavPath}`);
  console.log(`  スマホ用メニュー     : ${mobileNavPath}`);
  console.log(`  アフィリエイトパーツ : ${affiliateWidgetPath}`);
  console.log(`  カスタムCSS          : ${cssPath}`);
  console.log(`  プレビューHTML       : ${previewPath}`);
}

main().catch((err) => {
  console.error('❌ メニュー生成エラー:', err instanceof Error ? err.message : err);
  process.exit(1);
});
