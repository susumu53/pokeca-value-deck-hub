import {
  AffiliateConfig,
  buildAffiliateAmazonUrl,
  hasAmazonAffiliate,
  hasYahooAffiliate,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';
import {
  OfficialVideoEmbedItem,
  renderCollapsibleYoutubeEmbed,
} from '@/blog/animeGameTemplates';
import { escapeHtml } from '@/blog/compliance';
import {
  BeautyCharacterProfile,
  BeautyRankingTheme,
} from '@/data/beautyAnimeCharacters';

function buildPrimeVideoSearchUrl(workTitle: string, config: AffiliateConfig): string {
  const base = `https://www.amazon.co.jp/s?k=${encodeURIComponent(workTitle)}&i=instant-video`;
  const tag = config.amazonAssociateTag?.trim();
  return tag ? `${base}&tag=${encodeURIComponent(tag)}` : base;
}

function renderBeautyWorkLinksStrip(
  workTitle: string,
  searchKeyword: string,
  charName: string,
  config: AffiliateConfig,
): string {
  const primeUrl = buildPrimeVideoSearchUrl(searchKeyword, config);
  const goodsKw = `${searchKeyword} ${charName.replace(/（[^）]*）/g, '').trim()} フィギュア グッズ`;
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const secondary = [
    showAmazon
      ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(goodsKw, config))}" target="_blank" rel="sponsored nofollow noopener" style="color:#9d174d;font-weight:700;text-decoration:none;">Amazon</a>`
      : '',
    showYahoo
      ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(goodsKw)}`, config))}" target="_blank" rel="sponsored nofollow noopener" style="color:#be123c;font-weight:700;text-decoration:none;">Yahoo!</a>`
      : '',
  ]
    .filter(Boolean)
    .join(' / ');

  return `<div style="margin-top:10px;padding-top:9px;border-top:1px solid #fce7f3;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;">
    <a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener" style="display:inline-block;padding:5px 11px;background:#0284c7;color:#fff;border-radius:6px;font-weight:800;text-decoration:none;">▶ Prime Videoで『${escapeHtml(workTitle)}』を見る →</a>
    ${secondary ? `<span style="font-size:10.5px;color:#64748b;margin-left:auto;">[PR] 原作・グッズ: ${secondary}</span>` : ''}
  </div>`;
}

export function renderBeautyCharacterDeepDive(
  char: BeautyCharacterProfile,
  config: AffiliateConfig,
  options?: {
    coverImageUrl?: string | null;
    coverYahooUrl?: string | null;
    pv?: OfficialVideoEmbedItem | null;
    relatedCharacters?: BeautyCharacterProfile[];
  },
): string {
  const coverHref = options?.coverYahooUrl
    ? wrapYahooAffiliateUrl(options.coverYahooUrl, config)
    : buildPrimeVideoSearchUrl(char.workSearchKeyword, config);
  const coverHtml = options?.coverImageUrl
    ? `<a href="${escapeHtml(coverHref)}" target="_blank" rel="sponsored nofollow noopener" style="display:block;flex-shrink:0;width:128px;background:#fdf2f8;border:1px solid #fbcfe8;border-radius:10px;padding:6px;"><img src="${escapeHtml(options.coverImageUrl)}" alt="${escapeHtml(char.workTitle)}" width="116" height="160" loading="lazy" style="width:116px;height:160px;object-fit:contain;display:block;margin:0 auto;" /></a>`
    : '';

  const tagsHtml = char.charmTags
    .slice(0, 4)
    .map(
      (tag) =>
        `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;font-size:10.5px;font-weight:700;">#${escapeHtml(tag)}</span>`,
    )
    .join('');

  const pvHtml = options?.pv ? renderCollapsibleYoutubeEmbed(options.pv) : '';

  const relatedHtml =
    options?.relatedCharacters && options.relatedCharacters.length > 0
      ? `<div style="margin:14px 0 0;padding:11px 13px;background:#fdf2f8;border:1px solid #fbcfe8;border-radius:8px;"><div style="font-size:12.5px;font-weight:800;color:#831843;margin-bottom:6px;">💐 あわせてチェックしたい美人キャラ</div><div style="display:flex;gap:8px;flex-wrap:wrap;">${options.relatedCharacters
          .slice(0, 3)
          .map(
            (rc) =>
              `<span style="display:inline-block;padding:4px 9px;background:#fff;border:1px solid #f9a8d4;border-radius:6px;font-size:11.5px;font-weight:700;color:#831843;">${escapeHtml(rc.name)}（${escapeHtml(rc.workTitle)}）</span>`,
          )
          .join('')}</div></div>`
      : '';

  return `<article data-beauty-character="1" style="margin:8px 0 18px;">
    <div style="padding:16px;background:#fff;border:1px solid #fbcfe8;border-top:4px solid #ec4899;border-radius:12px;margin-bottom:16px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
        <span style="display:inline-block;padding:2px 9px;border-radius:999px;background:#be185d;color:#fff;font-size:11px;font-weight:800;">✨ ${escapeHtml(char.beautyType)}</span>
        ${tagsHtml}
        <span style="font-size:11.5px;color:#64748b;font-weight:700;margin-left:auto;">出典：『${escapeHtml(char.workTitle)}』</span>
      </div>
      <h2 style="margin:0 0 8px;font-size:19px;font-weight:900;color:#0f172a;">${escapeHtml(char.name)} <span style="font-size:12px;font-weight:600;color:#64748b;">（${escapeHtml(char.reading)}）</span></h2>
      <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">
        ${coverHtml}
        <div style="flex:1;min-width:210px;font-size:13.5px;line-height:1.75;color:#1e293b;">
          <p style="margin:0 0 8px;">${escapeHtml(char.overviewSummary)}</p>
          <div style="padding:8px 11px;background:#fdf2f8;border-left:3px solid #ec4899;border-radius:6px;font-size:12px;color:#831843;"><strong>🎯 こんな人に刺さる：</strong>${escapeHtml(char.recommendedFor)}</div>
        </div>
      </div>
      ${pvHtml}
      ${renderBeautyWorkLinksStrip(char.workTitle, char.workSearchKeyword, char.name, config)}
    </div>

    <section data-beauty-charm-points="1" style="margin:0 0 18px;">
      <h2 style="margin:0 0 10px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #ec4899;border-radius:6px;font-size:15.5px;font-weight:800;">💎 『${escapeHtml(char.name)}』の3大魅力ポイント</h2>
      <div style="padding:12px 14px;margin:0 0 9px;background:#fff;border:1px solid #fbcfe8;border-left:4px solid #db2777;border-radius:8px;">
        <div style="font-size:13.5px;font-weight:900;color:#831843;margin-bottom:3px;">1. ビジュアル・造形美</div>
        <div style="font-size:12.5px;line-height:1.7;color:#334155;">${escapeHtml(char.visualHighlights)}</div>
      </div>
      <div style="padding:12px 14px;margin:0 0 9px;background:#fff;border:1px solid #fbcfe8;border-left:4px solid #ec4899;border-radius:8px;">
        <div style="font-size:13.5px;font-weight:900;color:#831843;margin-bottom:3px;">2. 性格・ギャップの魅力</div>
        <div style="font-size:12.5px;line-height:1.7;color:#334155;">${escapeHtml(char.personalityAndGap)}</div>
      </div>
      <div style="padding:12px 14px;margin:0 0 9px;background:#fff;border:1px solid #fbcfe8;border-left:4px solid #f472b6;border-radius:8px;">
        <div style="font-size:13.5px;font-weight:900;color:#831843;margin-bottom:3px;">3. 作中での輝き・印象的な立ち位置</div>
        <div style="font-size:12.5px;line-height:1.7;color:#334155;">${escapeHtml(char.memorableAppeal)}</div>
      </div>
    </section>

    ${relatedHtml}
  </article>`;
}

