import {
  AffiliateConfig,
  buildAffiliateAmazonUrl,
  EMPTY_AFFILIATE_CONFIG,
  getActiveVodAffiliateOffers,
  getBuybackAffiliateOffers,
  getGamingGearOffers,
  hasAmazonAffiliate,
  hasYahooAffiliate,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';
import { escapeHtml } from '@/blog/compliance';

export type NavPillar = 'home' | 'anime' | 'game' | 'pokeca' | 'cross';

export interface NavMenuItem {
  id: string;
  label: string;
  icon: string;
  categoryName?: string;
  url?: string;
  badge?: string;
  external?: boolean;
  pillar?: NavPillar;
}

export const PRIMARY_MENU_ITEMS: readonly NavMenuItem[] = [
  { id: 'home', label: 'ホーム', icon: '🏠', pillar: 'home' },
  {
    id: 'anime-ranking',
    label: 'アニメランキング',
    icon: '👑',
    categoryName: '今期アニメランキング',
    pillar: 'anime',
  },
  {
    id: 'anime-news',
    label: 'アニメニュース',
    icon: '📺',
    categoryName: 'アニメ最新ニュース',
    pillar: 'anime',
  },
  {
    id: 'anime-vod',
    label: '配信・放送',
    icon: '🎬',
    categoryName: 'アニメ配信・放送ガイド',
    pillar: 'anime',
  },
  {
    id: 'game-popular',
    label: '配信人気ゲーム',
    icon: '🎮',
    categoryName: '配信人気ゲーム',
    pillar: 'game',
  },
  {
    id: 'game-gems',
    label: '名作・セール',
    icon: '✨',
    categoryName: '隠れた名作・面白いゲーム',
    pillar: 'game',
  },
] as const;

export const FEATURED_MENU_ITEMS: readonly NavMenuItem[] = [
  {
    id: 'anime-trend',
    label: 'アニメ話題',
    icon: '🔥',
    categoryName: 'アニメ話題・トレンド',
    badge: 'ANIME',
    pillar: 'anime',
  },
  {
    id: 'game-want',
    label: '新作・体験版',
    icon: '🆕',
    categoryName: 'やってみたい新作・体験版',
    badge: 'GAME',
    pillar: 'game',
  },
  {
    id: 'weekly-wrapup',
    label: '週次まとめ',
    icon: '📊',
    categoryName: '週次トレンドまとめ',
    badge: 'CROSS',
    pillar: 'cross',
  },
  {
    id: 'pokemon',
    label: 'ポケモン',
    icon: '🃏',
    categoryName: 'ポケモン',
    badge: 'POKE',
    pillar: 'pokeca',
  },
] as const;

export function extractLivedoorCategoryMap(html: string): Record<string, string> {
  const sanitizedHtml = html
    .replace(/<nav\b[^>]*id=["']pokeca-global-nav["'][^>]*>[\s\S]*?<\/nav>/gi, '')
    .replace(/<nav\b[^>]*aria-label=["']スマホメニュー["'][^>]*>[\s\S]*?<\/nav>/gi, '');

  const map: Record<string, string> = {};
  const regex =
    /<a\b([^>]*)href=["'](https?:\/\/[^"']*\/archives\/cat_\d+\.html)["']([^>]*)>([\s\S]*?)<\/a>/gi;

  for (const match of sanitizedHtml.matchAll(regex)) {
    const attrs = `${match[1]} ${match[3]}`;
    if (/pk-gnav-(?:link|sublink)/i.test(attrs) || /data-pillar=/i.test(attrs)) {
      continue;
    }
    const url = match[2].trim();
    const rawText = match[4].replace(/<[^>]+>/g, '').trim();
    const cleanName = rawText.replace(/\s*\(\d+\)\s*$/, '').trim();
    if (cleanName && !map[cleanName]) {
      map[cleanName] = url;
    }
  }
  return map;
}

export function resolveMenuItemHref(
  item: NavMenuItem,
  categoryMap: Record<string, string>,
  blogUrl: string,
): string {
  const cleanBase = `${blogUrl.replace(/\/+$/, '')}/`;
  if (item.url) {
    return item.url;
  }
  if (!item.categoryName) {
    return cleanBase;
  }
  if (categoryMap[item.categoryName]) {
    return categoryMap[item.categoryName];
  }
  return `${cleanBase}search?q=${encodeURIComponent(item.categoryName)}`;
}

export function buildGlobalNavMenuHtml(
  categoryMap: Record<string, string>,
  blogUrl: string = 'https://pokmon.doorblog.jp/',
  cardThumbMap: Record<string, string> = {},
): string {
  const cleanBase = `${blogUrl.replace(/\/+$/, '')}/`;
  const safeCardThumbJson = JSON.stringify(cardThumbMap).replace(/</g, '\\u003c');

  const primaryLinks = PRIMARY_MENU_ITEMS.map((item) => {
    const href = resolveMenuItemHref(item, categoryMap, cleanBase);
    const dataCat = item.categoryName
      ? ` data-cat="${escapeHtml(item.categoryName)}"`
      : ' data-home="1"';
    const dataPillar = item.pillar ? ` data-pillar="${escapeHtml(item.pillar)}"` : '';
    return `    <a href="${escapeHtml(href)}" class="pk-gnav-link"${dataCat}${dataPillar}>
      <span class="pk-gnav-icon">${item.icon}</span>
      <span class="pk-gnav-text">${escapeHtml(item.label)}</span>
    </a>`;
  }).join('\n');

  const featuredLinks = FEATURED_MENU_ITEMS.map((item) => {
    const href = resolveMenuItemHref(item, categoryMap, cleanBase);
    const dataCat = item.categoryName ? ` data-cat="${escapeHtml(item.categoryName)}"` : '';
    const dataPillar = item.pillar ? ` data-pillar="${escapeHtml(item.pillar)}"` : '';
    const extAttrs = item.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    const pillClass =
      item.pillar === 'anime'
        ? 'pk-gnav-pill pk-gnav-pill-anime'
        : item.pillar === 'game'
          ? 'pk-gnav-pill pk-gnav-pill-game'
          : item.pillar === 'cross'
            ? 'pk-gnav-pill pk-gnav-pill-cross'
            : 'pk-gnav-pill';
    const badgeHtml = item.badge
      ? `\n        <span class="${pillClass}">${escapeHtml(item.badge)}</span>`
      : '';
    return `      <a href="${escapeHtml(href)}" class="pk-gnav-sublink"${dataCat}${dataPillar}${extAttrs}>
        <span class="pk-gnav-subicon">${item.icon}</span>
        <span class="pk-gnav-subtext">${escapeHtml(item.label)}</span>${badgeHtml}
      </a>`;
  }).join('\n');

  return `<nav id="pokeca-global-nav" class="pk-gnav-container" aria-label="メインメニュー">
  <div class="pk-gnav-inner">
${primaryLinks}
  </div>
  <div class="pk-gnav-subbar">
    <div class="pk-gnav-subbar-inner">
      <span class="pk-gnav-subbar-label">PICKUP</span>
${featuredLinks}
    </div>
  </div>
</nav>

<style>
.pk-gnav-container {
  width: 100%;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  border-top: 3px solid transparent;
  border-image: linear-gradient(90deg, #818cf8 0%, #38bdf8 50%, #fbbf24 100%) 1;
  border-bottom: 2px solid rgba(56, 189, 248, 0.32);
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.24);
  margin: 0 0 24px 0;
  position: relative;
  z-index: 99;
}
.pk-gnav-inner {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px 8px;
  padding: 0 12px;
}
.pk-gnav-inner::-webkit-scrollbar {
  display: none;
}
.pk-gnav-link {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 5px;
  padding: 12px 10px;
  color: #f8fafc !important;
  text-decoration: none !important;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  border-bottom: 3px solid transparent;
  transition: all 0.2s ease;
  flex-shrink: 0;
}
.pk-gnav-link:hover,
.pk-gnav-link.is-active {
  color: #fbbf24 !important;
  background: rgba(255, 255, 255, 0.08);
  border-bottom: 3px solid #fbbf24;
}
.pk-gnav-link[data-pillar="anime"]:hover,
.pk-gnav-link[data-pillar="anime"].is-active {
  color: #a5b4fc !important;
  background: rgba(129, 140, 248, 0.14);
  border-bottom: 3px solid #818cf8;
}
.pk-gnav-link[data-pillar="game"]:hover,
.pk-gnav-link[data-pillar="game"].is-active {
  color: #7dd3fc !important;
  background: rgba(56, 189, 248, 0.14);
  border-bottom: 3px solid #38bdf8;
}
.pk-gnav-link[data-pillar="pokeca"]:hover,
.pk-gnav-link[data-pillar="pokeca"].is-active {
  color: #fcd34d !important;
  background: rgba(251, 191, 36, 0.14);
  border-bottom: 3px solid #fbbf24;
}
.pk-gnav-icon {
  font-size: 14px;
}
.pk-gnav-subbar {
  background: rgba(2, 6, 23, 0.72);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 8px 10px;
}
.pk-gnav-subbar-inner {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}
.pk-gnav-subbar-label {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #7dd3fc;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.42);
  padding: 2px 9px;
  border-radius: 999px;
}
.pk-gnav-sublink {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #e2e8f0 !important;
  text-decoration: none !important;
  font-size: 11.5px;
  font-weight: 600;
  transition: all 0.2s ease;
}
.pk-gnav-sublink[data-pillar="anime"]:hover {
  background: rgba(129, 140, 248, 0.22);
  border-color: #818cf8;
  color: #ffffff !important;
}
.pk-gnav-sublink[data-pillar="game"]:hover {
  background: rgba(56, 189, 248, 0.22);
  border-color: #38bdf8;
  color: #ffffff !important;
}
.pk-gnav-sublink[data-pillar="pokeca"]:hover {
  background: rgba(251, 191, 36, 0.2);
  border-color: #fbbf24;
  color: #ffffff !important;
}
.pk-gnav-sublink[data-pillar="cross"]:hover {
  background: rgba(129, 140, 248, 0.24);
  border-color: #818cf8;
  color: #ffffff !important;
}
.pk-gnav-pill {
  font-size: 9.5px;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 999px;
  background: #fbbf24;
  color: #0f172a;
}
.pk-gnav-pill-anime {
  background: #818cf8;
  color: #0f172a;
}
.pk-gnav-pill-game {
  background: #38bdf8;
  color: #0f172a;
}
.pk-gnav-pill-cross {
  background: #c4b5fd;
  color: #0f172a;
}
@media (max-width: 768px) {
  .pk-gnav-inner {
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    justify-content: flex-start;
  }
  .pk-gnav-link {
    padding: 10px 10px;
    font-size: 12.5px;
  }
}
</style>

<script>
document.addEventListener("DOMContentLoaded", function () {
  var nav = document.getElementById("pokeca-global-nav");
  if (!nav) return;

  // サイドバーのカテゴリ一覧から最新の cat_XXXXXX.html URL を自動取得してリンクを昇格
  // （新規アニメ・ゲームカテゴリも記事公開後に再貼付なしで自動切替されます）
  var sidebarLinks = document.querySelectorAll('#sidebar a[href*="cat_"], [id^="plugin-categorize"] a[href*="cat_"]');
  var catMap = {};
  sidebarLinks.forEach(function (a) {
    var name = (a.textContent || "").replace(/\\s*\\(\\d+\\)\\s*$/, "").trim();
    if (name && a.href && !catMap[name]) {
      catMap[name] = a.href;
    }
  });

  var currentUrl = window.location.href.split("#")[0];
  var navLinks = nav.querySelectorAll("a[data-cat], a[data-home]");
  navLinks.forEach(function (link) {
    var catName = link.getAttribute("data-cat");
    if (catName && catMap[catName]) {
      link.href = catMap[catName];
    }
    var cleanHref = link.href.split("#")[0];
    if (cleanHref === currentUrl || (link.hasAttribute("data-home") && window.location.pathname === "/")) {
      link.classList.add("is-active");
    }
  });

  // ポケカ記事のみカード実測サムネイルへ自動切替（アニメ・ゲーム記事には適用しない）
  var cardThumbMap = ${safeCardThumbJson};
  function applyCardThumb(photoBox, imgSrc) {
    if (!photoBox || !imgSrc) return;
    var existingImg = photoBox.querySelector(".listImage img, img");
    if (existingImg) {
      existingImg.src = imgSrc;
      existingImg.removeAttribute("width");
      existingImg.removeAttribute("height");
      existingImg.classList.add("pk-card-real-thumb");
      return;
    }
    var wrap = document.createElement("div");
    wrap.className = "pk-card-thumb";
    var img = document.createElement("img");
    img.className = "pk-card-real-thumb";
    img.src = imgSrc;
    img.alt = "";
    img.loading = "lazy";
    wrap.appendChild(img);
    photoBox.insertBefore(wrap, photoBox.firstChild);
  }

  var entryLinks = document.querySelectorAll(".photoEntry a[href], .article-img a[href]");
  var fallbackFetchCount = 0;
  var maxFallbackFetches = 2;
  entryLinks.forEach(function (link) {
    var photoBox = link.querySelector(".photoEntryBox") || link;
    if (!photoBox) return;
    var articleUrl = link.getAttribute("href") || "";
    var postMatch = articleUrl.match(/\\/archives\\/(\\d+)\\.html/);
    var postId = postMatch ? postMatch[1] : null;
    if (postId && cardThumbMap[postId]) {
      applyCardThumb(photoBox, cardThumbMap[postId]);
      return;
    }
    var curImg = photoBox.querySelector(".listImage img, img");
    var curSrc = curImg ? (curImg.getAttribute("src") || "").trim() : "";
    // Do not issue background fetch() requests when a thumbnail already exists
    if (!articleUrl || curSrc !== "" || fallbackFetchCount >= maxFallbackFetches) return;
    fallbackFetchCount += 1;
    fetch(articleUrl)
      .then(function (res) { return res.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var targetImg =
          doc.querySelector("img.pk-lead-card-thumb") ||
          doc.querySelector("img.pk-card-hero") ||
          doc.querySelector('img[src*="item-shopping.c.yimg.jp"]');
        if (!targetImg) return;
        var imgSrc = targetImg.getAttribute("src");
        if (imgSrc) {
          applyCardThumb(photoBox, imgSrc);
        }
      })
      .catch(function () {});
  });
});
</script>`;
}

export function buildMobileHeaderMenuHtml(
  categoryMap: Record<string, string>,
  blogUrl: string = 'https://pokmon.doorblog.jp/',
): string {
  const cleanBase = `${blogUrl.replace(/\/+$/, '')}/`;
  const row1Items: NavMenuItem[] = [
    ...PRIMARY_MENU_ITEMS.filter((i) => i.pillar === 'home' || i.pillar === 'anime'),
    ...FEATURED_MENU_ITEMS.filter((i) => i.pillar === 'anime'),
  ];
  const row2Items: NavMenuItem[] = [
    ...PRIMARY_MENU_ITEMS.filter((i) => i.pillar === 'game'),
    ...FEATURED_MENU_ITEMS.filter((i) => i.pillar === 'game' || i.pillar === 'pokeca' || i.pillar === 'cross'),
  ];

  const renderPill = (item: NavMenuItem) => {
    const href = resolveMenuItemHref(item, categoryMap, cleanBase);
    const borderColor =
      item.pillar === 'anime'
        ? '#818cf8'
        : item.pillar === 'game'
          ? '#38bdf8'
          : '#fbbf24';
    const bgColor =
      item.pillar === 'anime'
        ? 'rgba(129,140,248,0.16)'
        : item.pillar === 'game'
          ? 'rgba(56,189,248,0.16)'
          : 'rgba(251,191,36,0.14)';
    return `<a href="${escapeHtml(href)}" style="display:inline-block;padding:9px 13px;margin-right:6px;background:${bgColor};border:1px solid ${borderColor};border-radius:999px;color:#f8fafc;text-decoration:none;font-size:12.5px;font-weight:700;line-height:1.25;white-space:nowrap;">${item.icon} ${escapeHtml(item.label)}</a>`;
  };

  const row1Html = row1Items.map(renderPill).join('');
  const row2Html = row2Items.map(renderPill).join('');

  return `<nav aria-label="スマホメニュー" style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);border-top:2px solid #818cf8;border-bottom:2px solid #38bdf8;padding:8px 8px 9px 8px;margin:0 0 12px 0;">
  <div style="display:flex;justify-content:space-between;align-items:center;padding:0 2px 6px 2px;font-size:10px;color:#94a3b8;font-weight:700;letter-spacing:0.04em;"><span>カテゴリメニュー</span><span style="color:#7dd3fc;">← 横スクロール可 →</span></div>
  <div style="position:relative;margin-bottom:7px;">
    <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;white-space:nowrap;padding:0 26px 2px 0;">${row1Html}</div>
    <div aria-hidden="true" style="position:absolute;top:0;right:0;bottom:2px;width:26px;background:linear-gradient(90deg,rgba(30,41,59,0) 0%,#1e293b 100%);pointer-events:none;"></div>
  </div>
  <div style="position:relative;">
    <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;white-space:nowrap;padding:0 26px 2px 0;">${row2Html}</div>
    <div aria-hidden="true" style="position:absolute;top:0;right:0;bottom:2px;width:26px;background:linear-gradient(90deg,rgba(30,41,59,0) 0%,#1e293b 100%);pointer-events:none;"></div>
  </div>
</nav>`;
}

export function buildBlogCustomCss(): string {
  return `/* ========================================================
   【アニメとゲーム anime game】ホームページ風カスタムCSS
   ライブドアブログ管理画面:
   「デザイン/PC」>「カスタマイズ」>「スタイルシート(CSS)」
   の最下部に追記してください。
   ======================================================== */

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif !important;
  color: #1e293b !important;
  background-color: #f1f5f9 !important;
}

/* ヘッダー（アニメ×ゲーム×ポケカ統合メディア風） */
#blog-header {
  background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 48%, #0c4a6e 100%) !important;
  padding: 34px 20px !important;
  text-align: center !important;
  margin-bottom: 0 !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
}

#blog-title a {
  font-size: 28px !important;
  font-weight: 900 !important;
  letter-spacing: 0.05em !important;
  color: #f8fafc !important;
  text-decoration: none !important;
  display: inline-block;
  text-shadow: 0 2px 12px rgba(15, 23, 42, 0.55);
}

#blog-title a:hover {
  color: #7dd3fc !important;
}

#blog-description {
  color: #e2e8f0 !important;
  font-size: 13.5px !important;
  margin-top: 8px !important;
  font-weight: 500;
}

/* 記事カードレイアウト */
.article {
  background: #ffffff !important;
  border-radius: 12px !important;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05) !important;
  border: 1px solid #e2e8f0 !important;
  margin-bottom: 26px !important;
  padding: 24px !important;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease !important;
}

.article:hover {
  transform: translateY(-2px) !important;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08) !important;
  border-color: #818cf8 !important;
}

/* サムネイル・アイキャッチ画像（写真グリッド対応） */
.photoEntryBox {
  overflow: hidden !important;
  border-radius: 10px !important;
}

.photoEntryBox img:not(.pk-card-real-thumb),
.pk-card-thumb img:not(.pk-card-real-thumb) {
  width: 100% !important;
  height: auto !important;
  aspect-ratio: 16 / 9;
  object-fit: cover !important;
  display: block !important;
  border-radius: 8px 8px 0 0 !important;
  transition: transform 0.3s ease !important;
}

.photoEntry a:hover .photoEntryBox img,
.photoEntry a:hover .pk-card-thumb img {
  transform: scale(1.04);
}

.photoEntryBox .listImage {
  width: 100% !important;
  max-width: 240px !important;
  aspect-ratio: 1 / 1;
  height: auto !important;
  overflow: hidden !important;
}

.photoEntryBox .listImage img.pk-card-real-thumb,
.pk-card-thumb img.pk-card-real-thumb {
  width: 100% !important;
  max-width: 240px !important;
  aspect-ratio: 1 / 1;
  height: auto !important;
  object-fit: contain !important;
  background: radial-gradient(circle at center, #1e293b 0%, #0f172a 100%) !important;
  padding: 8px !important;
  box-sizing: border-box !important;
  display: block !important;
  border-radius: 8px 8px 0 0 !important;
  transition: transform 0.25s ease !important;
}

.pk-card-thumb {
  width: 100%;
  overflow: hidden;
  background: #0f172a;
  margin-bottom: 10px;
  border-radius: 8px 8px 0 0;
}

.pk-eyecatch img {
  transition: transform 0.3s ease;
}

/* 記事内 大型カード画像・目次 */
.pk-card-hero,
.pk-card-gallery-img,
.pk-card-row-img {
  transition: transform 0.25s ease, box-shadow 0.25s ease !important;
}

.pk-card-hero:hover,
.pk-card-gallery-img:hover,
.pk-card-row-img:hover {
  transform: scale(1.03);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.16) !important;
}

.pk-toc a:hover {
  text-decoration: underline !important;
  color: #4338ca !important;
}

@media (max-width: 640px) {
  .photoEntryBox .listImage,
  .photoEntryBox .listImage img.pk-card-real-thumb,
  .pk-card-thumb img.pk-card-real-thumb {
    max-width: 100% !important;
  }
  .pk-card-hero,
  .pk-card-row-img {
    max-width: 100% !important;
    height: auto !important;
    max-height: 300px;
  }
}

.article-title a {
  font-size: 20px !important;
  font-weight: 800 !important;
  color: #0f172a !important;
  text-decoration: none !important;
  line-height: 1.5 !important;
}

.article-title a:hover {
  color: #4338ca !important;
}

.article-date {
  color: #64748b !important;
  font-size: 12.5px !important;
  margin-bottom: 12px !important;
}

.article-continue a {
  display: inline-block !important;
  background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%) !important;
  color: #7dd3fc !important;
  border: 1px solid #38bdf8 !important;
  padding: 8px 20px !important;
  border-radius: 999px !important;
  font-size: 13px !important;
  font-weight: 700 !important;
  text-decoration: none !important;
  margin-top: 14px !important;
}

.article-continue a:hover {
  background: #38bdf8 !important;
  color: #0f172a !important;
}

/* サイドバーの整理 */
.sidewrapper {
  background: #ffffff !important;
  border-radius: 10px !important;
  border: 1px solid #e2e8f0 !important;
  padding: 16px !important;
  margin-bottom: 18px !important;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.03) !important;
}

.sidetitle {
  font-size: 14px !important;
  font-weight: 800 !important;
  color: #0f172a !important;
  border-left: 4px solid #818cf8 !important;
  padding-left: 10px !important;
  margin-bottom: 12px !important;
}

@media (max-width: 768px) {
  #blog-header {
    padding: 22px 14px !important;
  }
  #blog-title a {
    font-size: 21px !important;
  }
  .article {
    padding: 16px !important;
    border-radius: 10px !important;
  }
  .article-title a {
    font-size: 17px !important;
  }
}
`;
}

export function buildAffiliateSidebarWidgetHtml(
  config: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  policyUrl = 'https://pokmon.doorblog.jp/',
): string {
  const vodOffers = getActiveVodAffiliateOffers(config);
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const gameGearOffers = getGamingGearOffers(config);
  const buybackOffers = getBuybackAffiliateOffers(config);
  const cardSearchYahoo = wrapYahooAffiliateUrl(
    'https://shopping.yahoo.co.jp/search?p=' + encodeURIComponent('ポケモンカード シングル'),
    config,
  );
  const cardSearchAmazon = buildAffiliateAmazonUrl('ポケモンカード シングル 高額', config);
  const animeGoodsYahoo = wrapYahooAffiliateUrl(
    'https://shopping.yahoo.co.jp/search?p=' + encodeURIComponent('人気アニメ 原作コミック Blu-ray'),
    config,
  );
  const animeGoodsAmazon = buildAffiliateAmazonUrl('人気アニメ 原作コミック Blu-ray', config);

  const vodSectionHtml =
    vodOffers.length > 0
      ? `<div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #6366f1;padding-left:8px;margin-bottom:8px;">📺 アニメ配信VOD（見逃し視聴）</div>
  ${vodOffers
    .map(
      (vod) =>
        `<a href="${escapeHtml(vod.url)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;padding:7px 9px;margin-bottom:6px;background:#ffffff;border:1px solid #c7d2fe;border-radius:6px;text-decoration:none;color:#0f172a;"><div style="font-size:12px;font-weight:800;color:#4338ca;">▶ ${escapeHtml(vod.name)}</div><div style="font-size:10.5px;color:#475569;margin-top:2px;">${escapeHtml(vod.badge)}</div></a>`,
    )
    .join('\n  ')}`
      : '';

  const animeGoodsSectionHtml =
    showAmazon || showYahoo
      ? `<div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #6366f1;padding-left:8px;margin:${vodSectionHtml ? '12px' : '0'} 0 8px 0;">📚 アニメ原作コミック・Blu-ray・グッズ</div>
  <div style="padding:7px 9px;margin-bottom:6px;background:#ffffff;border:1px solid #c7d2fe;border-radius:6px;"><div style="font-size:11.5px;font-weight:700;color:#0f172a;margin-bottom:4px;">話題アニメの原作・円盤を探す</div><div style="display:flex;gap:5px;">${
    showAmazon
      ? `<a href="${escapeHtml(animeGoodsAmazon)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:4px 0;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Amazon</a>`
      : ''
  }${
    showYahoo
      ? `<a href="${escapeHtml(animeGoodsYahoo)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:4px 0;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Yahoo!</a>`
      : ''
  }</div></div>`
      : '';

  const gameGearSectionHtml =
    showAmazon || showYahoo
      ? `<div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #0284c7;padding-left:8px;margin:${vodSectionHtml || animeGoodsSectionHtml ? '12px' : '0'} 0 8px 0;">🎮 ゲーム・配信向け周辺機器</div>
  ${gameGearOffers
    .slice(0, 2)
    .map((gear) => {
      const btns = [
        showAmazon
          ? `<a href="${escapeHtml(gear.amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:3px 0;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Amazon</a>`
          : '',
        showYahoo
          ? `<a href="${escapeHtml(gear.yahooUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:3px 0;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Yahoo!</a>`
          : '',
      ].join('');
      return `<div style="padding:7px 9px;margin-bottom:6px;background:#ffffff;border:1px solid #bae6fd;border-radius:6px;"><div style="font-size:11.5px;font-weight:700;color:#0f172a;margin-bottom:4px;">${escapeHtml(gear.name)}</div><div style="display:flex;gap:5px;">${btns}</div></div>`;
    })
    .join('\n  ')}`
      : '';

  const buybackItemsHtml = buybackOffers
    .map((offer) => {
      const beaconHtml = offer.beaconUrl
        ? `<img src="${escapeHtml(offer.beaconUrl)}" width="1" height="1" alt="" style="width:1px;height:1px;border:0;display:inline;" />`
        : '';
      return `<a href="${escapeHtml(offer.url)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;padding:8px 10px;margin-bottom:7px;background:#ffffff;border:1px solid #fcd34d;border-radius:6px;text-decoration:none;color:#0f172a;"><div style="font-size:12.5px;font-weight:800;color:#b45309;">▶ ${escapeHtml(offer.name)}</div><div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(offer.badge)}｜${escapeHtml(offer.targetUser)}</div></a>${beaconHtml}`;
    })
    .join('\n  ');

  const cardEcRowHtml =
    showAmazon || showYahoo
      ? `<div style="display:flex;gap:6px;margin-top:8px;">
    ${showYahoo ? `<a href="${escapeHtml(cardSearchYahoo)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:6px 4px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:5px;font-size:11px;font-weight:700;text-decoration:none;">Yahoo!で探す</a>` : ''}
    ${showAmazon ? `<a href="${escapeHtml(cardSearchAmazon)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:6px 4px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:5px;font-size:11px;font-weight:700;text-decoration:none;">Amazonで探す</a>` : ''}
  </div>`
      : '';

  return `<div class="pk-affiliate-widget" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:12px;font-family:sans-serif;">
  <div style="font-size:10px;color:#64748b;margin-bottom:6px;">※PR（アフィリエイト広告を含みます）</div>
  ${vodSectionHtml}
  ${animeGoodsSectionHtml}
  ${gameGearSectionHtml}
  <div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #f59e0b;padding-left:8px;margin:12px 0 8px 0;">🃏 ポケモン・トレカ関連</div>
  ${buybackItemsHtml}
  ${cardEcRowHtml}
  <div style="margin-top:12px;padding-top:8px;border-top:1px solid #e2e8f0;font-size:10.5px;line-height:1.5;color:#64748b;">
    当ブログは非公式ファンメディアです。出典表記・プライバシーポリシー・削除要請窓口は各記事末尾および<a href="${escapeHtml(policyUrl)}" style="color:#4338ca;font-weight:700;text-decoration:underline;">ブログ案内・トップページ</a>をご参照ください。
  </div>
</div>`;
}
