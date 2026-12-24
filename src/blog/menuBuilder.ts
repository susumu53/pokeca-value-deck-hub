import {
  AffiliateConfig,
  buildAffiliateAmazonUrl,
  EMPTY_AFFILIATE_CONFIG,
  getBuybackAffiliateOffers,
  getGamingGearOffers,
  getProtectionGearOffers,
  getVodAffiliateOffers,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';
import { escapeHtml } from '@/blog/compliance';

export interface NavMenuItem {
  id: string;
  label: string;
  icon: string;
  categoryName?: string;
  url?: string;
  badge?: string;
  external?: boolean;
}

export const PRIMARY_MENU_ITEMS: readonly NavMenuItem[] = [
  { id: 'home', label: 'ホーム', icon: '🏠' },
  { id: 'anime-ranking', label: 'アニメランキング', icon: '👑', categoryName: '今期アニメランキング' },
  { id: 'anime-news', label: 'アニメニュース', icon: '📺', categoryName: 'アニメ最新ニュース' },
  { id: 'anime-vod', label: '配信・放送', icon: '🎬', categoryName: 'アニメ配信・放送ガイド' },
  { id: 'game-popular', label: '配信人気ゲーム', icon: '🎮', categoryName: '配信人気ゲーム' },
  { id: 'game-gems', label: '隠れた名作・セール', icon: '✨', categoryName: '隠れた名作・面白いゲーム' },
  { id: 'pokeca-hub', label: 'ポケカ(ゲーム統合)', icon: '🃏', categoryName: '高額ランキング' },
] as const;

export const FEATURED_MENU_ITEMS: readonly NavMenuItem[] = [
  {
    id: 'weekly-wrapup',
    label: '週次まとめ',
    icon: '📊',
    categoryName: '週次トレンドまとめ',
    badge: 'CROSS',
  },
  {
    id: 'game-want',
    label: '新作・体験版',
    icon: '🆕',
    categoryName: 'やってみたい新作・体験版',
    badge: '注目',
  },
  {
    id: 'pokeca-ranking',
    label: 'ポケカ高額TOP',
    icon: '💎',
    categoryName: '高額ランキング',
    badge: 'TCG',
  },
  {
    id: 'pokeca-deck',
    label: 'ポケカデッキ構築',
    icon: '⚔️',
    categoryName: 'デッキ構築コスト',
    badge: 'TCG',
  },
  {
    id: 'pokeca-catalyst',
    label: 'ポケカ注目予兆',
    icon: '📈',
    categoryName: '注目銘柄・高騰予兆',
    badge: 'TCG',
  },
] as const;

export function extractLivedoorCategoryMap(html: string): Record<string, string> {
  const sanitizedHtml = html
    .replace(/<nav\b[^>]*id=["']pokeca-global-nav["'][^>]*>[\s\S]*?<\/nav>/gi, '')
    .replace(/<nav\b[^>]*aria-label=["']スマホメニュー["'][^>]*>[\s\S]*?<\/nav>/gi, '');

  const map: Record<string, string> = {};
  const regex =
    /<a\b[^>]*href=["'](https?:\/\/[^"']*\/archives\/cat_\d+\.html)["'][^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of sanitizedHtml.matchAll(regex)) {
    const url = match[1].trim();
    const rawText = match[2].replace(/<[^>]+>/g, '').trim();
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
    const dataCat = item.categoryName ? ` data-cat="${escapeHtml(item.categoryName)}"` : ' data-home="1"';
    return `    <a href="${escapeHtml(href)}" class="pk-gnav-link"${dataCat}>
      <span class="pk-gnav-icon">${item.icon}</span>
      <span class="pk-gnav-text">${escapeHtml(item.label)}</span>
    </a>`;
  }).join('\n');

  const featuredLinks = FEATURED_MENU_ITEMS.map((item) => {
    const href = resolveMenuItemHref(item, categoryMap, cleanBase);
    const dataCat = item.categoryName ? ` data-cat="${escapeHtml(item.categoryName)}"` : '';
    const extAttrs = item.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    const badgeHtml = item.badge
      ? `\n        <span class="pk-gnav-pill">${escapeHtml(item.badge)}</span>`
      : '';
    return `      <a href="${escapeHtml(href)}" class="pk-gnav-sublink"${dataCat}${extAttrs}>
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
      <span class="pk-gnav-subbar-label">FEATURED</span>
${featuredLinks}
    </div>
  </div>
</nav>

<style>
.pk-gnav-container {
  width: 100%;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  border-top: 2px solid #f59e0b;
  border-bottom: 2px solid rgba(245, 158, 11, 0.35);
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.22);
  margin: 0 0 24px 0;
  position: relative;
  z-index: 99;
}
.pk-gnav-inner {
  max-width: 1040px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 0 8px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.pk-gnav-inner::-webkit-scrollbar {
  display: none;
}
.pk-gnav-link {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;
  padding: 12px 12px;
  color: #f8fafc !important;
  text-decoration: none !important;
  font-size: 13.5px;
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
  border-bottom: 3px solid #f59e0b;
}
.pk-gnav-icon {
  font-size: 15px;
}
.pk-gnav-subbar {
  background: rgba(2, 6, 23, 0.65);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 8px 10px;
}
.pk-gnav-subbar-inner {
  max-width: 1040px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}
.pk-gnav-subbar-label {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #fbbf24;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.45);
  padding: 2px 8px;
  border-radius: 999px;
}
.pk-gnav-sublink {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #e2e8f0 !important;
  text-decoration: none !important;
  font-size: 12px;
  font-weight: 600;
  transition: all 0.2s ease;
}
.pk-gnav-sublink:hover {
  background: rgba(245, 158, 11, 0.2);
  border-color: #f59e0b;
  color: #ffffff !important;
}
.pk-gnav-pill {
  font-size: 10px;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 999px;
  background: #f59e0b;
  color: #0f172a;
}
.photoEntryBox .listImage {
  width: 240px !important;
  height: 240px !important;
  overflow: hidden !important;
}
.photoEntryBox .listImage img.pk-card-real-thumb,
.pk-card-thumb img.pk-card-real-thumb {
  width: 240px !important;
  height: 240px !important;
  object-fit: contain !important;
  background: radial-gradient(circle at center, #1e293b 0%, #0f172a 100%) !important;
  padding: 8px !important;
  box-sizing: border-box !important;
  display: block !important;
  border-radius: 8px 8px 0 0 !important;
  transition: transform 0.25s ease !important;
}
.photoEntry a:hover .photoEntryBox .listImage img.pk-card-real-thumb,
.photoEntry a:hover .pk-card-thumb img.pk-card-real-thumb {
  transform: scale(1.04) !important;
}
@media (max-width: 768px) {
  .pk-gnav-inner {
    justify-content: flex-start;
  }
  .pk-gnav-link {
    padding: 10px 11px;
    font-size: 13px;
  }
}
</style>

<script>
document.addEventListener("DOMContentLoaded", function () {
  var nav = document.getElementById("pokeca-global-nav");
  if (!nav) return;

  // サイドバーのカテゴリ一覧から最新の cat_XXXXXX.html URL を自動取得してリンクを昇格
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

  // トップ・カテゴリ一覧 (.photoEntryBox) のサムネイルを各記事のポケモンカード実測画像へ自動切替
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

  var entryLinks = document.querySelectorAll(".photoEntry a[href]");
  entryLinks.forEach(function (link) {
    var photoBox = link.querySelector(".photoEntryBox");
    if (!photoBox) return;
    var articleUrl = link.getAttribute("href") || "";
    var postMatch = articleUrl.match(/\\/archives\\/(\\d+)\\.html/);
    var postId = postMatch ? postMatch[1] : null;
    if (postId && cardThumbMap[postId]) {
      applyCardThumb(photoBox, cardThumbMap[postId]);
      return;
    }
    var curImg = photoBox.querySelector(".listImage img, img");
    var curSrc = curImg ? curImg.getAttribute("src") || "" : "";
    if (!articleUrl || curSrc.indexOf("item-shopping.c.yimg.jp") !== -1) return;
    fetch(articleUrl)
      .then(function (res) { return res.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var targetImg =
          doc.querySelector("img.pk-lead-card-thumb") ||
          doc.querySelector("img.pk-card-hero") ||
          doc.querySelector('img[src*="item-shopping.c.yimg.jp"]') ||
          doc.querySelector(".pk-eyecatch img") ||
          doc.querySelector(".article-body img");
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
  const allItems = [...PRIMARY_MENU_ITEMS, ...FEATURED_MENU_ITEMS.slice(0, 2)];

  const linksHtml = allItems
    .map((item) => {
      const href = resolveMenuItemHref(item, categoryMap, cleanBase);
      return `<a href="${escapeHtml(href)}" style="display:inline-block;padding:7px 11px;margin-right:6px;background:rgba(255,255,255,0.1);border:1px solid rgba(245,158,11,0.45);border-radius:999px;color:#f8fafc;text-decoration:none;font-size:12px;font-weight:700;white-space:nowrap;">${item.icon} ${escapeHtml(item.label)}</a>`;
    })
    .join('');

  return `<nav aria-label="スマホメニュー" style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);border-top:2px solid #f59e0b;border-bottom:2px solid #f59e0b;padding:10px 8px;margin:0 0 12px 0;overflow-x:auto;-webkit-overflow-scrolling:touch;white-space:nowrap;">${linksHtml}</nav>`;
}

export function buildBlogCustomCss(): string {
  return `/* ========================================================
   【ポケカ資産リサーチ】ホームページ風カスタムCSS
   ライブドアブログ管理画面:
   「デザイン/PC」>「カスタマイズ」>「スタイルシート(CSS)」
   の最下部に追記してください。
   ======================================================== */

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif !important;
  color: #1e293b !important;
  background-color: #f1f5f9 !important;
}

/* ヘッダーの金融リサーチメディア風モダン化 */
#blog-header {
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #334155 100%) !important;
  padding: 32px 20px !important;
  text-align: center !important;
  margin-bottom: 0 !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
}

#blog-title a {
  font-size: 28px !important;
  font-weight: 900 !important;
  letter-spacing: 0.06em !important;
  color: #f8fafc !important;
  text-decoration: none !important;
  display: inline-block;
  text-shadow: 0 2px 10px rgba(15, 23, 42, 0.5);
}

#blog-title a:hover {
  color: #fbbf24 !important;
}

#blog-description {
  color: #cbd5e1 !important;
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
  transition: transform 0.2s ease, box-shadow 0.2s ease !important;
}

.article:hover {
  transform: translateY(-2px) !important;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08) !important;
  border-color: #f59e0b !important;
}

/* サムネイル・アイキャッチ画像（写真グリッド対応） */
.photoEntryBox {
  overflow: hidden !important;
  border-radius: 10px !important;
}

.photoEntryBox img,
.pk-card-thumb img {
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
  width: 240px !important;
  height: 240px !important;
  overflow: hidden !important;
}

.photoEntryBox .listImage img.pk-card-real-thumb,
.pk-card-thumb img.pk-card-real-thumb {
  width: 240px !important;
  height: 240px !important;
  object-fit: contain !important;
  background: radial-gradient(circle at center, #1e293b 0%, #0f172a 100%) !important;
  padding: 8px !important;
  box-sizing: border-box !important;
  display: block !important;
  border-radius: 8px 8px 0 0 !important;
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
  color: #b45309 !important;
}

@media (max-width: 640px) {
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
  color: #b45309 !important;
}

.article-date {
  color: #64748b !important;
  font-size: 12.5px !important;
  margin-bottom: 12px !important;
}

.article-continue a {
  display: inline-block !important;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important;
  color: #fbbf24 !important;
  border: 1px solid #f59e0b !important;
  padding: 8px 20px !important;
  border-radius: 999px !important;
  font-size: 13px !important;
  font-weight: 700 !important;
  text-decoration: none !important;
  margin-top: 14px !important;
}

.article-continue a:hover {
  background: #f59e0b !important;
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
  border-left: 4px solid #f59e0b !important;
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
): string {
  const vodOffers = getVodAffiliateOffers(config);
  const gameGearOffers = getGamingGearOffers(config);
  const buybackOffers = getBuybackAffiliateOffers(config);
  const gearOffers = getProtectionGearOffers(config, 'collectible');
  const cardSearchYahoo = wrapYahooAffiliateUrl(
    'https://shopping.yahoo.co.jp/search?p=' + encodeURIComponent('ポケモンカード シングル'),
    config,
  );
  const cardSearchAmazon = buildAffiliateAmazonUrl('ポケモンカード シングル 高額', config);

  const vodItemsHtml = vodOffers
    .map(
      (vod) =>
        `<a href="${escapeHtml(vod.url)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;padding:7px 9px;margin-bottom:6px;background:#ffffff;border:1px solid #c7d2fe;border-radius:6px;text-decoration:none;color:#0f172a;"><div style="font-size:12px;font-weight:800;color:#4338ca;">▶ ${escapeHtml(vod.name)}</div><div style="font-size:10.5px;color:#475569;margin-top:2px;">${escapeHtml(vod.badge)}</div></a>`,
    )
    .join('\n  ');

  const gameGearHtml = gameGearOffers
    .slice(0, 2)
    .map(
      (gear) =>
        `<div style="padding:7px 9px;margin-bottom:6px;background:#ffffff;border:1px solid #bae6fd;border-radius:6px;"><div style="font-size:11.5px;font-weight:700;color:#0f172a;margin-bottom:4px;">${escapeHtml(gear.name)}</div><div style="display:flex;gap:5px;"><a href="${escapeHtml(gear.amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:3px 0;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Amazon</a><a href="${escapeHtml(gear.yahooUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:3px 0;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Yahoo!</a></div></div>`,
    )
    .join('\n  ');

  const buybackItemsHtml = buybackOffers
    .map((offer) => {
      const beaconHtml = offer.beaconUrl
        ? `<img src="${escapeHtml(offer.beaconUrl)}" width="1" height="1" alt="" style="width:1px;height:1px;border:0;display:inline;" />`
        : '';
      return `<a href="${escapeHtml(offer.url)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;padding:8px 10px;margin-bottom:7px;background:#ffffff;border:1px solid #fcd34d;border-radius:6px;text-decoration:none;color:#0f172a;"><div style="font-size:12.5px;font-weight:800;color:#b45309;">▶ ${escapeHtml(offer.name)}</div><div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(offer.badge)}｜${escapeHtml(offer.targetUser)}</div></a>${beaconHtml}`;
    })
    .join('\n  ');

  const gearItemsHtml = gearOffers
    .map(
      (gear) =>
        `<div style="padding:7px 9px;margin-bottom:6px;background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;"><div style="font-size:11.5px;font-weight:700;color:#0f172a;margin-bottom:4px;">${escapeHtml(gear.name)}</div><div style="display:flex;gap:5px;"><a href="${escapeHtml(gear.amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:3px 0;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Amazon</a><a href="${escapeHtml(gear.yahooUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:3px 0;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Yahoo!</a></div></div>`,
    )
    .join('\n  ');

  return `<div class="pk-affiliate-widget" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:12px;font-family:sans-serif;">
  <div style="font-size:10px;color:#64748b;margin-bottom:6px;">※PR（アフィリエイト広告を含みます）</div>
  <div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #6366f1;padding-left:8px;margin-bottom:8px;">📺 アニメ配信VOD（見逃し視聴）</div>
  ${vodItemsHtml}
  <div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #0284c7;padding-left:8px;margin:12px 0 8px 0;">🎮 ゲーム・配信向け周辺機器</div>
  ${gameGearHtml}
  <div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #f59e0b;padding-left:8px;margin:12px 0 8px 0;">💰 ポケカ宅配買取（ゲーム統合）</div>
  ${buybackItemsHtml}
  <div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #2563eb;padding-left:8px;margin:12px 0 8px 0;">🛒 ECモールで最安カードを探す</div>
  <div style="display:flex;gap:6px;margin-bottom:12px;">
    <a href="${escapeHtml(cardSearchYahoo)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:7px 4px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:5px;font-size:11.5px;font-weight:700;text-decoration:none;">Yahoo!</a>
    <a href="${escapeHtml(cardSearchAmazon)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:7px 4px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:5px;font-size:11.5px;font-weight:700;text-decoration:none;">Amazon</a>
  </div>
  <div style="font-size:13px;font-weight:800;color:#0f172a;border-left:4px solid #059669;padding-left:8px;margin:0 0 8px 0;">🛡️ カード傷・反り防止グッズ</div>
  ${gearItemsHtml}
</div>`;
}