export function renderBeautyRankingShowcase(
  theme: BeautyRankingTheme,
  characters: BeautyCharacterProfile[],
  config: AffiliateConfig,
): string {
  const noteBox = `<div data-beauty-selection-note="1" style="margin:6px 0 16px;padding:12px 14px;background:#fdf2f8;border:1px solid #fbcfe8;border-left:4px solid #ec4899;border-radius:9px;font-size:12.5px;line-height:1.65;color:#831843;">
    <strong>✨ 選出方針について：</strong>${escapeHtml(theme.leadAngle)}<br/>
    <span style="font-size:11px;color:#9d174d;">※本記事はビジュアル・作画演出・性格のギャップ・作品人気をもとに編集部が選定した独自ピックアップ特集です（特定の投票数値ランキングではありません）。</span>
  </div>`;

  const cardsHtml = characters
    .map((c, idx) => {
      const rank = idx + 1;
      const border = rank === 1 ? '#db2777' : rank === 2 ? '#ec4899' : rank === 3 ? '#f472b6' : '#a855f7';
      return `<article itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem" style="margin:0 0 13px;padding:13px 15px;background:#fff;border:1px solid #fbcfe8;border-left:4px solid ${border};border-radius:10px;"><meta itemprop="position" content="${rank}"/><meta itemprop="name" content="${escapeHtml(c.name)}"/>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <span style="display:inline-block;padding:2px 8px;background:${border};color:#fff;border-radius:5px;font-size:12px;font-weight:900;">${rank}</span>
            <h3 style="margin:0;font-size:16px;font-weight:900;color:#0f172a;">${escapeHtml(c.name)}</h3>
            <span style="font-size:11px;color:#64748b;font-weight:700;">（${escapeHtml(c.workTitle)}）</span>
          </div>
          <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;font-size:10.5px;font-weight:800;">${escapeHtml(c.beautyType)}</span>
        </div>
        <div style="font-size:12.5px;line-height:1.7;color:#1e293b;margin-bottom:6px;">${escapeHtml(c.overviewSummary)}</div>
        <div style="font-size:11.5px;line-height:1.65;color:#334155;padding:7px 10px;background:#fdf2f8;border-radius:6px;margin-bottom:6px;">
          <strong>造形美：</strong>${escapeHtml(c.visualHighlights)}<br/>
          <strong>ギャップ：</strong>${escapeHtml(c.personalityAndGap)}
        </div>
        ${renderBeautyWorkLinksStrip(c.workTitle, c.workSearchKeyword, c.name, config)}
      </article>`;
    })
    .join('');

  return `<div data-beauty-ranking="1">
    ${noteBox}
    <section itemscope itemtype="https://schema.org/ItemList" style="margin:10px 0 18px;"><meta itemprop="name" content="${escapeHtml(theme.heroTitle)}"/>
      <h2 style="margin:0 0 12px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #ec4899;border-radius:6px;font-size:16px;font-weight:800;">💐 美人アニメキャラ厳選 ${characters.length}選</h2>
      ${cardsHtml}
    </section>
  </div>`;
}
