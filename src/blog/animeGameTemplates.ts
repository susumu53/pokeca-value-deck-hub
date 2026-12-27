import {
  buildAffiliateAmazonUrl,
  buildAffiliatePrimeVideoUrl,
  AffiliateConfig,
  buildIsolatedRakutenSectionHtml,
  getActiveVodAffiliateOffers,
  getGamingGearOffers,
  getMediaBuybackAffiliateOffers,
  hasAmazonAffiliate,
  hasRakutenAffiliate,
  hasYahooAffiliate,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';
import { escapeHtml } from '@/blog/compliance';
import { PublishRecord } from '@/blog/publishHistory';
import {
  AnimeNewsDigestCommentary,
  EditorialItemReview,
  SpotlightDeepDiveCommentary,
} from '@/blog/types';
import {
  ClusteredAnimeNewsTopic,
  extractBaseSeriesTitle,
} from '@/lib/animeNewsDigest';
import { inferAnimeProductBadge } from '@/lib/mediaCommerceCore.mjs';
import {
  AniListNextSeasonItem,
  AnimeFanRecommendationEntry,
  AnimeGameFeedItem,
  AnimeNewsTopicMediaEntry,
  AnimeRankingEntry,
  AnimeSpotlightDossier,
  ContentDomain,
  GameDiscoveryItem,
  MediaCommerceItem,
  NetflixTop10Entry,
  NiconicoVideoMetric,
  SteamFeaturedItem,
  SyoboiBroadcastItem,
  TwitchClipSummary,
  TwitchGameAggregate,
  YoutubePvCacheEntry,
  YoutubeStreamerVideoItem,
} from '@/types/animeGame';

export interface MediaEyecatchOptions {
  fit?: 'cover' | 'contain';
  linkUrl?: string | null;
  isAffiliateLink?: boolean;
  creditLabel?: string | null;
}

export function renderMediaEyecatchBanner(
  imageUrl: string,
  altText: string,
  eyebrow: string,
  accentHex = '#6366f1',
  heroTitle?: string,
  heroSubtitle?: string,
  options?: MediaEyecatchOptions,
): string {
  const titleBlock = heroTitle
    ? `<div style="font-size:17px;font-weight:900;line-height:1.4;color:#ffffff;margin-top:4px;">${escapeHtml(heroTitle)}</div>`
    : '';
  const subtitleBlock = heroSubtitle
    ? `<div style="font-size:12px;line-height:1.55;color:#cbd5e1;margin-top:3px;">${escapeHtml(heroSubtitle)}</div>`
    : '';
  const creditBlock = options?.creditLabel
    ? `<div style="font-size:10px;line-height:1.4;color:#94a3b8;margin-top:5px;text-align:right;">${escapeHtml(options.creditLabel)}</div>`
    : '';

  const imgInner =
    options?.fit === 'contain'
      ? `<div style="padding:16px 20px;background:radial-gradient(circle at center,#1e293b 0%,#0f172a 100%);text-align:center;">
    <img class="ag-eyecatch-img" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(altText)}" width="320" height="320" style="display:block;max-height:300px;width:auto;max-width:100%;margin:0 auto;object-fit:contain;border-radius:8px;background:#ffffff;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,0.45);" />
  </div>`
      : `<img class="ag-eyecatch-img" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(altText)}" width="1280" height="720" style="display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;" />`;

  const safeLink =
    options?.linkUrl && /^https?:\/\//i.test(options.linkUrl.trim())
      ? options.linkUrl.trim()
      : null;
  const mediaBlock = safeLink
    ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="${options?.isAffiliateLink ? 'sponsored nofollow noopener noreferrer' : 'noopener noreferrer'}" style="display:block;text-decoration:none;">${imgInner}</a>`
    : imgInner;

  return `<div class="ag-eyecatch" style="margin:0 0 14px 0;border-radius:12px;overflow:hidden;border:2px solid ${escapeHtml(accentHex)};background:#0f172a;box-shadow:0 6px 20px rgba(15,23,42,0.22);">
  ${mediaBlock}
  <div style="padding:10px 14px 12px 14px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);">
    <div style="color:#e0e7ff;font-size:10.5px;font-weight:800;letter-spacing:0.06em;">${escapeHtml(eyebrow)}</div>
    ${titleBlock}
    ${subtitleBlock}
    ${creditBlock}
  </div>
</div>`;
}

export function renderMediaHeroBanner(
  eyebrow: string,
  title: string,
  subtitle: string,
  accentHex = '#6366f1',
): string {
  return `<div style="margin:0 0 18px 0;padding:18px 20px;border-radius:12px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);border:2px solid ${escapeHtml(accentHex)};color:#f8fafc;box-shadow:0 6px 20px rgba(15,23,42,0.22);">
  <div style="display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.1);border:1px solid ${escapeHtml(accentHex)};color:#e0e7ff;font-size:11px;font-weight:800;letter-spacing:0.06em;margin-bottom:8px;">${escapeHtml(eyebrow)}</div>
  <div style="font-size:20px;font-weight:900;line-height:1.4;margin-bottom:6px;color:#ffffff;">${escapeHtml(title)}</div>
  <div style="font-size:13px;line-height:1.6;color:#cbd5e1;">${escapeHtml(subtitle)}</div>
</div>`;
}

export function renderScoreBarHtml(score: number, max = 100, color = '#6366f1'): string {
  const pct = Math.max(0, Math.min(100, Math.round((score / Math.max(1, max)) * 100)));
  return `<div style="display:flex;align-items:center;gap:8px;">
    <div style="flex:1;height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
      <div style="width:${pct}%;height:100%;background:${escapeHtml(color)};border-radius:999px;"></div>
    </div>
    <span style="font-size:12px;font-weight:800;color:#0f172a;min-width:36px;text-align:right;">${score.toFixed(1)}</span>
  </div>`;
}

function formatSyoboiStartJst(raw: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '-';
  const epochMatch = trimmed.match(/^(\d{9,11})(?:[+-]\d{2}:\d{2}|Z)?$/);
  if (epochMatch) {
    const jstDate = new Date(Number(epochMatch[1]) * 1000 + 9 * 60 * 60 * 1000);
    const mm = String(jstDate.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(jstDate.getUTCDate()).padStart(2, '0');
    const hh = String(jstDate.getUTCHours()).padStart(2, '0');
    const mi = String(jstDate.getUTCMinutes()).padStart(2, '0');
    return `${mm}/${dd} ${hh}:${mi}`;
  }
  const isoMatch = trimmed.match(/^\d{4}-(\d{2})-(\d{2})T(\d{2}:\d{2})/);
  if (isoMatch) {
    return `${isoMatch[1]}/${isoMatch[2]} ${isoMatch[3]}`;
  }
  return trimmed.slice(5, 16).replace('T', ' ');
}

function cleanTitleForAffiliateQuery(title: string): string {
  const cleaned = title
    .normalize('NFKC')
    .replace(/【[^】]*】/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[#＃第]\d+[話期章幕回]?.*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const base = cleaned || title.trim();
  return base.length > 30 ? base.slice(0, 30).trim() : base;
}

function renderInlineAffiliateButtons(
  keyword: string,
  config?: AffiliateConfig,
  variant: 'compact' | 'prominent' = 'compact',
): string {
  if (!config) return '';
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  if (!showAmazon && !showYahoo) return '';

  const yahooUrl = wrapYahooAffiliateUrl(
    `https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(keyword)}`,
    config,
  );
  const amazonUrl = buildAffiliateAmazonUrl(keyword, config);

  if (variant === 'prominent') {
    const btns = [
      showAmazon
        ? `<a href="${escapeHtml(amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;min-width:130px;text-align:center;padding:7px 10px;background:#fffbeb;color:#92400e;border:1px solid #f59e0b;border-radius:6px;font-size:11.5px;font-weight:800;text-decoration:none;">Amazonで原作・円盤を見る →</a>`
        : '',
      showYahoo
        ? `<a href="${escapeHtml(yahooUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;min-width:130px;text-align:center;padding:7px 10px;background:#fef2f2;color:#b91c1c;border:1px solid #f87171;border-radius:6px;font-size:11.5px;font-weight:800;text-decoration:none;">Yahoo!で関連商品を見る →</a>`
        : '',
    ]
      .filter(Boolean)
      .join('');
    return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px dashed #e2e8f0;align-items:center;"><span style="font-size:10px;color:#64748b;font-weight:700;">[PR]</span>${btns}</div>`;
  }

  return [
    showAmazon
      ? `<a href="${escapeHtml(amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:2px 6px;background:#f8fafc;color:#92400e;border:1px solid #e2e8f0;border-radius:4px;font-size:10px;font-weight:600;text-decoration:none;white-space:nowrap;">Amazon</a>`
      : '',
    showYahoo
      ? `<a href="${escapeHtml(yahooUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:2px 6px;background:#f8fafc;color:#991b1b;border:1px solid #e2e8f0;border-radius:4px;font-size:10px;font-weight:600;text-decoration:none;white-space:nowrap;">Yahoo!</a>`
      : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function renderEditorialReviewBlock(
  review?: EditorialItemReview | null,
  fallbackDesc?: string | null,
  accentColor = '#6366f1',
): string {
  if (!review && (!fallbackDesc || fallbackDesc.trim().length < 8)) return '';
  if (review) {
    return `<div data-editorial-review="1" style="margin:8px 0 6px 0;padding:9px 11px;background:#f8fafc;border-left:3px solid ${escapeHtml(accentColor)};border-radius:6px;font-size:12.5px;line-height:1.65;color:#1e293b;">
      <div>${escapeHtml(review.summary)}</div>
      <div style="margin-top:4px;font-size:12px;color:#334155;"><strong>ここが話題：</strong>${escapeHtml(review.whyHot)}</div>
      <div style="margin-top:5px;"><span style="display:inline-block;padding:2px 8px;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:999px;font-size:10.5px;font-weight:700;">🎯 おすすめ：${escapeHtml(review.recommendedFor)}</span></div>
    </div>`;
  }
  return `<div data-editorial-review="desc" style="margin:7px 0 6px 0;padding:7px 10px;background:#f8fafc;border-left:3px solid ${escapeHtml(accentColor)};border-radius:6px;font-size:12px;line-height:1.6;color:#334155;">${escapeHtml(fallbackDesc!.trim())}</div>`;
}

export function renderAnimeRankingCards(
  entries: AnimeRankingEntry[],
  config?: AffiliateConfig,
  options?: {
    hideExternalLinks?: boolean;
    imageByNormalizedTitle?: Record<string, { imageUrl: string; yahooUrl?: string }>;
    metaByNormalizedTitle?: Record<string, { genres?: string[]; episodeInfo?: string; latestEpisode?: string }>;
    itemReviews?: Record<string, EditorialItemReview>;
    maxProminentAffiliates?: number;
  },
): string {
  if (entries.length === 0) {
    return `<p style="padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;color:#475569;font-size:13px;">現在集計可能なアニメランキングデータを準備中です。</p>`;
  }
  const hideExternalLinks = options?.hideExternalLinks === true;
  const imageMap = options?.imageByNormalizedTitle ?? {};
  const metaMap = options?.metaByNormalizedTitle ?? {};
  const itemReviews = options?.itemReviews ?? {};
  const maxProminent = options?.maxProminentAffiliates ?? 5;
  return entries
    .map((entry) => {
      const workMeta = metaMap[entry.normalizedTitle] ?? metaMap[entry.displayTitle];
      const badges = entry.sourceBadges
        .map(
          (b) =>
            `<span style="display:inline-block;padding:2px 7px;margin:0 4px 4px 0;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:999px;font-size:10.5px;font-weight:700;">${escapeHtml(b)}</span>`,
        )
        .join('');
      const genrePills = (workMeta?.genres ?? [])
        .slice(0, 3)
        .map(
          (g) =>
            `<span style="display:inline-block;padding:1px 7px;margin:0 4px 4px 0;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;border-radius:999px;font-size:10px;font-weight:700;">${escapeHtml(g)}</span>`,
        )
        .join('');
      const epPill = workMeta?.episodeInfo
        ? `<span style="display:inline-block;padding:1px 7px;margin:0 4px 4px 0;background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;border-radius:999px;font-size:10px;font-weight:700;">${escapeHtml(workMeta.episodeInfo)}</span>`
        : '';
      const metaBits: string[] = [];
      if (entry.watchersCount !== null) metaBits.push(`視聴者: ${entry.watchersCount.toLocaleString('ja-JP')}人`);
      if (entry.netflixRank !== null) metaBits.push(`Netflix最高${entry.netflixRank}位（累計${entry.netflixWeeks ?? 1}週）`);
      if (entry.niconicoViews !== null) metaBits.push(`ニコニコ再生: ${entry.niconicoViews.toLocaleString('ja-JP')}`);
      if (entry.rssMentions > 0) metaBits.push(`メディア話題度: ${entry.rssMentions}件`);
      if (entry.bayesianScore !== null) metaBits.push(`海外評価目安: ${entry.bayesianScore}`);
      const officialLink =
        !hideExternalLinks && entry.officialSiteUrl
          ? `<a href="${escapeHtml(entry.officialSiteUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;color:#4338ca;font-weight:700;text-decoration:none;">公式サイトへ →</a>`
          : '';
      const kw = `${cleanTitleForAffiliateQuery(entry.displayTitle)} 原作 コミック`;
      const affBar =
        entry.rank <= maxProminent
          ? renderInlineAffiliateButtons(kw, config, 'prominent')
          : config && (hasAmazonAffiliate(config) || hasYahooAffiliate(config))
            ? `<div style="margin-top:6px;font-size:11px;color:#64748b;display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span>[PR] 原作・関連商品:</span>${renderInlineAffiliateButtons(kw, config, 'compact')}</div>`
            : '';
      const matchedMedia =
        imageMap[entry.normalizedTitle] ??
        imageMap[cleanTitleForAffiliateQuery(entry.displayTitle).toLowerCase()];
      const coverHref = matchedMedia?.yahooUrl
        ? config
          ? wrapYahooAffiliateUrl(matchedMedia.yahooUrl, config)
          : matchedMedia.yahooUrl
        : config
          ? buildAffiliateAmazonUrl(kw, config)
          : '#';
      const coverHtml = matchedMedia?.imageUrl
        ? `<a href="${escapeHtml(coverHref)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;flex-shrink:0;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:4px;"><img src="${escapeHtml(matchedMedia.imageUrl)}" alt="${escapeHtml(entry.displayTitle)}" width="96" height="128" loading="lazy" style="width:92px;height:122px;object-fit:contain;display:block;" /></a>`
        : '';
      const review = itemReviews[entry.normalizedTitle] ?? itemReviews[entry.displayTitle];
      const reviewHtml = renderEditorialReviewBlock(
        review,
        null,
        entry.rank <= 3 ? '#f59e0b' : '#6366f1',
      );

      return `<div style="margin:0 0 12px 0;padding:14px 16px;background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid ${entry.rank <= 3 ? '#f59e0b' : '#6366f1'};border-radius:10px;box-shadow:0 2px 8px rgba(15,23,42,0.04);">
  <div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap;">
    ${coverHtml}
    <div style="flex:1;min-width:200px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
        <div style="font-size:15.5px;font-weight:900;color:#0f172a;">
          <span style="display:inline-block;padding:2px 8px;margin-right:6px;border-radius:6px;background:${entry.rank <= 3 ? '#f59e0b' : '#0f172a'};color:${entry.rank <= 3 ? '#0f172a' : '#f8fafc'};font-size:12px;">${entry.rank}位</span>
          ${escapeHtml(entry.displayTitle)}
        </div>
        ${officialLink}
      </div>
      <div style="margin-bottom:6px;">${badges}${genrePills}${epPill}</div>
      ${renderScoreBarHtml(entry.compositeScore, 100, entry.rank <= 3 ? '#f59e0b' : '#6366f1')}
      <div style="margin-top:6px;font-size:12px;color:#475569;">${escapeHtml(metaBits.join(' ／ ') || '注目集計対象')}</div>
      ${reviewHtml}
    </div>
  </div>
  ${affBar}
</div>`;
    })
    .join('');
}

function formatCompactSubTitle(subTitle?: string, maxChars = 84): string | null {
  if (!subTitle || !subTitle.trim()) return null;
  const normalized = subTitle.replace(/\s+/g, ' ').trim();
  const parts = normalized
    .split(/\s*\/\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 3) {
    const joined = `${parts.slice(0, 2).join(' / ')} ほか計${parts.length}話`;
    return joined.length > maxChars ? `${joined.slice(0, maxChars - 1)}…` : joined;
  }
  return normalized.length > maxChars ? `${normalized.slice(0, maxChars - 1)}…` : normalized;
}

export function renderAnimeSpotlightCards(
  items: SyoboiBroadcastItem[],
  config?: AffiliateConfig,
  limit = 6,
  workMetaMap?: Record<string, { jaSummary?: string | null; genres?: string[] }>,
): string {
  const unique: SyoboiBroadcastItem[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const key = cleanTitleForAffiliateQuery(item.title).toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
    if (unique.length >= limit) break;
  }
  if (unique.length === 0) {
    return `<p style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#475569;">注目アニメ作品を準備中です。</p>`;
  }

  return unique
    .map((item, idx) => {
      const timeLabel = formatSyoboiStartJst(item.startAtIso);
      const cleanedKey = cleanTitleForAffiliateQuery(item.title)
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[\s\u3000・:：\-ー_!！?？「」『』()（）.,/／]+/g, '');
      const meta = workMetaMap?.[cleanedKey] ?? workMetaMap?.[item.title];
      const epCount = item.subTitle
        ? item.subTitle.split('/').filter((s) => s.trim().startsWith('#')).length
        : 0;
      const compactSub = formatCompactSubTitle(item.subTitle);
      const summaryLine = meta?.jaSummary?.trim();
      const scheduleText =
        epCount >= 2
          ? `直近で計${epCount}話分の放送・一挙配信枠あり${compactSub ? `（${compactSub}）` : ''}。`
          : item.episodeNumber
            ? `エピソード #${item.episodeNumber}${compactSub ? `「${compactSub}」` : ''} を ${item.channelName} にて放送予定。`
            : `${item.channelName} にて放送予定${compactSub ? `（${compactSub}）` : ''}。`;
      const highlightText = summaryLine ? `${summaryLine} ${scheduleText}` : scheduleText;
      const genrePills = (meta?.genres ?? [])
        .slice(0, 3)
        .map(
          (g) =>
            `<span style="display:inline-block;padding:1px 7px;margin:0 4px 4px 0;background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;border-radius:999px;font-size:10px;font-weight:700;">${escapeHtml(g)}</span>`,
        )
        .join('');
      const kw = `${cleanTitleForAffiliateQuery(item.title)} 原作 コミック`;
      const affBar = renderInlineAffiliateButtons(kw, config, 'prominent');
      return `<div data-anime-spotlight="1" style="margin:0 0 11px 0;padding:13px 15px;background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid #6366f1;border-radius:10px;box-shadow:0 2px 6px rgba(15,23,42,0.04);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px;">
          <div style="font-size:15px;font-weight:900;color:#0f172a;">
            <span style="display:inline-block;padding:1px 7px;margin-right:6px;border-radius:999px;background:#eef2ff;color:#4338ca;font-size:10.5px;font-weight:800;">注目${idx + 1}</span>
            ${escapeHtml(item.title)}
          </div>
          <span style="font-size:11px;font-weight:700;color:#475569;background:#f1f5f9;padding:2px 8px;border-radius:999px;">${escapeHtml(timeLabel)} ／ ${escapeHtml(item.channelName)}</span>
        </div>
        ${genrePills ? `<div style="margin-bottom:5px;">${genrePills}</div>` : ''}
        <div style="font-size:12.5px;color:#334155;line-height:1.55;">${escapeHtml(highlightText)}</div>
        ${affBar}
      </div>`;
    })
    .join('');
}

export function renderBroadcastScheduleTable(
  items: SyoboiBroadcastItem[],
  limit = 15,
  config?: AffiliateConfig,
  options?: { showRowAffiliates?: boolean },
): string {
  const rows = items.slice(0, limit);
  if (rows.length === 0) {
    return `<p style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#475569;">直近の放送予定キャッシュを取得中です。</p>`;
  }
  const showRowAff = options?.showRowAffiliates !== false;
  const hasAff = Boolean(showRowAff && config && (hasAmazonAffiliate(config) || hasYahooAffiliate(config)));
  const trs = rows
    .map((item) => {
      const timeLabel = formatSyoboiStartJst(item.startAtIso);
      const flagBadge = item.flagLabel
        ? `<span style="display:inline-block;padding:1px 6px;margin-left:5px;border-radius:4px;background:#fee2e2;color:#b91c1c;font-size:10px;font-weight:700;">${escapeHtml(item.flagLabel)}</span>`
        : '';
      const ep = item.episodeNumber ? ` #${escapeHtml(item.episodeNumber)}` : '';
      const affCell = hasAff
        ? `<td style="padding:7px 8px;text-align:center;white-space:nowrap;">${renderInlineAffiliateButtons(`${cleanTitleForAffiliateQuery(item.title)} コミック`, config, 'compact')}</td>`
        : '';
      const abemaLinks = resolveAbemaBroadcastLinks(item.channelName, item.title);
      const chHtml = abemaLinks
        ? `<a href="${escapeHtml(abemaLinks.channelUrl)}" target="_blank" rel="noopener noreferrer" style="color:#047857;font-weight:700;text-decoration:underline;text-decoration-color:#6ee7b7;">${escapeHtml(item.channelName)} ↗</a>`
        : escapeHtml(item.channelName);
      return `<tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:8px 10px;font-size:12px;color:#334155;white-space:nowrap;">${escapeHtml(timeLabel)}</td>
        <td style="padding:8px 10px;font-size:12px;color:#475569;white-space:nowrap;">${chHtml}</td>
        <td style="padding:8px 10px;font-size:12.5px;color:#0f172a;font-weight:700;">${escapeHtml(item.title)}${ep}${flagBadge}</td>
        ${affCell}
      </tr>`;
    })
    .join('');
  return `<div style="overflow-x:auto;margin:12px 0 18px 0;border:1px solid #cbd5e1;border-radius:8px;">
    <table style="width:100%;border-collapse:collapse;background:#ffffff;min-width:480px;">
      <thead><tr style="background:#0f172a;color:#f8fafc;text-align:left;">
        <th style="padding:8px 10px;font-size:12px;">放送日時(JST)</th>
        <th style="padding:8px 10px;font-size:12px;">放送局</th>
        <th style="padding:8px 10px;font-size:12px;">番組タイトル</th>
        ${hasAff ? '<th style="padding:8px 8px;font-size:11px;text-align:center;white-space:nowrap;">原作・関連(PR)</th>' : ''}
      </tr></thead>
      <tbody>${trs}</tbody>
    </table>
  </div>`;
}

export function renderNetflixTable(
  entries: NetflixTop10Entry[],
  heading: string,
  config?: AffiliateConfig,
  options?: { showRowAffiliates?: boolean },
): string {
  if (entries.length === 0) return '';
  const showRowAff = options?.showRowAffiliates !== false;
  const hasAff = Boolean(showRowAff && config && (hasAmazonAffiliate(config) || hasYahooAffiliate(config)));
  const trs = entries
    .slice(0, 10)
    .map((e) => {
      const affCell = hasAff
        ? `<td style="padding:7px 8px;text-align:center;white-space:nowrap;">${renderInlineAffiliateButtons(`${cleanTitleForAffiliateQuery(e.showTitle)} グッズ`, config, 'compact')}</td>`
        : '';
      return `<tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:7px 10px;text-align:center;font-weight:800;color:#b91c1c;font-size:12.5px;">${e.weeklyRank}位</td>
        <td style="padding:7px 10px;font-size:12.5px;font-weight:700;color:#0f172a;">${escapeHtml(e.showTitle)}${e.seasonTitle ? ` <span style="font-weight:400;color:#64748b;">(${escapeHtml(e.seasonTitle)})</span>` : ''}</td>
        <td style="padding:7px 10px;font-size:11.5px;color:#475569;">${escapeHtml(e.category)}</td>
        <td style="padding:7px 10px;text-align:right;font-size:12px;color:#334155;">${e.cumulativeWeeksInTop10}週</td>
        ${affCell}
      </tr>`;
    })
    .join('');
  return `<div style="margin:12px 0 18px 0;">
    <div style="font-size:13.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">${escapeHtml(heading)}</div>
    <div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px;">
      <table style="width:100%;border-collapse:collapse;background:#ffffff;min-width:440px;">
        <thead><tr style="background:#7f1d1d;color:#ffffff;text-align:left;">
          <th style="padding:7px 10px;font-size:11.5px;text-align:center;">順位</th>
          <th style="padding:7px 10px;font-size:11.5px;">作品名</th>
          <th style="padding:7px 10px;font-size:11.5px;">区分</th>
          <th style="padding:7px 10px;font-size:11.5px;text-align:right;">連続/累計</th>
          ${hasAff ? '<th style="padding:7px 8px;font-size:11px;text-align:center;white-space:nowrap;">関連商品(PR)</th>' : ''}
        </tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>
  </div>`;
}

export function renderNiconicoTable(
  items: NiconicoVideoMetric[],
  heading: string,
  config?: AffiliateConfig,
  options?: { showRowAffiliates?: boolean },
): string {
  if (items.length === 0) return '';
  const showRowAff = options?.showRowAffiliates !== false;
  const hasAff = Boolean(showRowAff && config && (hasAmazonAffiliate(config) || hasYahooAffiliate(config)));
  const trs = items
    .slice(0, 10)
    .map((v) => {
      const affCell = hasAff
        ? `<td style="padding:7px 8px;text-align:center;white-space:nowrap;">${renderInlineAffiliateButtons(cleanTitleForAffiliateQuery(v.title), config, 'compact')}</td>`
        : '';
      return `<tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:7px 10px;font-size:12.5px;"><a href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer" style="color:#1e293b;font-weight:700;text-decoration:none;">${escapeHtml(v.title)}</a></td>
        <td style="padding:7px 10px;text-align:right;font-size:12px;color:#334155;white-space:nowrap;">${v.viewCounter.toLocaleString('ja-JP')}</td>
        <td style="padding:7px 10px;text-align:right;font-size:12px;color:#0f172a;font-weight:700;white-space:nowrap;">${v.commentCounter.toLocaleString('ja-JP')} (${v.commentRatioPct}%)</td>
        ${affCell}
      </tr>`;
    })
    .join('');
  return `<div style="margin:12px 0 18px 0;">
    <div style="font-size:13.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">${escapeHtml(heading)}</div>
    <div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px;">
      <table style="width:100%;border-collapse:collapse;background:#ffffff;min-width:460px;">
        <thead><tr style="background:#1e293b;color:#ffffff;text-align:left;">
          <th style="padding:7px 10px;font-size:11.5px;">動画タイトル（公式リンク）</th>
          <th style="padding:7px 10px;font-size:11.5px;text-align:right;">再生数</th>
          <th style="padding:7px 10px;font-size:11.5px;text-align:right;">コメント数(率)</th>
          ${hasAff ? '<th style="padding:7px 8px;font-size:11px;text-align:center;white-space:nowrap;">関連(PR)</th>' : ''}
        </tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>
  </div>`;
}

export function renderVodComparisonBox(config: AffiliateConfig): string {
  const offers = getActiveVodAffiliateOffers(config);
  if (offers.length === 0) return '';
  const cards = offers
    .map(
      (v) => `<div style="padding:12px 14px;background:#ffffff;border:1px solid #c7d2fe;border-radius:8px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
          <span style="font-size:14px;font-weight:900;color:#1e293b;">${escapeHtml(v.name)}</span>
          <span style="font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:#eef2ff;color:#4338ca;">${escapeHtml(v.badge)}</span>
        </div>
        <div style="font-size:12px;color:#475569;line-height:1.55;margin-bottom:8px;">${escapeHtml(v.strength)}</div>
        <a href="${escapeHtml(v.url)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:6px 14px;background:#4338ca;color:#ffffff;border-radius:6px;font-size:12px;font-weight:700;text-decoration:none;">${escapeHtml(v.ctaLabel)} →</a>
      </div>`,
    )
    .join('');
  return `<div style="margin:16px 0;padding:14px;background:#f5f3ff;border:1px solid #c7d2fe;border-radius:10px;">
    <div style="font-size:11px;color:#64748b;margin-bottom:6px;">[PR] 今期アニメを見逃し視聴できる動画配信サービス</div>
    ${cards}
  </div>`;
}

export function renderTwitchGameTable(
  games: TwitchGameAggregate[],
  clips: TwitchClipSummary[] = [],
): string {
  if (games.length === 0) {
    return '';
  }
  const trs = games
    .slice(0, 10)
    .map(
      (g, i) => `<tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:7px 10px;text-align:center;font-weight:800;">${i + 1}位</td>
        <td style="padding:7px 10px;font-weight:700;color:#0f172a;">${escapeHtml(g.gameName)}</td>
        <td style="padding:7px 10px;text-align:right;">${g.channelCount}ch</td>
        <td style="padding:7px 10px;text-align:right;">${g.medianViewers.toLocaleString('ja-JP')}</td>
        <td style="padding:7px 10px;text-align:right;">${g.totalViewers.toLocaleString('ja-JP')}</td>
        <td style="padding:7px 10px;text-align:right;">${g.continuityDays7d}日/7日</td>
      </tr>`,
    )
    .join('');
  const clipsHtml =
    clips.length > 0
      ? `<div style="margin-top:10px;font-size:12px;color:#334155;"><strong>人気クリップTOP3:</strong> ${clips
          .slice(0, 3)
          .map(
            (c) =>
              `<a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer" style="color:#6d28d9;text-decoration:none;margin-right:10px;">[${escapeHtml(c.gameName)}] ${escapeHtml(c.title)} (${c.viewCount.toLocaleString('ja-JP')}再生)</a>`,
          )
          .join('')}</div>`
      : '';
  return `<div style="overflow-x:auto;margin:12px 0 18px 0;border:1px solid #ddd6fe;border-radius:8px;padding:8px;background:#faf5ff;">
    <table style="width:100%;border-collapse:collapse;background:#ffffff;min-width:480px;">
      <thead><tr style="background:#4c1d95;color:#ffffff;text-align:left;">
        <th style="padding:7px 10px;font-size:11.5px;text-align:center;">順位</th>
        <th style="padding:7px 10px;font-size:11.5px;">ゲームカテゴリ</th>
        <th style="padding:7px 10px;font-size:11.5px;text-align:right;">配信ch数</th>
        <th style="padding:7px 10px;font-size:11.5px;text-align:right;">1枠あたり視聴目安</th>
        <th style="padding:7px 10px;font-size:11.5px;text-align:right;">合計視聴者数</th>
        <th style="padding:7px 10px;font-size:11.5px;text-align:right;">継続</th>
      </tr></thead>
      <tbody>${trs}</tbody>
    </table>
    ${clipsHtml}
  </div>`;
}

/**
 * Strictly standalone YouTube section obeying YouTube API Policies III.E.2 / III.E.4.h:
 * Never combined with Twitch or Steam into a single cross-platform numeric score.
 */
export function renderYoutubeStandaloneSection(
  items: YoutubeStreamerVideoItem[],
  summaryNote?: string,
  options?: {
    embedTopCount?: number;
    maxPerChannel?: number;
    maxItems?: number;
  },
): string {
  if (items.length === 0) return '';
  const maxPerChannel = options?.maxPerChannel ?? 2;
  const maxItems = options?.maxItems ?? 10;
  const embedTopCount = options?.embedTopCount ?? 0;

  const channelCounts = new Map<string, number>();
  const filtered: YoutubeStreamerVideoItem[] = [];
  for (const item of items) {
    const chKey = item.channelName.trim();
    const count = channelCounts.get(chKey) ?? 0;
    if (count >= maxPerChannel) continue;
    channelCounts.set(chKey, count + 1);
    filtered.push(item);
    if (filtered.length >= maxItems) break;
  }

  let embeddedCount = 0;
  const rows = filtered
    .map((item) => {
      const gamePill = item.matchedGame
        ? `<span style="display:inline-block;padding:1px 7px;margin-right:6px;border-radius:999px;background:#fee2e2;color:#b91c1c;font-size:10.5px;font-weight:700;">推定: ${escapeHtml(item.matchedGame.canonicalTitle)}</span>`
        : '';
      const viewerBadge =
        typeof item.concurrentViewers === 'number' && item.concurrentViewers > 0
          ? `<span style="display:inline-block;padding:1px 7px;margin-left:4px;border-radius:999px;background:#dc2626;color:#ffffff;font-size:10.5px;font-weight:800;">🔴 LIVE ${formatCompactCountMan(item.concurrentViewers)}人視聴</span>`
          : typeof item.viewCount === 'number' && item.viewCount > 0
            ? `<span style="display:inline-block;padding:1px 7px;margin-left:4px;border-radius:999px;background:#f1f5f9;color:#334155;font-size:10.5px;font-weight:700;">👁 ${formatCompactCountMan(item.viewCount)}再生</span>`
            : '';
      const dateStr = item.publishedAt.slice(0, 10);
      const canEmbed =
        embeddedCount < embedTopCount && /^[A-Za-z0-9_-]{11}$/.test(item.videoId);
      const embedHtml = canEmbed
        ? renderCollapsibleYoutubeEmbed({
            platform: 'youtube',
            id: item.videoId,
            title: item.title,
            channelName: item.channelName,
          })
        : '';
      if (embedHtml) embeddedCount += 1;
      return `<div style="padding:9px 11px;border-bottom:1px solid #fee2e2;background:#ffffff;">
        <div style="font-size:11px;color:#64748b;margin-bottom:3px;">${escapeHtml(dateStr)} ／ <strong>${escapeHtml(item.channelName)}</strong> ${gamePill}${viewerBadge}</div>
        <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" style="font-size:13px;font-weight:700;color:#0f172a;text-decoration:none;line-height:1.45;">${escapeHtml(item.title)}</a>
        ${embedHtml}
      </div>`;
    })
    .join('');

  const noteHtml = summaryNote
    ? `<div style="padding:9px 12px;background:#fff1f2;border-bottom:1px solid #fecaca;font-size:12.5px;line-height:1.6;color:#7f1d1d;"><strong>いま国内配信で話題の傾向：</strong>${escapeHtml(summaryNote)}</div>`
    : '';

  return `<div data-youtube-section="standalone" data-youtube-items="1" style="margin:16px 0;border:1px solid #fecaca;border-left:4px solid #dc2626;border-radius:10px;overflow:hidden;background:#fef2f2;">
    <div style="padding:10px 14px;background:#991b1b;color:#ffffff;">
      <div style="font-size:13.5px;font-weight:800;">📺 YouTube 国内注目配信ピックアップ（独立表示枠）</div>
      <div style="font-size:11px;color:#fecaca;margin-top:2px;">※YouTubeの最新配信タイトルを他プラットフォームと合算せず個別に紹介しています。</div>
    </div>
    ${noteHtml}
    ${rows}
  </div>`;
}

export function renderSteamDiscoveryCards(
  items: GameDiscoveryItem[],
  config?: AffiliateConfig,
  options?: {
    itemReviews?: Record<string, EditorialItemReview>;
    maxAffiliateCards?: number;
  },
): string {
  if (items.length === 0) {
    return `<p style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#475569;">該当タイトルを集計中です。</p>`;
  }
  const showAmazon = config ? hasAmazonAffiliate(config) : false;
  const showYahoo = config ? hasYahooAffiliate(config) : false;
  const itemReviews = options?.itemReviews ?? {};
  const maxAffCards = options?.maxAffiliateCards ?? 6;
  return items
    .map((item, idx) => {
      const hiddenBadge = item.isHiddenGem
        ? `<span style="display:inline-block;padding:2px 8px;margin-left:6px;border-radius:999px;background:#d1fae5;color:#065f46;font-size:10.5px;font-weight:800;">隠れた良ゲー</span>`
        : '';
      const demoBadge = item.steamHasDemo
        ? `<span style="display:inline-block;padding:2px 8px;margin-left:6px;border-radius:999px;background:#dbeafe;color:#1e40af;font-size:10.5px;font-weight:800;">無料体験版あり</span>`
        : '';
      const genrePills = (item.genres ?? [])
        .slice(0, 3)
        .map(
          (g) =>
            `<span style="display:inline-block;padding:1px 7px;margin:0 4px 4px 0;background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;border-radius:999px;font-size:10px;font-weight:700;">${escapeHtml(g)}</span>`,
        )
        .join('');
      const genreRow = genrePills ? `<div style="margin:2px 0 4px 0;">${genrePills}</div>` : '';
      const priceLabel =
        item.steamPriceYen === 0
          ? '無料'
          : item.steamPriceYen !== null
            ? `${item.steamPriceYen.toLocaleString('ja-JP')}円${item.steamDiscountPercent ? ` (-${item.steamDiscountPercent}%)` : ''}`
            : '-';
      const stats: string[] = [];
      if (item.steamRank !== null) stats.push(`Steam週間${item.steamRank}位`);
      if (item.steamCurrentPlayers !== null) stats.push(`実同接 ${item.steamCurrentPlayers.toLocaleString('ja-JP')}人`);
      if (item.steamPositiveRatioPct !== null) {
        stats.push(`好評率 ${item.steamPositiveRatioPct}% (${(item.steamTotalReviews ?? 0).toLocaleString('ja-JP')}件)`);
      }
      if (item.rssMentions > 0) stats.push(`メディア言及 ${item.rssMentions}件`);
      if (item.twitchChannels !== null) stats.push(`Twitch ${item.twitchChannels}ch`);

      const imgHtml = item.capsuleImage
        ? `<a href="${escapeHtml(item.storeUrl ?? '#')}" target="_blank" rel="noopener noreferrer" style="display:block;flex-shrink:0;"><img src="${escapeHtml(item.capsuleImage)}" alt="${escapeHtml(item.title)}" width="184" height="86" loading="lazy" style="width:168px;height:78px;object-fit:cover;border-radius:7px;border:1px solid #cbd5e1;display:block;background:#0f172a;" /></a>`
        : '';

      const linkHtml = item.storeUrl
        ? `<a href="${escapeHtml(item.storeUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;font-weight:700;color:#0284c7;text-decoration:none;">Steam公式 →</a>`
        : '';
      const includeCardAff = idx < maxAffCards;
      const affLinks = includeCardAff
        ? [
            showAmazon && config
              ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(`${item.title} ゲーム`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:2px 8px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Amazon</a>`
              : '',
            showYahoo && config
              ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(`${item.title} ゲーム`)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:2px 8px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">Yahoo!</a>`
              : '',
          ]
            .filter(Boolean)
            .join('')
        : '';

      const reviewKey = item.steamAppId ? String(item.steamAppId) : item.title;
      const review = itemReviews[reviewKey] ?? itemReviews[item.title];
      const reviewHtml = renderEditorialReviewBlock(
        review,
        item.shortDescription,
        item.isHiddenGem ? '#10b981' : '#0284c7',
      );

      return `<div style="margin:0 0 11px 0;padding:12px 14px;background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid ${item.isHiddenGem ? '#10b981' : '#0284c7'};border-radius:10px;box-shadow:0 2px 6px rgba(15,23,42,0.04);">
        <div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap;">
          ${imgHtml}
          <div style="flex:1;min-width:200px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
              <div style="font-size:14.5px;font-weight:900;color:#0f172a;">${idx + 1}. ${escapeHtml(item.title)} ${hiddenBadge}${demoBadge}</div>
              <span style="padding:2px 8px;border-radius:999px;background:#f1f5f9;color:#334155;font-size:10.5px;font-weight:700;">${escapeHtml(item.playVsWatchLabel)}</span>
            </div>
            ${genreRow}
            ${renderScoreBarHtml(item.score, 100, item.isHiddenGem ? '#10b981' : '#0284c7')}
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-top:6px;font-size:11.5px;color:#475569;">
              <span>価格: <strong>${escapeHtml(priceLabel)}</strong> ／ ${escapeHtml(stats.join(' ／ ') || '集計中')}</span>
              <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">${linkHtml}${affLinks}</span>
            </div>
            ${reviewHtml}
          </div>
        </div>
      </div>`;
    })
    .join('');
}

export function renderSteamSaleTable(
  items: SteamFeaturedItem[],
  config?: AffiliateConfig,
): string {
  if (items.length === 0) return '';
  const showAmazon = config ? hasAmazonAffiliate(config) : false;
  const showYahoo = config ? hasYahooAffiliate(config) : false;
  const trs = items
    .slice(0, 10)
    .map((s) => {
      const thumbSrc = s.largeCapsuleImage ?? s.smallCapsuleImage;
      const thumbHtml = thumbSrc
        ? `<img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(s.name)}" width="96" height="44" loading="lazy" style="width:92px;height:42px;object-fit:cover;border-radius:5px;flex-shrink:0;border:1px solid #e2e8f0;background:#0f172a;" />`
        : '';
      const saleAff =
        showAmazon || showYahoo
          ? `<div style="margin-top:3px;">${renderInlineAffiliateButtons(`${s.name} ゲーム`, config, 'compact')}</div>`
          : '';
      return `<tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:7px 10px;font-size:12.5px;font-weight:700;">
          <div style="display:flex;align-items:center;gap:9px;">
            ${thumbHtml}
            <div><a href="${escapeHtml(s.storeUrl)}" target="_blank" rel="noopener noreferrer" style="color:#0f172a;text-decoration:none;">${escapeHtml(s.name)}</a>${saleAff}</div>
          </div>
        </td>
        <td style="padding:7px 10px;text-align:center;"><span style="padding:2px 7px;border-radius:4px;background:#dcfce7;color:#166534;font-weight:800;font-size:11.5px;">-${s.discountPercent}%</span></td>
        <td style="padding:7px 10px;text-align:right;font-size:11.5px;color:#64748b;text-decoration:line-through;white-space:nowrap;">${s.originalPriceYen.toLocaleString('ja-JP')}円</td>
        <td style="padding:7px 10px;text-align:right;font-size:12.5px;font-weight:800;color:#b91c1c;white-space:nowrap;">${s.finalPriceYen === 0 ? '無料' : `${s.finalPriceYen.toLocaleString('ja-JP')}円`}</td>
      </tr>`;
    })
    .join('');
  return `<div style="overflow-x:auto;margin:12px 0 18px 0;border:1px solid #cbd5e1;border-radius:8px;">
    <table style="width:100%;border-collapse:collapse;background:#ffffff;min-width:480px;">
      <thead><tr style="background:#0f172a;color:#f8fafc;text-align:left;">
        <th style="padding:8px 10px;font-size:12px;">タイトル（Steam公式画像・リンク）</th>
        <th style="padding:8px 10px;font-size:12px;text-align:center;">割引</th>
        <th style="padding:8px 10px;font-size:12px;text-align:right;">通常価格</th>
        <th style="padding:8px 10px;font-size:12px;text-align:right;">セール価格</th>
      </tr></thead>
      <tbody>${trs}</tbody>
    </table>
  </div>`;
}

export function renderNewsLinkList(items: AnimeGameFeedItem[], limit = 12): string {
  const slice = items.slice(0, limit);
  if (slice.length === 0) {
    return `<p style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#475569;">最新ニュース記事を収集中です。</p>`;
  }
  return slice
    .map(
      (item) => `<div style="padding:10px 12px;margin-bottom:8px;background:#ffffff;border:1px solid #e2e8f0;border-left:3px solid #3b82f6;border-radius:6px;">
        <div style="font-size:11px;color:#64748b;margin-bottom:3px;"><strong>${escapeHtml(item.sourceName)}</strong> ／ ${escapeHtml(item.publishedAt.slice(0, 10))}</div>
        <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer" style="font-size:13.5px;font-weight:700;color:#0f172a;text-decoration:none;line-height:1.45;">${escapeHtml(item.title)}</a>
        ${item.summary ? `<div style="font-size:12px;color:#475569;margin-top:4px;line-height:1.55;">${escapeHtml(item.summary)}</div>` : ''}
      </div>`,
    )
    .join('');
}

export function renderGamingGearAffiliateBox(config: AffiliateConfig): string {
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  if (!showAmazon && !showYahoo) return '';
  const offers = getGamingGearOffers(config);
  const cards = offers
    .map((gear) => {
      const buttons = [
        showAmazon
          ? `<a href="${escapeHtml(gear.amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:5px 0;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:5px;font-size:11.5px;font-weight:700;text-decoration:none;">Amazon</a>`
          : '',
        showYahoo
          ? `<a href="${escapeHtml(gear.yahooUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:5px 0;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:5px;font-size:11.5px;font-weight:700;text-decoration:none;">Yahoo!</a>`
          : '',
      ].join('');
      return `<div style="padding:10px 12px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
          <span style="font-size:13px;font-weight:800;color:#0f172a;">${escapeHtml(gear.name)}</span>
          <span style="font-size:10px;font-weight:700;padding:1px 7px;border-radius:999px;background:#e0f2fe;color:#0369a1;">${escapeHtml(gear.badge)}</span>
        </div>
        <div style="font-size:11.5px;color:#475569;margin-bottom:6px;">${escapeHtml(gear.description)}</div>
        <div style="display:flex;gap:8px;">${buttons}</div>
      </div>`;
    })
    .join('');
  return `<div style="margin:16px 0;padding:12px 14px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;">
    <div style="font-size:11px;color:#64748b;margin-bottom:6px;">[PR] 快適なゲームプレイ＆配信視聴向けおすすめ周辺機器</div>
    ${cards}
  </div>`;
}

export function renderAnimeGoodsAffiliateBox(keyword: string, config: AffiliateConfig): string {
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const showRakuten = hasRakutenAffiliate(config);
  if (!showAmazon && !showYahoo && !showRakuten) return '';

  const ecButtons = [
    showAmazon
      ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(keyword, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:7px 0;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:6px;font-size:12px;font-weight:700;text-decoration:none;">Amazonで探す</a>`
      : '',
    showYahoo
      ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(keyword)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:7px 0;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:6px;font-size:12px;font-weight:700;text-decoration:none;">Yahoo!で探す</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const ecBlock = ecButtons
    ? `<div style="padding:12px 14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;">
      <div style="font-size:11px;color:#64748b;margin-bottom:6px;">[PR] 原作コミック・Blu-ray・関連グッズ検索</div>
      <div style="display:flex;gap:8px;">${ecButtons}</div>
    </div>`
    : '';
  const rakutenIsolated = showRakuten
    ? buildIsolatedRakutenSectionHtml(
        '原作コミック・Blu-ray関連グッズを楽天市場で探す',
        keyword,
        config,
      )
    : '';
  return `<div style="margin:14px 0;">${ecBlock}${rakutenIsolated}</div>`;
}

export function renderYoutubeOfficialEmbed(
  videoId: string,
  title: string,
  channelName?: string,
): string {
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return '';
  const caption = channelName
    ? `${channelName}（無料視聴OK・公式YouTube）｜${title}`
    : `${title}（無料視聴OK・公式YouTube）`;
  return `<div data-video-embed="youtube" style="margin:14px 0;background:#0f172a;border:1px solid #334155;border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(15,23,42,0.18);">
  <div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;background:#000;">
    <iframe src="https://www.youtube.com/embed/${escapeHtml(videoId)}?rel=0" title="${escapeHtml(title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;"></iframe>
  </div>
  <div style="padding:8px 12px;font-size:11.5px;color:#e2e8f0;font-weight:700;line-height:1.45;">🎬 ${escapeHtml(caption)}</div>
</div>`;
}

export function renderCollapsibleYoutubeEmbed(pv: OfficialVideoEmbedItem): string {
  if (!/^[a-zA-Z0-9_-]{11}$/.test(pv.id)) return '';
  const hasThemeKeyword = /主題歌|OP|ED|オープニング|エンディング|テーマ|ノンクレジット|MV|Music\s*Video/i.test(
    pv.title,
  );
  const summaryAction = hasThemeKeyword
    ? '🎵 主題歌・公式PVを再生（タップで開く）'
    : '🎬 公式PV・予告編を再生（タップで開く）';
  const shortTitle = pv.title.length > 48 ? `${pv.title.slice(0, 47)}…` : pv.title;
  const chLabel = pv.channelName ?? '公式YouTube';
  return `<details data-collapsible-video="youtube" style="margin-top:10px;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;background:#f8fafc;"><summary style="cursor:pointer;padding:8px 12px;font-size:12px;font-weight:800;color:#0f172a;background:#eff6ff;">${escapeHtml(summaryAction)} <span style="font-weight:600;color:#475569;font-size:11px;">｜${escapeHtml(shortTitle)}</span></summary><div style="padding:8px;background:#0f172a;"><div data-video-embed="youtube" style="position:relative;padding-bottom:56.25%;height:0;background:#000;"><iframe src="https://www.youtube.com/embed/${escapeHtml(pv.id)}?rel=0" title="${escapeHtml(shortTitle)}" loading="lazy" allow="encrypted-media; picture-in-picture; web-share" allowfullscreen style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;"></iframe></div><div style="padding:5px 2px 0;font-size:11px;color:#cbd5e1;">🎬 ${escapeHtml(chLabel)}（公式YouTube・無料視聴OK）</div></div></details>`;
}

export function renderNiconicoOfficialEmbed(
  contentId: string,
  title: string,
): string {
  if (!/^(so|sm)\d+$/.test(contentId)) return '';
  return `<div data-video-embed="niconico" style="margin:14px 0;background:#0f172a;border:1px solid #334155;border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(15,23,42,0.18);">
  <div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;background:#000;">
    <iframe src="https://embed.nicovideo.jp/watch/${escapeHtml(contentId)}" title="${escapeHtml(title)}" loading="lazy" allowfullscreen style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;"></iframe>
  </div>
  <div style="padding:8px 12px;font-size:11.5px;color:#e2e8f0;font-weight:700;line-height:1.45;">▶ ニコニコ動画公式プレーヤー｜${escapeHtml(title)}</div>
</div>`;
}

export interface OfficialVideoEmbedItem {
  platform: 'youtube' | 'niconico';
  id: string;
  title: string;
  channelName?: string;
}

export function renderOfficialVideoGallery(
  videos: OfficialVideoEmbedItem[],
  heading = '公式動画・PVでチェック',
): string {
  const rendered = videos
    .slice(0, 3)
    .map((v) =>
      v.platform === 'youtube'
        ? renderYoutubeOfficialEmbed(v.id, v.title, v.channelName)
        : renderNiconicoOfficialEmbed(v.id, v.title),
    )
    .filter(Boolean)
    .join('');
  if (!rendered) return '';
  return `<div data-video-gallery="official" style="margin:14px 0 18px 0;">
    <div style="font-size:12.5px;font-weight:800;color:#1e293b;margin-bottom:4px;">${escapeHtml(heading)}</div>
    ${rendered}
  </div>`;
}

export interface AnimeVisualFeatureCard {
  key?: string;
  title: string;
  subtitle: string;
  appealText: string;
  badge: string;
  genres?: string[];
  episodeInfo?: string | null;
  imageUrl?: string | null;
  priceYen?: number | null;
  yahooProductUrl?: string | null;
  review?: EditorialItemReview | null;
}

export function renderAnimeVisualFeatureCards(
  cards: AnimeVisualFeatureCard[],
  config: AffiliateConfig,
): string {
  if (cards.length === 0) {
    return `<p style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;color:#475569;">注目アニメ特集を準備中です。</p>`;
  }

  return cards
    .map((card) => {
      const kw = `${cleanTitleForAffiliateQuery(card.title)} 原作 コミック`;
      const productHref = card.yahooProductUrl
        ? wrapYahooAffiliateUrl(card.yahooProductUrl, config)
        : hasYahooAffiliate(config)
          ? wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(kw)}`, config)
          : buildAffiliateAmazonUrl(kw, config);

      const imageHtml = card.imageUrl
        ? `<a href="${escapeHtml(productHref)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;flex-shrink:0;width:136px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:6px;text-align:center;">
            <img src="${escapeHtml(card.imageUrl)}" alt="${escapeHtml(card.title)}" width="124" height="168" loading="lazy" style="width:124px;height:164px;object-fit:contain;display:block;margin:0 auto;" />
            ${card.priceYen ? `<div style="font-size:11px;font-weight:900;color:#b91c1c;margin-top:4px;">参考 ¥${card.priceYen.toLocaleString('ja-JP')}</div>` : ''}
          </a>`
        : '';

      const genrePills = (card.genres ?? [])
        .slice(0, 3)
        .map(
          (g) =>
            `<span style="display:inline-block;padding:2px 8px;margin:0 4px 4px 0;border-radius:999px;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;font-size:10px;font-weight:700;">${escapeHtml(g)}</span>`,
        )
        .join('');
      const epPill = card.episodeInfo
        ? `<span style="display:inline-block;padding:2px 8px;margin:0 4px 4px 0;border-radius:999px;background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;font-size:10px;font-weight:700;">${escapeHtml(card.episodeInfo)}</span>`
        : '';
      const subtitleHtml = card.subtitle?.trim()
        ? `<div style="font-size:11.5px;font-weight:700;color:#64748b;margin-bottom:8px;">${escapeHtml(card.subtitle.trim())}</div>`
        : '';

      const reviewBody = card.review
        ? `<div data-editorial-review="1" style="margin-top:4px;font-size:13px;color:#1e293b;line-height:1.7;">
            <div>${escapeHtml(card.review.summary)}</div>
            <div style="margin-top:5px;font-size:12.5px;color:#334155;"><strong>ここが話題：</strong>${escapeHtml(card.review.whyHot)}</div>
            <div style="margin-top:6px;"><span style="display:inline-block;padding:2px 9px;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:999px;font-size:11px;font-weight:700;">🎯 おすすめ：${escapeHtml(card.review.recommendedFor)}</span></div>
          </div>`
        : `<div style="font-size:13px;color:#334155;line-height:1.7;">${escapeHtml(card.appealText)}</div>`;

      const affBar = renderInlineAffiliateButtons(kw, config, 'prominent');
      return `<div data-anime-feature-card="1" style="margin:0 0 14px 0;padding:15px 16px;background:#ffffff;border:1px solid #cbd5e1;border-left:5px solid #6366f1;border-radius:12px;box-shadow:0 3px 10px rgba(15,23,42,0.06);">
        <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">
          ${imageHtml}
          <div style="flex:1;min-width:210px;">
            <div style="margin-bottom:4px;"><span style="display:inline-block;padding:2px 9px;margin:0 4px 4px 0;border-radius:999px;background:#eef2ff;color:#4338ca;border:1px solid #c7d2fe;font-size:10.5px;font-weight:800;">${escapeHtml(card.badge)}</span>${genrePills}${epPill}</div>
            <div style="font-size:17px;font-weight:900;color:#0f172a;line-height:1.35;margin-bottom:4px;">『${escapeHtml(card.title)}』</div>
            ${subtitleHtml}
            ${reviewBody}
          </div>
        </div>
        ${affBar}
      </div>`;
    })
    .join('');
}

export function renderSectionVisualBanner(
  imageUrl: string | null | undefined,
  altText: string,
  caption = '',
): string {
  if (!imageUrl || !imageUrl.trim()) return '';
  const captionHtml = caption
    ? `<div style="padding:5px 12px;background:#0f172a;color:#cbd5e1;font-size:10.5px;font-weight:700;letter-spacing:0.05em;">${escapeHtml(caption)}</div>`
    : '';
  return `<div class="ag-section-banner" style="margin:14px 0 12px 0;border-radius:10px;overflow:hidden;border:1px solid #cbd5e1;background:#0f172a;box-shadow:0 4px 12px rgba(15,23,42,0.12);">
  <img src="${escapeHtml(imageUrl.trim())}" alt="${escapeHtml(altText)}" width="1280" height="360" loading="lazy" style="display:block;width:100%;height:auto;aspect-ratio:16/4.5;object-fit:cover;" />
  ${captionHtml}
</div>`;
}

export function renderCommerceProductGallery(
  items: MediaCommerceItem[],
  heading: string,
  config: AffiliateConfig,
  accentHex = '#6366f1',
): string {
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  if ((!showAmazon && !showYahoo) || items.length === 0) return '';

  const cards = items
    .map((item) => {
      const safeYahooUrl = wrapYahooAffiliateUrl(item.yahooUrl, config);
      const amazonUrl = buildAffiliateAmazonUrl(item.amazonKeyword, config);
      const buttons = [
        showYahoo
          ? `<a href="${escapeHtml(safeYahooUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:6px 0;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:6px;font-size:11px;font-weight:800;text-decoration:none;">Yahoo!で見る</a>`
          : '',
        showAmazon
          ? `<a href="${escapeHtml(amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:6px 0;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:6px;font-size:11px;font-weight:800;text-decoration:none;">Amazonで探す</a>`
          : '',
      ]
        .filter(Boolean)
        .join('');

      const displayBadge =
        item.pillar === 'anime' ? inferAnimeProductBadge(item.title, item.badge) : item.badge;
      return `<div style="display:flex;flex-direction:column;justify-content:space-between;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;box-shadow:0 2px 8px rgba(15,23,42,0.05);">
        <div>
          <a href="${escapeHtml(showYahoo ? safeYahooUrl : amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;background:#ffffff;padding:10px;text-align:center;border-bottom:1px solid #f1f5f9;">
            <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" width="240" height="170" loading="lazy" style="width:100%;height:160px;object-fit:contain;display:block;margin:0 auto;" />
          </a>
          <div style="padding:9px 11px 6px 11px;">
            <span style="display:inline-block;padding:1px 7px;margin-bottom:4px;border-radius:999px;background:#f1f5f9;color:#334155;font-size:10px;font-weight:800;border:1px solid ${escapeHtml(accentHex)};">${escapeHtml(displayBadge)}</span>
            <div style="font-size:12px;font-weight:800;color:#0f172a;line-height:1.4;min-height:34px;">${escapeHtml(item.title)}</div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:5px;">
              <span style="font-size:14.5px;font-weight:900;color:#b91c1c;">¥${item.priceYen.toLocaleString('ja-JP')}</span>
              <span style="font-size:10px;color:#64748b;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(item.shopName)}</span>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:6px;padding:6px 10px 10px 10px;">${buttons}</div>
      </div>`;
    })
    .join('');

  return `<div data-affiliate-gallery="yahoo-commerce" style="margin:16px 0;padding:14px;background:#f8fafc;border:1px solid #cbd5e1;border-top:3px solid ${escapeHtml(accentHex)};border-radius:10px;">
    <div style="font-size:11px;font-weight:700;color:#64748b;margin-bottom:4px;">[PR] ${escapeHtml(heading)}（Yahoo!ショッピング実測商品・在庫あり）</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin-top:8px;">
      ${cards}
    </div>
    <div style="font-size:10px;color:#64748b;margin-top:8px;">※価格・在庫はAPI取得時点の参考情報です。最新条件は各ECリンク先でご確認ください。</div>
  </div>`;
}

export function renderMediaBuybackAffiliateBox(
  domain: 'anime' | 'game' | 'cross',
  config: AffiliateConfig,
  bannerUrl?: string | null,
): string {
  const offers = getMediaBuybackAffiliateOffers(config, domain);
  if (offers.length === 0) return '';

  const bannerHtml = bannerUrl
    ? renderSectionVisualBanner(bannerUrl, '宅配買取サービス比較ガイド', 'PR // BUYBACK GUIDE')
    : '';
  const cards = offers
    .map(
      (offer) => `<div style="padding:11px 13px;background:#ffffff;border:1px solid #fcd34d;border-left:4px solid #f59e0b;border-radius:8px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
          <span style="font-size:13.5px;font-weight:900;color:#0f172a;">${escapeHtml(offer.name)}</span>
          <span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;background:#fef3c7;color:#92400e;">${escapeHtml(offer.badge)}</span>
        </div>
        <div style="font-size:11.5px;color:#475569;line-height:1.55;margin-bottom:7px;">${escapeHtml(offer.strength)}</div>
        <a href="${escapeHtml(offer.url)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:6px 14px;background:#d97706;color:#ffffff;border-radius:6px;font-size:12px;font-weight:800;text-decoration:none;">${escapeHtml(offer.ctaLabel)} →</a>
      </div>`,
    )
    .join('');

  const beacons = offers
    .filter((o) => o.beaconUrl)
    .map(
      (o) =>
        `<img border="0" width="1" height="1" src="${escapeHtml(o.beaconUrl!)}" alt="" style="width:1px;height:1px;border:0;display:inline;" />`,
    )
    .join('');

  const boxLabel =
    domain === 'anime'
      ? '[PR] 読み終えた原作コミック・Blu-ray・フィギュアをまとめて整理'
      : domain === 'game'
        ? '[PR] 遊び終えたゲームソフト・ゲーム機本体の宅配買取'
        : '[PR] 漫画・円盤・ゲーム・ポケカを一括整理できる宅配買取＆専門店';

  return `<div data-affiliate-box="media-buyback" style="margin:18px 0;padding:13px 14px;background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;">
    ${bannerHtml}
    <div style="font-size:11.5px;font-weight:700;color:#92400e;margin-bottom:8px;">${escapeHtml(boxLabel)}</div>
    ${cards}
    ${beacons}
  </div>`;
}

export interface PokecaHighlightCard {
  name: string;
  setInfo: string;
  priceYen: number;
  imageUrl: string;
  yahooUrl: string;
  amazonUrl: string;
}

export function renderPokecaPhotoGallery(
  cards: PokecaHighlightCard[],
  config: AffiliateConfig,
): string {
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  if (cards.length === 0) return '';

  const htmlCards = cards
    .map((c) => {
      const safeYahoo = wrapYahooAffiliateUrl(c.yahooUrl, config);
      const btns = [
        showYahoo
          ? `<a href="${escapeHtml(safeYahoo)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:5px 0;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:5px;font-size:11px;font-weight:800;text-decoration:none;">Yahoo!</a>`
          : '',
        showAmazon
          ? `<a href="${escapeHtml(c.amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="flex:1;text-align:center;padding:5px 0;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:5px;font-size:11px;font-weight:800;text-decoration:none;">Amazon</a>`
          : '',
      ]
        .filter(Boolean)
        .join('');
      return `<div style="background:#ffffff;border:1px solid #fcd34d;border-radius:10px;overflow:hidden;">
        <a href="${escapeHtml(showYahoo ? safeYahoo : c.amazonUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;padding:10px;background:#0f172a;text-align:center;">
          <img src="${escapeHtml(c.imageUrl)}" alt="${escapeHtml(c.name)}" width="200" height="200" loading="lazy" style="width:100%;height:170px;object-fit:contain;display:block;margin:0 auto;" />
        </a>
        <div style="padding:8px 10px;">
          <div style="font-size:12.5px;font-weight:900;color:#0f172a;">${escapeHtml(c.name)}</div>
          <div style="font-size:10.5px;color:#64748b;">${escapeHtml(c.setInfo)}</div>
          <div style="font-size:14px;font-weight:900;color:#b91c1c;margin:4px 0 6px 0;">最安目安 ¥${c.priceYen.toLocaleString('ja-JP')}</div>
          <div style="display:flex;gap:6px;">${btns}</div>
        </div>
      </div>`;
    })
    .join('');

  return `<div data-affiliate-gallery="pokeca-highlights" style="margin:12px 0 16px 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;">
    ${htmlCards}
  </div>`;
}

export function renderRelatedArticlesBox(
  records: PublishRecord[],
  current: {
    articleType: string;
    categoryName: string;
    dedupeKey: string;
    domain: ContentDomain;
  },
  blogUrl = 'https://pokmon.doorblog.jp/',
): string {
  const cleanBase = `${blogUrl.replace(/\/+$/, '')}/`;
  const seenPostIds = new Set<string>();
  const candidates = records.filter((rec) => {
    if (rec.publishMode !== 'publish') return false;
    if (!rec.postUrl || !rec.postUrl.startsWith('http')) return false;
    if (rec.dedupeKey === current.dedupeKey) return false;
    if (rec.postId) {
      if (seenPostIds.has(rec.postId)) return false;
      seenPostIds.add(rec.postId);
    }
    return true;
  });

  const domainOfRecord = (rec: PublishRecord): ContentDomain => {
    if (rec.articleType === 'weekly-anime-game-wrapup') return 'cross';
    if (rec.articleType.startsWith('anime-') || rec.articleType === 'upcoming-anime-watchlist') {
      return 'anime';
    }
    if (
      rec.articleType.startsWith('game-streamer-') ||
      rec.articleType.startsWith('game-hidden-') ||
      rec.articleType.startsWith('game-want-')
    ) {
      return 'game';
    }
    return 'pokeca';
  };

  const ranked = [...candidates]
    .map((rec) => {
      const sameCategory = rec.categoryName === current.categoryName ? 2 : 0;
      const sameDomain = domainOfRecord(rec) === current.domain ? 1 : 0;
      return { rec, priority: sameCategory + sameDomain };
    })
    .sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return b.rec.publishedAt.localeCompare(a.rec.publishedAt);
    })
    .slice(0, 4)
    .map((x) => x.rec);

  const quickLinks = [
    { label: '🏠 ホーム', href: cleanBase },
    { label: '👑 アニメランキング', href: `${cleanBase}archives/cat_291564.html` },
    { label: '📺 アニメニュース', href: `${cleanBase}archives/cat_291603.html` },
    { label: '🎮 配信人気ゲーム', href: `${cleanBase}archives/cat_291565.html` },
    { label: '✨ 名作・セール', href: `${cleanBase}archives/cat_291606.html` },
    { label: '🃏 ポケカ', href: `${cleanBase}archives/cat_291610.html` },
  ];

  const itemsHtml =
    ranked.length > 0
      ? `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
        ${ranked
          .map(
            (rec) => `<a href="${escapeHtml(rec.postUrl)}" style="display:block;padding:10px 12px;background:#ffffff;border:1px solid #cbd5e1;border-left:3px solid #6366f1;border-radius:7px;text-decoration:none;color:#0f172a;">
              <div style="font-size:10.5px;color:#64748b;margin-bottom:2px;">${escapeHtml(rec.categoryName)} ／ ${escapeHtml(rec.asOfDateJst)}</div>
              <div style="font-size:13px;font-weight:700;line-height:1.45;color:#1e293b;">${escapeHtml(rec.title)}</div>
            </a>`,
          )
          .join('')}
      </div>`
      : '';

  const chipsHtml = quickLinks
    .map(
      (q) =>
        `<a href="${escapeHtml(q.href)}" style="display:inline-block;padding:5px 10px;background:#eef2ff;border:1px solid #c7d2fe;border-radius:999px;color:#3730a3;font-size:11.5px;font-weight:700;text-decoration:none;">${escapeHtml(q.label)}</a>`,
    )
    .join('');

  return `<div data-internal-links="related-articles" style="margin:22px 0 6px 0;padding:14px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;">
    <div style="font-size:14px;font-weight:800;color:#0f172a;margin-bottom:10px;">📚 あわせて読みたい関連記事・カテゴリ</div>
    ${itemsHtml}
    <div style="display:flex;flex-wrap:wrap;gap:6px;">${chipsHtml}</div>
  </div>`;
}

function formatCompactCountMan(value: number): string {
  if (value >= 10000) {
    return `${(value / 10000).toFixed(1)}万`;
  }
  return value.toLocaleString('ja-JP');
}

function buildAnimeAchievementLabel(entry: AnimeRankingEntry): string {
  const bits: string[] = [];
  if (entry.watchersCount !== null && entry.watchersCount > 0) {
    bits.push(`Annict視聴 ${entry.watchersCount.toLocaleString('ja-JP')}人`);
  }
  if (entry.netflixRank !== null) {
    bits.push(
      `Netflix日本 週間${entry.netflixRank}位${entry.netflixWeeks && entry.netflixWeeks >= 2 ? `（累計${entry.netflixWeeks}週）` : ''}`,
    );
  }
  if (entry.niconicoViews !== null && entry.niconicoViews > 0) {
    const man = formatCompactCountMan(entry.niconicoViews);
    const ratio =
      entry.niconicoComments !== null && entry.niconicoViews > 0
        ? `・コメ率${Math.round((entry.niconicoComments / entry.niconicoViews) * 1000) / 10}%`
        : '';
    bits.push(`ニコニコ再生 ${man}${ratio}`);
  }
  if (bits.length === 0 && entry.anilistPopularity && entry.anilistPopularity > 0) {
    bits.push(`AniList登録 ${formatCompactCountMan(entry.anilistPopularity)}人`);
  }
  if (bits.length === 0 && entry.bayesianScore !== null) {
    bits.push(`作品評価 ${entry.bayesianScore}点`);
  }
  if (bits.length === 0 && entry.rssMentions > 0) {
    bits.push(`メディア記事 ${entry.rssMentions}件`);
  }
  return bits[0] ?? '今期話題作';
}

function formatAnimeEvidenceParts(entry: AnimeRankingEntry): string[] {
  const parts: string[] = [];
  if (entry.watchersCount !== null && entry.watchersCount > 0) {
    parts.push(`Annict視聴登録 ${entry.watchersCount.toLocaleString('ja-JP')}人`);
  }
  if (entry.netflixRank !== null) {
    parts.push(
      `Netflix日本 総合${entry.netflixRank}位（累計${entry.netflixWeeks ?? 1}週Top10）`,
    );
  }
  if (entry.niconicoViews !== null && entry.niconicoViews > 0) {
    const ratio =
      entry.niconicoComments !== null
        ? `（率${Math.round((entry.niconicoComments / entry.niconicoViews) * 1000) / 10}%）`
        : '';
    const commentsText =
      entry.niconicoComments !== null
        ? `・${entry.niconicoComments.toLocaleString('ja-JP')}コメ${ratio}`
        : '';
    parts.push(
      `ニコニコ直近30日 ${entry.niconicoViews.toLocaleString('ja-JP')}再生${commentsText}`,
    );
  }
  if (entry.anilistPopularity && entry.anilistPopularity > 0) {
    parts.push(`AniList登録 ${formatCompactCountMan(entry.anilistPopularity)}人`);
  }
  if (entry.bayesianScore !== null) {
    parts.push(`作品評価 ${entry.bayesianScore}点/100`);
  }
  if (entry.rssMentions > 0) {
    parts.push(`国内メディア記事 ${entry.rssMentions}件`);
  }
  if (entry.syoboiChannels && entry.syoboiChannels > 0) {
    const chLabel = entry.syoboiChannelSample ? `（${entry.syoboiChannelSample}）` : '';
    parts.push(`国内TV等 ${entry.syoboiChannels}局${chLabel}`);
  }
  if (entry.youtubePvViews && entry.youtubePvViews > 0) {
    parts.push(`公式YouTube PV ${formatCompactCountMan(entry.youtubePvViews)}再生（※独立参考値）`);
  }
  return parts;
}

export function renderAnimeRankingShowcase(
  entries: AnimeRankingEntry[],
  config: AffiliateConfig,
  options?: {
    imageByNormalizedTitle?: Record<string, { imageUrl: string; yahooUrl?: string }>;
    metaByNormalizedTitle?: Record<
      string,
      { genres?: string[]; episodeInfo?: string; latestEpisode?: string; jaSummary?: string | null }
    >;
    itemReviews?: Record<string, EditorialItemReview>;
    pvByNormalizedTitle?: Record<string, OfficialVideoEmbedItem>;
    asOfDateJst?: string;
    netflixWeek?: string;
    activeSources?: string[];
    annictSeason?: string;
  },
): string {
  if (entries.length === 0) {
    return `<p style="padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;color:#475569;font-size:13px;">現在集計可能なアニメランキングデータを準備中です。</p>`;
  }

  const imageMap = options?.imageByNormalizedTitle ?? {};
  const metaMap = options?.metaByNormalizedTitle ?? {};
  const itemReviews = options?.itemReviews ?? {};
  const pvMap = options?.pvByNormalizedTitle ?? {};
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const asOfLabel = options?.asOfDateJst ?? '最新';
  const netflixWeekLabel = options?.netflixWeek ?? '最新週';
  const showAnnictCol = entries.some((e) => (e.watchersCount ?? 0) > 0);
  const dbLabel = showAnnictCol ? 'Annict・AniList・Kitsu' : 'AniList・Kitsu（※Annict連携対応）';

  const methodologyBox = `<div data-ranking-methodology="1" style="margin:6px 0 16px 0;padding:13px 15px;background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #0284c7;border-radius:8px;font-size:12.5px;line-height:1.7;color:#1e293b;">
    <div style="font-size:13.5px;font-weight:900;color:#0f172a;margin-bottom:6px;">📊 このランキングについて（多角的集計方法・順位の根拠）</div>
    <ul style="margin:0;padding-left:18px;">
      <li><strong>何のランキング？</strong>：特定の1サイトに偏らないよう、<strong>①配信視聴（Netflix日本 週間Top 10） ②最新話の実況熱量（ニコニコ公式アニメ 直近30日の再生・コメント数） ③国内外アニメDBの登録者数・作品評価（${escapeHtml(dbLabel)}） ④国内アニメメディア6系統の記事話題度＆TV放送局データ（しょぼいカレンダー）</strong>を0〜100点に正規化して統合した<strong>多角的アニメ人気ランキング</strong>です。</li>
      <li><strong>集計基準日</strong>：Netflix日本（${escapeHtml(netflixWeekLabel)}週集計・実写除外） ／ ニコニコ・アニメDB・国内ニュース・放送枠（${escapeHtml(asOfLabel)}時点）</li>
      <li><strong>順位の決まり方と確認方法</strong>：単一サイトだけでなく複数の情報源で同時に支持されている作品ほど上位になります。各作品の生データは以下の比較表と各カードにすべて公開しており、「▶ Prime」ボタンから <strong>Amazon Prime Video</strong> の配信・作品詳細ページをすぐに確認できます。</li>
    </ul>
  </div>`;

  const tdC = 'padding:6px;text-align:center;white-space:nowrap;';
  const tdR = 'padding:6px;text-align:right;white-space:nowrap;';
  const evidenceRows = entries
    .map((entry) => {
      const cleanTitle = cleanTitleForAffiliateQuery(entry.displayTitle);
      const primeUrl = buildAffiliatePrimeVideoUrl(cleanTitle, config);
      const annictCell = showAnnictCol
        ? `<td style="${tdR}">${entry.watchersCount && entry.watchersCount > 0 ? `${entry.watchersCount.toLocaleString('ja-JP')}人` : '-'}</td>`
        : '';
      const nfCell =
        entry.netflixRank !== null
          ? `総合${entry.netflixRank}位 (${entry.netflixWeeks ?? 1}週)`
          : '-';
      const nicoCell =
        entry.niconicoViews !== null && entry.niconicoViews > 0
          ? `${formatCompactCountMan(entry.niconicoViews)}回${
              entry.niconicoComments !== null
                ? ` (${Math.round((entry.niconicoComments / entry.niconicoViews) * 1000) / 10}%)`
                : ''
            }`
          : '-';
      const dbParts: string[] = [];
      if (entry.anilistPopularity && entry.anilistPopularity > 0) {
        dbParts.push(`${formatCompactCountMan(entry.anilistPopularity)}人`);
      }
      if (entry.bayesianScore !== null) {
        dbParts.push(`★${entry.bayesianScore}`);
      }
      const dbCell = dbParts.length > 0 ? dbParts.join(' / ') : '-';
      const buzzParts: string[] = [];
      if (entry.rssMentions > 0) {
        buzzParts.push(`記事${entry.rssMentions}件`);
      }
      if (entry.syoboiChannels && entry.syoboiChannels > 0) {
        buzzParts.push(`${entry.syoboiChannels}局放送`);
      }
      const buzzCell = buzzParts.length > 0 ? buzzParts.join('・') : '-';

      return `<tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:6px;text-align:center;font-weight:900;color:${entry.rank <= 3 ? '#b45309' : '#0f172a'};white-space:nowrap;">${entry.rank}位</td><td style="padding:6px;font-weight:800;color:#0f172a;font-size:12px;">${escapeHtml(entry.displayTitle)}</td>${annictCell}<td style="${tdC}">${escapeHtml(nfCell)}</td><td style="${tdR}">${escapeHtml(nicoCell)}</td><td style="${tdC}">${escapeHtml(dbCell)}</td><td style="${tdC}">${escapeHtml(buzzCell)}</td><td style="padding:6px;text-align:center;white-space:nowrap;"><a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:3px 8px;background:#0284c7;color:#fff;border-radius:4px;font-size:10.5px;font-weight:800;text-decoration:none;">▶ Prime</a></td></tr>`;
    })
    .join('');

  const evidenceTable = `<div data-ranking-evidence-table="1" style="margin:0 0 20px 0;">
    <div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">TOP${entries.length} 集計根拠データ一覧 <span style="font-size:10.5px;font-weight:600;color:#64748b;">（[PR] 「▶ Prime」からAmazon Prime Videoの作品ページをすぐ確認できます）</span></div>
    <div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px;">
      <table style="width:100%;border-collapse:collapse;background:#fff;min-width:640px;font-size:11.5px;color:#334155;">
        <thead><tr style="background:#0f172a;color:#f8fafc;text-align:left;">
          <th style="padding:7px 8px;font-size:11px;text-align:center;">順位</th>
          <th style="padding:7px 8px;font-size:11px;">作品名</th>
          ${showAnnictCol ? '<th style="padding:7px 8px;font-size:11px;text-align:right;white-space:nowrap;">国内視聴登録(Annict)</th>' : ''}
          <th style="padding:7px 8px;font-size:11px;text-align:center;">Netflix日本</th>
          <th style="padding:7px 8px;font-size:11px;text-align:right;">ニコニコ30日(コメ率)</th>
          <th style="padding:7px 8px;font-size:11px;text-align:center;">DB登録・評価</th>
          <th style="padding:7px 8px;font-size:11px;text-align:center;">話題度・放送</th>
          <th style="padding:7px 8px;font-size:11px;text-align:center;">確認</th>
        </tr></thead>
        <tbody>${evidenceRows}</tbody>
      </table>
    </div>
  </div>`;

  const medalStyles: Record<number, { bg: string; border: string; text: string }> = {
    1: { bg: '#f59e0b', border: '#f59e0b', text: '#0f172a' },
    2: { bg: '#64748b', border: '#94a3b8', text: '#ffffff' },
    3: { bg: '#b45309', border: '#d97706', text: '#ffffff' },
  };

  const top3Html = entries
    .slice(0, 3)
    .map((entry) => {
      const medal = medalStyles[entry.rank] ?? { bg: '#0f172a', border: '#cbd5e1', text: '#ffffff' };
      const workMeta = metaMap[entry.normalizedTitle] ?? metaMap[entry.displayTitle];
      const matchedMedia =
        imageMap[entry.normalizedTitle] ??
        imageMap[cleanTitleForAffiliateQuery(entry.displayTitle).toLowerCase()];
      const review = itemReviews[entry.normalizedTitle] ?? itemReviews[entry.displayTitle];
      const achievement = buildAnimeAchievementLabel(entry);
      const evidenceParts = formatAnimeEvidenceParts(entry);
      const pv = pvMap[entry.normalizedTitle] ?? pvMap[entry.displayTitle];
      const cleanTitle = cleanTitleForAffiliateQuery(entry.displayTitle);
      const kw = `${cleanTitle} 原作`;
      const primeUrl = buildAffiliatePrimeVideoUrl(cleanTitle, config);

      const coverHref = matchedMedia?.yahooUrl
        ? wrapYahooAffiliateUrl(matchedMedia.yahooUrl, config)
        : primeUrl;

      const coverHtml = matchedMedia?.imageUrl
        ? `<a href="${escapeHtml(coverHref)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;flex-shrink:0;width:132px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;"><img src="${escapeHtml(matchedMedia.imageUrl)}" alt="${escapeHtml(entry.displayTitle)}" width="120" height="168" loading="lazy" style="width:120px;height:166px;object-fit:contain;display:block;margin:0 auto;" /></a>`
        : '';

      const genrePills = (workMeta?.genres ?? [])
        .slice(0, 3)
        .map(
          (g) =>
            `<span style="display:inline-block;padding:2px 8px;margin:0 4px 4px 0;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;border-radius:999px;font-size:10.5px;font-weight:700;">${escapeHtml(g)}</span>`,
        )
        .join('');
      const epPill = workMeta?.episodeInfo
        ? `<span style="display:inline-block;padding:2px 8px;margin:0 4px 4px 0;background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;border-radius:999px;font-size:10.5px;font-weight:700;">${escapeHtml(workMeta.episodeInfo)}</span>`
        : '';

      const summaryText = review?.summary ?? workMeta?.jaSummary ?? `今期の話題を集める注目アニメ『${entry.displayTitle}』。`;
      const whyHotText = review?.whyHot ?? achievement;
      const recText = review?.recommendedFor ?? '';

      const pvHtml = pv ? renderCollapsibleYoutubeEmbed(pv) : '';

      const evidenceStrip =
        evidenceParts.length > 0
          ? `<div style="margin-bottom:10px;padding:7px 10px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;font-size:11.5px;line-height:1.55;color:#1e3a8a;"><strong>📊 ランクイン根拠：</strong>${escapeHtml(evidenceParts.join(' ／ '))}</div>`
          : '';

      const secondaryLinks = [
        showAmazon
          ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(kw, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#92400e;font-weight:700;text-decoration:none;">Amazon</a>`
          : '',
        showYahoo
          ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(kw)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#b91c1c;font-weight:700;text-decoration:none;">Yahoo!</a>`
          : '',
      ]
        .filter(Boolean)
        .join(' / ');

      const linkRow = `<div style="margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;">
          <a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:7px 14px;background:#0284c7;color:#ffffff;border-radius:6px;font-weight:800;text-decoration:none;">▶ Amazon Prime Videoで配信・詳細を見る →</a>
          ${secondaryLinks ? `<span style="font-size:11px;color:#64748b;margin-left:auto;">[PR] 原作・円盤: ${secondaryLinks}</span>` : `<span style="font-size:10px;color:#64748b;">[PR]</span>`}
        </div>`;

      return `<article data-ranking-tier="top3" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem" style="margin:0 0 18px 0;padding:18px;background:#ffffff;border:1px solid #cbd5e1;border-top:4px solid ${medal.border};border-radius:12px;box-shadow:0 4px 14px rgba(15,23,42,0.06);"><meta itemprop="position" content="${entry.rank}" /><meta itemprop="name" content="${escapeHtml(entry.displayTitle)}" />
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="display:inline-block;padding:3px 10px;border-radius:6px;background:${medal.bg};color:${medal.text};font-size:13px;font-weight:900;">${entry.rank}位</span>
            <h3 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;line-height:1.35;">${escapeHtml(entry.displayTitle)}</h3>
          </div>
          <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;font-size:11px;font-weight:800;">${escapeHtml(achievement)}</span>
        </div>
        ${genrePills || epPill ? `<div style="margin-bottom:8px;">${genrePills}${epPill}</div>` : ''}
        ${evidenceStrip}
        <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">
          ${coverHtml}
          <div data-editorial-review="1" style="flex:1;min-width:220px;font-size:13.5px;line-height:1.75;color:#1e293b;">
            <div style="margin-bottom:8px;"><strong style="color:#0f172a;">📖 どんな作品？</strong><br />${escapeHtml(summaryText)}</div>
            <div style="margin-bottom:8px;padding:8px 11px;background:#f8fafc;border-left:3px solid ${medal.border};border-radius:6px;font-size:13px;color:#334155;"><strong>🔥 今週の注目理由：</strong>${escapeHtml(whyHotText)}</div>
            ${recText ? `<div style="font-size:12px;color:#3730a3;font-weight:700;">🎯 おすすめ：${escapeHtml(recText)}</div>` : ''}
          </div>
        </div>
        ${pvHtml}
        ${linkRow}
      </article>`;
    })
    .join('');

  const subEntries = entries.slice(3);
  const subHtml =
    subEntries.length > 0
      ? `<section data-ranking-tier="sub" style="margin:24px 0 8px 0;">
          <h2 style="margin:0 0 12px 0;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:4px solid #6366f1;border-radius:6px;font-size:15.5px;font-weight:800;">4位〜${entries.length}位 スピードチェック一覧</h2>
          ${subEntries
            .map((entry) => {
              const workMeta = metaMap[entry.normalizedTitle] ?? metaMap[entry.displayTitle];
              const matchedMedia =
                imageMap[entry.normalizedTitle] ??
                imageMap[cleanTitleForAffiliateQuery(entry.displayTitle).toLowerCase()];
              const review = itemReviews[entry.normalizedTitle] ?? itemReviews[entry.displayTitle];
              const pv = pvMap[entry.normalizedTitle] ?? pvMap[entry.displayTitle];
              const evidenceText = formatAnimeEvidenceParts(entry).join(' ／ ');
              const cleanTitle = cleanTitleForAffiliateQuery(entry.displayTitle);
              const kw = `${cleanTitle} 原作`;
              const primeUrl = buildAffiliatePrimeVideoUrl(cleanTitle, config);
              const shortSummary = (review?.summary ?? workMeta?.jaSummary ?? '').slice(0, 92);
              const miniImg = matchedMedia?.imageUrl
                ? `<a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener" style="flex-shrink:0"><img src="${escapeHtml(matchedMedia.imageUrl)}" alt="${escapeHtml(entry.displayTitle)}" width="56" height="76" loading="lazy" style="width:54px;height:74px;object-fit:contain;border-radius:6px;border:1px solid #e2e8f0;background:#fff"/></a>`
                : '';
              const genreText = (workMeta?.genres ?? []).slice(0, 2).join('・');
              const inlineLinks = [
                showAmazon
                  ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(kw, config))}" target="_blank" rel="sponsored nofollow noopener" style="color:#92400e;font-weight:700;text-decoration:none">Amazon</a>`
                  : '',
                showYahoo
                  ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(kw)}`, config))}" target="_blank" rel="sponsored nofollow noopener" style="color:#b91c1c;font-weight:700;text-decoration:none">Yahoo!</a>`
                  : '',
              ]
                .filter(Boolean)
                .join(' / ');
              return `<div itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem" style="display:flex;gap:11px;align-items:flex-start;padding:11px 13px;margin:0 0 9px;background:#fff;border:1px solid #e2e8f0;border-left:3px solid #6366f1;border-radius:8px"><meta itemprop="position" content="${entry.rank}"/><meta itemprop="name" content="${escapeHtml(entry.displayTitle)}"/>${miniImg}<div style="flex:1;min-width:190px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:2px"><div style="font-size:14px;font-weight:900;color:#0f172a"><span style="padding:1px 7px;margin-right:6px;border-radius:4px;background:#0f172a;color:#f8fafc;font-size:11px">${entry.rank}位</span>${escapeHtml(entry.displayTitle)}</div><a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener" style="font-size:11px;color:#0284c7;font-weight:800;text-decoration:none;white-space:nowrap">▶ Prime Videoで確認 →</a></div><div style="font-size:11px;color:#1e3a8a;font-weight:700;margin-bottom:3px">${escapeHtml(evidenceText)}</div><div style="font-size:12px;line-height:1.6;color:#334155">${genreText ? `<span style="color:#9d174d;font-weight:700">[${escapeHtml(genreText)}]</span> ` : ''}${escapeHtml(shortSummary)}${inlineLinks ? ` <span style="font-size:10.5px;color:#64748b;margin-left:6px;white-space:nowrap">[PR 原作: ${inlineLinks}]</span>` : ''}</div>${pv ? renderCollapsibleYoutubeEmbed(pv) : ''}</div></div>`;
            })
            .join('')}
        </section>`
      : '';

  const showcaseHtml = `<section id="sec-ranking" itemscope itemtype="https://schema.org/ItemList" style="margin:8px 0 12px 0;"><meta itemprop="name" content="今期アニメ総合人気ランキング" />
    ${methodologyBox}
    ${evidenceTable}
    <h2 style="margin:14px 0 14px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:6px;font-size:17px;font-weight:800;">今週のTOP3 徹底ピックアップ</h2>
    ${top3Html}
    ${subHtml}
  </section>`;
  return showcaseHtml.replace(/>\s*\n\s*</g, '><');
}

function buildGameAchievementLabel(item: GameDiscoveryItem): string {
  if (item.steamJpTopSellerRank !== null && item.steamJpTopSellerRank !== undefined && item.steamJpTopSellerRank <= 10) {
    return `Steam日本売上 ${item.steamJpTopSellerRank}位`;
  }
  if (item.steamDiscountPercent && item.steamDiscountPercent >= 30) {
    return `${item.steamDiscountPercent}%OFF セール中`;
  }
  if (item.steamPositiveRatioPct !== null && item.steamPositiveRatioPct >= 88) {
    return `好評率 ${item.steamPositiveRatioPct}%`;
  }
  if (item.twitchChannels !== null && item.twitchChannels >= 3) {
    return `Twitch ${item.twitchChannels}ch配信中`;
  }
  if (item.steamCurrentPlayers !== null && item.steamCurrentPlayers >= 1000) {
    return `同接 ${item.steamCurrentPlayers.toLocaleString('ja-JP')}人`;
  }
  return item.playVsWatchLabel;
}

export function renderGameRankingShowcase(
  items: GameDiscoveryItem[],
  config: AffiliateConfig,
  options?: {
    itemReviews?: Record<string, EditorialItemReview>;
    whyHotLabel?: string;
    subHeading?: string;
    sectionHeading?: string;
  },
): string {
  if (items.length === 0) {
    return `<p style="padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;color:#475569;font-size:13px;">該当タイトルを集計中です。</p>`;
  }

  const itemReviews = options?.itemReviews ?? {};
  const whyHotLabel = options?.whyHotLabel ?? '🔥 いま遊ぶべき理由';
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);

  const medalStyles: Record<number, { bg: string; border: string; text: string }> = {
    1: { bg: '#f59e0b', border: '#f59e0b', text: '#0f172a' },
    2: { bg: '#0284c7', border: '#0284c7', text: '#ffffff' },
    3: { bg: '#0d9488', border: '#0d9488', text: '#ffffff' },
  };

  const formatPrice = (item: GameDiscoveryItem): string => {
    if (item.steamPriceYen === 0) return '基本プレイ無料';
    if (item.steamPriceYen !== null) {
      return `${item.steamPriceYen.toLocaleString('ja-JP')}円${item.steamDiscountPercent ? `（-${item.steamDiscountPercent}%）` : ''}`;
    }
    return '価格変動あり';
  };

  const top3Html = items
    .slice(0, 3)
    .map((item, idx) => {
      const rank = idx + 1;
      const medal = medalStyles[rank] ?? { bg: '#0f172a', border: '#0284c7', text: '#ffffff' };
      const achievement = buildGameAchievementLabel(item);
      const reviewKey = item.steamAppId ? String(item.steamAppId) : item.title;
      const review = itemReviews[reviewKey] ?? itemReviews[item.title];
      const isFree = item.steamPriceYen === 0;
      const genrePills = (item.genres ?? [])
        .slice(0, 3)
        .map(
          (g) =>
            `<span style="display:inline-block;padding:2px 8px;margin:0 4px 4px 0;background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;border-radius:999px;font-size:10.5px;font-weight:700;">${escapeHtml(g)}</span>`,
        )
        .join('');

      const heroImg = item.capsuleImage
        ? `<a href="${escapeHtml(item.storeUrl ?? '#')}" target="_blank" rel="noopener noreferrer" style="display:block;margin:8px 0 12px 0;border-radius:10px;overflow:hidden;border:1px solid #cbd5e1;background:#0f172a;"><img src="${escapeHtml(item.capsuleImage)}" alt="${escapeHtml(item.title)}" width="460" height="215" loading="lazy" style="display:block;width:100%;height:auto;max-height:240px;object-fit:cover;" /></a>`
        : '';

      const specBits: string[] = [formatPrice(item)];
      if (item.steamPositiveRatioPct !== null) {
        specBits.push(
          `好評率 ${item.steamPositiveRatioPct}%（${(item.steamTotalReviews ?? 0).toLocaleString('ja-JP')}件）`,
        );
      }
      if (item.steamCurrentPlayers !== null && item.steamCurrentPlayers > 0) {
        specBits.push(`同接 ${item.steamCurrentPlayers.toLocaleString('ja-JP')}人`);
      }

      const summaryText = review?.summary ?? item.shortDescription ?? `注目タイトル『${item.title}』。`;
      const whyHotText = review?.whyHot ?? achievement;
      const recText = review?.recommendedFor ?? '';

      const paidLinks =
        !isFree && (showAmazon || showYahoo)
          ? `<span style="font-size:11px;color:#64748b;margin-left:auto;">[PR] パッケージ・関連: ${[
              showAmazon
                ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(`${item.title} ゲーム`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#92400e;font-weight:700;text-decoration:none;">Amazon</a>`
                : '',
              showYahoo
                ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(`${item.title} ゲーム`)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#b91c1c;font-weight:700;text-decoration:none;">Yahoo!</a>`
                : '',
            ]
              .filter(Boolean)
              .join(' / ')}</span>`
          : '';

      return `<article data-ranking-tier="top3" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem" style="margin:0 0 18px 0;padding:18px;background:#ffffff;border:1px solid #cbd5e1;border-top:4px solid ${medal.border};border-radius:12px;box-shadow:0 4px 14px rgba(15,23,42,0.06);"><meta itemprop="position" content="${rank}" /><meta itemprop="name" content="${escapeHtml(item.title)}" />
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="display:inline-block;padding:3px 10px;border-radius:6px;background:${medal.bg};color:${medal.text};font-size:13px;font-weight:900;">${rank}位</span>
            <h3 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;line-height:1.35;">${escapeHtml(item.title)}</h3>
          </div>
          <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd;font-size:11px;font-weight:800;">${escapeHtml(achievement)}</span>
        </div>
        ${genrePills ? `<div style="margin-bottom:6px;">${genrePills}</div>` : ''}
        ${heroImg}
        <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:10px;padding:6px 10px;background:#f1f5f9;border-radius:6px;">${escapeHtml(specBits.join(' ／ '))}</div>
        <div data-editorial-review="1" style="font-size:13.5px;line-height:1.75;color:#1e293b;">
          <div style="margin-bottom:8px;"><strong style="color:#0f172a;">🎮 どんなゲーム？</strong><br />${escapeHtml(summaryText)}</div>
          <div style="margin-bottom:8px;padding:8px 11px;background:#f8fafc;border-left:3px solid ${medal.border};border-radius:6px;font-size:13px;color:#334155;"><strong>${escapeHtml(whyHotLabel)}：</strong>${escapeHtml(whyHotText)}</div>
          ${recText ? `<div style="font-size:12px;color:#0369a1;font-weight:700;">🎯 おすすめ：${escapeHtml(recText)}</div>` : ''}
        </div>
        <div style="margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          ${item.storeUrl ? `<a href="${escapeHtml(item.storeUrl)}" target="_blank" rel="noopener noreferrer" style="padding:6px 14px;background:#0284c7;color:#ffffff;border-radius:6px;font-size:12px;font-weight:800;text-decoration:none;">Steam公式ストアを見る →</a>` : ''}
          ${paidLinks}
        </div>
      </article>`;
    })
    .join('');

  const subItems = items.slice(3, 10);
  const subHeadingText = options?.subHeading ?? `4位〜${items.length}位 スピードチェック一覧`;
  const subHtml =
    subItems.length > 0
      ? `<section data-ranking-tier="sub" style="margin:24px 0 8px 0;">
          <h2 style="margin:0 0 12px 0;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:4px solid #0284c7;border-radius:6px;font-size:15.5px;font-weight:800;">${escapeHtml(subHeadingText)}</h2>
          ${subItems
            .map((item, sIdx) => {
              const rank = sIdx + 4;
              const isFree = item.steamPriceYen === 0;
              const reviewKey = item.steamAppId ? String(item.steamAppId) : item.title;
              const review = itemReviews[reviewKey] ?? itemReviews[item.title];
              const shortSummary = (review?.summary ?? item.shortDescription ?? '').slice(0, 92);
              const badgeText = [
                formatPrice(item),
                item.steamPositiveRatioPct !== null ? `好評${item.steamPositiveRatioPct}%` : '',
              ]
                .filter(Boolean)
                .join(' / ');
              const thumb = item.capsuleImage
                ? `<a href="${escapeHtml(item.storeUrl ?? '#')}" target="_blank" rel="noopener noreferrer" style="display:block;flex-shrink:0;"><img src="${escapeHtml(item.capsuleImage)}" alt="${escapeHtml(item.title)}" width="120" height="56" loading="lazy" style="width:116px;height:54px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;display:block;background:#0f172a;" /></a>`
                : '';
              const paidLinks =
                !isFree && (showAmazon || showYahoo)
                  ? ` <span style="font-size:10.5px;color:#64748b;white-space:nowrap;">[PR: ${[
                      showAmazon
                        ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(`${item.title} ゲーム`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#92400e;font-weight:700;text-decoration:none;">Amazon</a>`
                        : '',
                      showYahoo
                        ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(`${item.title} ゲーム`)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#b91c1c;font-weight:700;text-decoration:none;">Yahoo!</a>`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' / ')}]</span>`
                  : '';
              return `<div itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem" style="display:flex;gap:11px;align-items:flex-start;padding:11px 13px;margin:0 0 9px 0;background:#ffffff;border:1px solid #e2e8f0;border-left:3px solid #0284c7;border-radius:8px;flex-wrap:wrap;"><meta itemprop="position" content="${rank}" /><meta itemprop="name" content="${escapeHtml(item.title)}" />
                ${thumb}
                <div style="flex:1;min-width:190px;">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
                    <div style="font-size:14px;font-weight:900;color:#0f172a;">
                      <span style="display:inline-block;padding:1px 7px;margin-right:6px;border-radius:4px;background:#0f172a;color:#f8fafc;font-size:11px;">${rank}位</span>${escapeHtml(item.title)}
                    </div>
                    <span style="font-size:11px;color:#0369a1;font-weight:700;">${escapeHtml(badgeText)}</span>
                  </div>
                  <div style="font-size:12px;line-height:1.6;color:#334155;">${escapeHtml(shortSummary)} ${item.storeUrl ? `<a href="${escapeHtml(item.storeUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;color:#0284c7;font-weight:700;text-decoration:none;white-space:nowrap;">Steam公式 →</a>` : ''}${paidLinks}</div>
                </div>
              </div>`;
            })
            .join('')}
        </section>`
      : '';

  const mainHeadingText = options?.sectionHeading ?? '今週のTOP3 徹底ピックアップ';
  return `<section id="sec-popular" itemscope itemtype="https://schema.org/ItemList" style="margin:8px 0 12px 0;"><meta itemprop="name" content="${escapeHtml(mainHeadingText)}" />
    <h2 style="margin:14px 0 14px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:6px;font-size:17px;font-weight:800;">${escapeHtml(mainHeadingText)}</h2>
    ${top3Html}
    ${subHtml}
  </section>`;
}

export interface BroadcastGuideCardInput {
  normalizedTitle: string;
  displayTitle: string;
  slots: SyoboiBroadcastItem[];
  officialSiteUrl?: string | null;
  genres?: string[];
  episodeInfo?: string;
  jaSummary?: string | null;
  review?: EditorialItemReview | null;
  imageUrl?: string;
  yahooUrl?: string;
  pv?: OfficialVideoEmbedItem | null;
}

const UNSAFE_OR_UNMONETIZED_URL_PATTERN =
  /video\.unext\.jp|animestore\.docomo\.ne\.jp|tv\.dmm\.com\/vod\/|amazon\.co\.jp\/Prime-Video\/|search\.rakuten\.co\.jp|animeanime\.jp|natalie\.mu|gigazine\.net|news\.google\.com/i;

function isSafeOfficialAnimeUrl(url?: string | null): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  return !UNSAFE_OR_UNMONETIZED_URL_PATTERN.test(trimmed);
}

const ABEMA_CHANNEL_PATTERN =
  /abema|アニメlive|異世界ファンタジー|ラブコメアニメ|日常青春アニメ|なつかしアニメ|深夜アニメ|アニメspecial/i;

const VERIFIED_ABEMA_CHANNEL_URLS: Readonly<Record<string, string>> = {
  Abemaアニメ: 'https://abema.tv/now-on-air/abema-anime',
  Abemaアニメ2: 'https://abema.tv/now-on-air/abema-anime-2',
  Abemaアニメ3: 'https://abema.tv/now-on-air/abema-anime-3',
  アニメLIVE: 'https://abema.tv/now-on-air/anime-live',
  アニメLIVE3: 'https://abema.tv/now-on-air/anime-live3',
  異世界ファンタジー: 'https://abema.tv/now-on-air/isekai-anime',
  ラブコメアニメ: 'https://abema.tv/now-on-air/lovecomedy-anime',
};

export function resolveAbemaBroadcastLinks(
  channelName: string,
  animeTitle: string,
): { channelUrl: string; isDirectChannel: boolean; searchUrl: string } | null {
  const ch = String(channelName ?? '').trim();
  if (!ch || !ABEMA_CHANNEL_PATTERN.test(ch)) return null;
  const direct = VERIFIED_ABEMA_CHANNEL_URLS[ch];
  const cleanTitle = cleanTitleForAffiliateQuery(animeTitle);
  return {
    channelUrl: direct ?? 'https://abema.tv/timetable',
    isDirectChannel: Boolean(direct),
    searchUrl: `https://abema.tv/search?q=${encodeURIComponent(cleanTitle)}`,
  };
}

function renderBroadcastFlagBadge(flagLabel?: string): string {
  if (!flagLabel) return '';
  const colorMap: Record<string, string> = {
    新番組: 'background:#dcfce7;color:#166534;border:1px solid #86efac;',
    最終回: 'background:#ffe4e6;color:#9f1239;border:1px solid #fda4af;',
    注意: 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;',
  };
  const style = colorMap[flagLabel] ?? 'background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;';
  return `<span style="display:inline-block;padding:1px 6px;margin-left:5px;border-radius:4px;font-size:10px;font-weight:800;white-space:nowrap;${style}">${escapeHtml(flagLabel)}</span>`;
}

export function renderBroadcastGuideShowcase(
  scheduleItems: SyoboiBroadcastItem[],
  cards: BroadcastGuideCardInput[],
  config: AffiliateConfig,
  options?: { asOfDateJst?: string },
): string {
  if (scheduleItems.length === 0) {
    return `<p style="padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;color:#475569;font-size:13px;">直近の放送予定キャッシュを取得中です。</p>`;
  }

  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const asOfLabel = options?.asOfDateJst ?? '最新';
  const tdC = 'padding:6px 8px;font-size:11.5px;color:#334155;white-space:nowrap;';

  const tableRows = scheduleItems
    .map((item) => {
      const timeLabel = formatSyoboiStartJst(item.startAtIso);
      const cleanTitle = cleanTitleForAffiliateQuery(item.title);
      const primeUrl = buildAffiliatePrimeVideoUrl(cleanTitle, config);
      const abema = resolveAbemaBroadcastLinks(item.channelName, item.title);
      const epText = item.episodeNumber ? ` <span style="font-size:11px;color:#475569;font-weight:700;">#${escapeHtml(item.episodeNumber)}</span>` : '';
      const flagBadge = renderBroadcastFlagBadge(item.flagLabel);
      const chHtml = abema
        ? `<a href="${escapeHtml(abema.channelUrl)}" target="_blank" rel="noopener noreferrer" style="color:#047857;font-weight:800;text-decoration:underline;text-decoration-color:#6ee7b7;">${escapeHtml(item.channelName)} ↗</a>`
        : escapeHtml(item.channelName);
      const titleHtml = isSafeOfficialAnimeUrl(item.url)
        ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" style="color:#0f172a;text-decoration:underline;text-decoration-color:#93c5fd;text-underline-offset:2px;font-weight:800;">${escapeHtml(item.title)}</a> <span style="display:inline-block;padding:0 5px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:4px;font-size:9.5px;font-weight:800;white-space:nowrap;">公式↗</span>`
        : `<span style="color:#0f172a;font-weight:800;">${escapeHtml(item.title)}</span>`;
      const abemaBtn = abema
        ? `<a href="${escapeHtml(abema.searchUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:3px 7px;margin-right:4px;background:#059669;color:#ffffff;border-radius:4px;font-size:10px;font-weight:800;text-decoration:none;">▶ ABEMA</a>`
        : '';
      return `<tr style="border-bottom:1px solid #e2e8f0;"><td style="${tdC}">${escapeHtml(timeLabel)}</td><td style="padding:6px 8px;font-size:11.5px;color:#475569;white-space:nowrap;">${chHtml}</td><td style="padding:6px 8px;font-size:12px;line-height:1.45;">${titleHtml}${epText}${flagBadge}</td><td style="padding:6px 8px;text-align:center;white-space:nowrap;">${abemaBtn}<a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:3px 7px;background:#0284c7;color:#ffffff;border-radius:4px;font-size:10px;font-weight:800;text-decoration:none;">▶ Prime</a></td></tr>`;
    })
    .join('');

  const scheduleBlock = `<section id="sec-broadcast" data-broadcast-schedule-main="1" style="margin:6px 0 22px 0;">
    <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #0284c7;border-radius:6px;font-size:16.5px;font-weight:800;">直近の国内TV・配信放送スケジュール（ABEMA・公式リンク付き）</h2>
    <div style="margin:0 0 12px 0;padding:10px 13px;background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #0284c7;border-radius:8px;font-size:12px;line-height:1.65;color:#334155;">再放送・特番を除いた直近の放送予定 ${scheduleItems.length} 枠（${escapeHtml(asOfLabel)}時点）です。<strong>ABEMA放送枠</strong>は放送局名からチャンネル／番組表ページへ、<strong>「▶ ABEMA」</strong>からABEMA内の作品検索ページへ飛べます。<strong>番組タイトル</strong>から各アニメ公式サイトへ、<strong>「▶ Prime」</strong>で Amazon Prime Video の配信確認ができます。</div>
    <div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px;"><table style="width:100%;border-collapse:collapse;background:#ffffff;min-width:600px;"><thead><tr style="background:#0f172a;color:#f8fafc;text-align:left;"><th style="padding:7px 8px;font-size:11px;white-space:nowrap;">放送日時(JST)</th><th style="padding:7px 8px;font-size:11px;white-space:nowrap;">放送局・配信枠</th><th style="padding:7px 8px;font-size:11px;">番組タイトル（公式サイトリンク）</th><th style="padding:7px 8px;font-size:11px;text-align:center;white-space:nowrap;">配信確認</th></tr></thead><tbody>${tableRows}</tbody></table></div>
  </section>`;

  const cardsHtml = cards
    .map((card, idx) => {
      const cleanTitle = cleanTitleForAffiliateQuery(card.displayTitle);
      const primeUrl = buildAffiliatePrimeVideoUrl(cleanTitle, config);
      const kw = `${cleanTitle} 原作`;
      let cardAbemaSearchUrl: string | null = null;
      const slotPills = card.slots
        .slice(0, 3)
        .map((s) => {
          const ep = s.episodeNumber ? ` #${s.episodeNumber}` : '';
          const flag = s.flagLabel ? ` [${s.flagLabel}]` : '';
          const abemaSlot = resolveAbemaBroadcastLinks(s.channelName, card.displayTitle);
          if (abemaSlot && !cardAbemaSearchUrl) {
            cardAbemaSearchUrl = abemaSlot.searchUrl;
          }
          const label = `${formatSyoboiStartJst(s.startAtIso)} ${s.channelName}${ep}${flag}`;
          if (abemaSlot) {
            return `<a href="${escapeHtml(abemaSlot.channelUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:2px 7px;margin:0 4px 4px 0;background:#ecfdf5;color:#065f46;border:1px solid #6ee7b7;border-radius:4px;font-size:10.5px;font-weight:700;text-decoration:none;">${escapeHtml(label)} ↗</a>`;
          }
          return `<span style="display:inline-block;padding:2px 7px;margin:0 4px 4px 0;background:#f1f5f9;color:#1e293b;border:1px solid #cbd5e1;border-radius:4px;font-size:10.5px;font-weight:700;">${escapeHtml(label)}</span>`;
        })
        .join('');
      const abemaCardBtn = cardAbemaSearchUrl
        ? `<a href="${escapeHtml(cardAbemaSearchUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:5px 11px;background:#059669;color:#ffffff;border-radius:5px;font-weight:800;text-decoration:none;">▶ ABEMAで放送・配信を見る ↗</a>`
        : '';
      const genrePills = (card.genres ?? [])
        .slice(0, 3)
        .map(
          (g) =>
            `<span style="display:inline-block;padding:1px 7px;margin:0 4px 4px 0;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;border-radius:999px;font-size:10px;font-weight:700;">${escapeHtml(g)}</span>`,
        )
        .join('');
      const epPill = card.episodeInfo
        ? `<span style="display:inline-block;padding:1px 7px;margin:0 4px 4px 0;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:999px;font-size:10px;font-weight:700;">${escapeHtml(card.episodeInfo)}</span>`
        : '';
      const rawDesc = (card.review?.summary ?? card.jaSummary ?? '').trim();
      const descText =
        rawDesc.length > 130
          ? `${rawDesc.slice(0, 129)}…`
          : rawDesc || `直近の放送・配信枠で視聴できる注目アニメ『${card.displayTitle}』。下の公式リンクやPVから作品の雰囲気をチェックできます。`;
      const imgHref = card.yahooUrl
        ? wrapYahooAffiliateUrl(card.yahooUrl, config)
        : isSafeOfficialAnimeUrl(card.officialSiteUrl)
          ? card.officialSiteUrl
          : primeUrl;
      const miniImg = card.imageUrl
        ? `<a href="${escapeHtml(imgHref)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;flex-shrink:0;"><img src="${escapeHtml(card.imageUrl)}" alt="${escapeHtml(card.displayTitle)}" width="56" height="76" loading="lazy" style="width:54px;height:74px;object-fit:contain;border-radius:6px;border:1px solid #e2e8f0;background:#ffffff;" /></a>`
        : '';
      const officialBtn = isSafeOfficialAnimeUrl(card.officialSiteUrl)
        ? `<a href="${escapeHtml(card.officialSiteUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:5px 10px;background:#eef2ff;color:#1d4ed8;border:1px solid #93c5fd;border-radius:5px;font-size:11px;font-weight:800;text-decoration:none;">🌐 公式サイトを見る ↗</a>`
        : '';
      const secondaryAff = [
        showAmazon
          ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(kw, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#92400e;font-weight:700;text-decoration:none;">Amazon</a>`
          : '',
        showYahoo
          ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(kw)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#b91c1c;font-weight:700;text-decoration:none;">Yahoo!</a>`
          : '',
      ]
        .filter(Boolean)
        .join(' / ');
      const pvHtml = card.pv ? renderCollapsibleYoutubeEmbed(card.pv) : '';

      return `<article data-broadcast-guide-card="1" style="margin:0 0 12px 0;padding:12px 14px;background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid #0284c7;border-radius:9px;">
        <div style="display:flex;gap:11px;align-items:flex-start;">
          ${miniImg}
          <div style="flex:1;min-width:190px;">
            <div style="font-size:14.5px;font-weight:900;color:#0f172a;margin-bottom:5px;line-height:1.4;"><span style="display:inline-block;padding:1px 6px;margin-right:6px;border-radius:4px;background:#0284c7;color:#ffffff;font-size:10.5px;">${idx + 1}</span>${escapeHtml(card.displayTitle)}</div>
            <div style="margin-bottom:4px;">${slotPills}</div>
            ${genrePills || epPill ? `<div style="margin-bottom:5px;">${genrePills}${epPill}</div>` : ''}
            <div style="font-size:12.5px;line-height:1.65;color:#334155;">${escapeHtml(descText)}</div>
          </div>
        </div>
        <div style="margin-top:9px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;">
          ${abemaCardBtn}
          ${officialBtn}
          <a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:5px 11px;background:#0284c7;color:#ffffff;border-radius:5px;font-weight:800;text-decoration:none;">▶ Amazon Prime Videoで確認 →</a>
          ${secondaryAff ? `<span style="color:#64748b;margin-left:auto;font-size:10.5px;white-space:nowrap;">[PR 原作: ${secondaryAff}]</span>` : ''}
        </div>
        ${pvHtml}
      </article>`;
    })
    .join('');

  const guideBlock = `<section id="sec-broadcast-guides" data-broadcast-guide-cards="1" style="margin:18px 0 10px 0;">
    <h2 style="margin:0 0 12px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:6px;font-size:16.5px;font-weight:800;">放送予定アニメ 1作品ずつガイド（公式リンク＆公式PV付き）</h2>
    ${cardsHtml}
  </section>`;

  return `${scheduleBlock}${guideBlock}`.replace(/>\s*\n\s*</g, '><');
}

export interface AnimeSpotlightDeepDiveViewModel {
  displayTitle: string;
  genres: string[];
  episodeInfo?: string | null;
  broadcastInfo?: string | null;
  coverImageUrl?: string | null;
  coverYahooUrl?: string | null;
  officialSiteUrl?: string | null;
  dossier?: AnimeSpotlightDossier | null;
  metricsSummaryText?: string | null;
  annictWatchersCount?: number | null;
  deepDive: SpotlightDeepDiveCommentary;
  videosToEmbed: OfficialVideoEmbedItem[];
  videoHeading: string;
  scheduleItems: SyoboiBroadcastItem[];
}

export function renderAnimeSpotlightDeepDive(
  vm: AnimeSpotlightDeepDiveViewModel,
  config: AffiliateConfig,
): string {
  const cleanTitle = cleanTitleForAffiliateQuery(vm.displayTitle);
  const primeUrl = buildAffiliatePrimeVideoUrl(cleanTitle, config);
  const abemaSearchUrl = `https://abema.tv/search?q=${encodeURIComponent(cleanTitle)}`;
  const kw = `${cleanTitle} 原作`;
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const dossier = vm.dossier ?? null;
  const safeOfficialUrl = isSafeOfficialAnimeUrl(vm.officialSiteUrl ?? dossier?.officialSiteUrl)
    ? (vm.officialSiteUrl ?? dossier?.officialSiteUrl)!
    : null;
  const safeNetflixUrl =
    dossier?.netflixUrl && /^https:\/\/www\.netflix\.com\/title\//i.test(dossier.netflixUrl)
      ? dossier.netflixUrl
      : null;

  const genrePills = vm.genres
    .slice(0, 4)
    .map(
      (g) =>
        `<span style="display:inline-block;padding:2px 9px;margin:0 5px 5px 0;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;border-radius:999px;font-size:11px;font-weight:700;">${escapeHtml(g)}</span>`,
    )
    .join('');
  const epPill = vm.episodeInfo
    ? `<span style="display:inline-block;padding:2px 9px;margin:0 5px 5px 0;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:999px;font-size:11px;font-weight:700;">${escapeHtml(vm.episodeInfo)}</span>`
    : '';

  const coverHref = vm.coverYahooUrl
    ? wrapYahooAffiliateUrl(vm.coverYahooUrl, config)
    : safeOfficialUrl ?? primeUrl;
  const coverHtml = vm.coverImageUrl
    ? `<a href="${escapeHtml(coverHref)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:block;flex-shrink:0;width:136px;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;padding:6px;text-align:center;"><img src="${escapeHtml(vm.coverImageUrl)}" alt="${escapeHtml(vm.displayTitle)}" width="124" height="170" loading="lazy" style="width:124px;height:168px;object-fit:contain;display:block;margin:0 auto;" /></a>`
    : '';

  // Block 1: Spec Table
  const specRows: Array<[string, string]> = [];
  if (dossier?.sourceMaterialLabel) specRows.push(['原作・区分', dossier.sourceMaterialLabel]);
  if (dossier?.studios?.length) specRows.push(['アニメ制作', dossier.studios.join(' ／ ')]);
  if (dossier?.mainStaff?.length) specRows.push(['主要スタッフ', dossier.mainStaff.join(' ／ ')]);
  if (vm.episodeInfo || dossier?.durationMinutes) {
    specRows.push([
      '形式・尺',
      [vm.episodeInfo, dossier?.durationMinutes ? `1話 約${dossier.durationMinutes}分` : null]
        .filter(Boolean)
        .join(' ／ '),
    ]);
  }
  if (dossier?.themeSongs?.length) {
    specRows.push([
      '主題歌',
      dossier.themeSongs
        .map((s) => `${s.type}「${s.title}」${s.artist ? ` / ${s.artist}` : ''}`)
        .join('、'),
    ]);
  }
  if (vm.metricsSummaryText) {
    specRows.push(['注目データ', vm.metricsSummaryText]);
  } else if (vm.broadcastInfo) {
    specRows.push(['直近放送', vm.broadcastInfo]);
  }

  const specTableHtml =
    specRows.length > 0
      ? `<table data-spotlight-spec-table="1" style="width:100%;border-collapse:collapse;margin-top:10px;font-size:12.5px;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;"><tbody>${specRows
          .map(
            ([label, val]) =>
              `<tr style="border-bottom:1px solid #e2e8f0;"><th style="width:104px;padding:7px 10px;text-align:left;background:#f8fafc;color:#334155;font-weight:800;white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</th><td style="padding:7px 10px;color:#0f172a;line-height:1.55;">${escapeHtml(val)}</td></tr>`,
          )
          .join('')}</tbody></table>`
      : '';

  const secondaryAff = [
    showAmazon
      ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(kw, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#92400e;font-weight:700;text-decoration:none;">Amazon</a>`
      : '',
    showYahoo
      ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(kw)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#b91c1c;font-weight:700;text-decoration:none;">Yahoo!</a>`
      : '',
  ]
    .filter(Boolean)
    .join(' / ');

  const profileBlock = `<section id="sec-profile" data-anime-feature-card="1" style="margin:6px 0 20px 0;padding:16px;background:#ffffff;border:1px solid #cbd5e1;border-top:4px solid #f43f5e;border-radius:12px;box-shadow:0 4px 12px rgba(15,23,42,0.05);">
    <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">
      ${coverHtml}
      <div style="flex:1;min-width:210px;">
        <h2 style="margin:0 0 8px 0;font-size:19px;font-weight:900;color:#0f172a;line-height:1.35;">${escapeHtml(vm.displayTitle)} 作品カルテ</h2>
        ${genrePills || epPill ? `<div style="margin-bottom:6px;">${genrePills}${epPill}</div>` : ''}
        <div style="font-size:13px;line-height:1.65;color:#334155;">${escapeHtml(vm.deepDive.leadParagraph)}</div>
      </div>
    </div>
    ${specTableHtml}
    <div style="margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9;display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:11.5px;">
      <a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:6px 12px;background:#0284c7;color:#ffffff;border-radius:6px;font-weight:800;text-decoration:none;">▶ Amazon Prime Videoで配信・詳細 →</a>
      <a href="${escapeHtml(abemaSearchUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:6px 11px;background:#059669;color:#ffffff;border-radius:6px;font-weight:800;text-decoration:none;">▶ ABEMAで放送・配信を探す ↗</a>
      ${safeOfficialUrl ? `<a href="${escapeHtml(safeOfficialUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:6px 11px;background:#eef2ff;color:#1d4ed8;border:1px solid #93c5fd;border-radius:6px;font-weight:800;text-decoration:none;">🌐 公式サイト ↗</a>` : ''}
      ${safeNetflixUrl ? `<a href="${escapeHtml(safeNetflixUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:6px 11px;background:#18181b;color:#f8fafc;border-radius:6px;font-weight:800;text-decoration:none;">Netflix ↗</a>` : ''}
      ${secondaryAff ? `<span style="font-size:10.5px;color:#64748b;margin-left:auto;">[PR 原作: ${secondaryAff}]</span>` : ''}
    </div>
  </section>`;

  // Block 2: Spoiler-Free Story Overview (raw Wikipedia academic quote intentionally omitted)
  const storyParas = vm.deepDive.storyOverview
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="margin:0 0 10px 0;font-size:14px;line-height:1.85;color:#1e293b;">${escapeHtml(p)}</p>`)
    .join('');
  const storyBlock = `<section id="sec-story" data-spotlight-story="1" style="margin:0 0 22px 0;">
    <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #f43f5e;border-radius:6px;font-size:16.5px;font-weight:800;">📖 あらすじ・物語の導入（ネタバレなし）</h2>
    <div style="padding:14px 16px;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;">${storyParas}</div>
  </section>`;

  // Block 2.5: Ordinary Viewer Reception & Honest 2-Sided Review Analysis
  const vr = dossier?.viewerReception ?? null;
  const vrAnalysis = vm.deepDive.viewerReceptionAnalysis;
  const receptionChips: Array<{ label: string; value: string; accent: string }> = [];
  if (vr && vr.scoredVotersCount >= 30 && vr.averageScore !== null) {
    receptionChips.push({
      label: '平均評価（AniList）',
      value: `${vr.averageScore}/100点`,
      accent: '#0284c7',
    });
    receptionChips.push({
      label: '有効投票数',
      value: `${vr.scoredVotersCount.toLocaleString('ja-JP')}人`,
      accent: '#4f46e5',
    });
  } else if (vr && vr.planningCount > 0) {
    receptionChips.push({
      label: '視聴予定登録',
      value: `${vr.planningCount.toLocaleString('ja-JP')}人`,
      accent: '#0284c7',
    });
  }
  if (vr && vr.completionOrContinuePct !== null && vr.dropRatePct !== null) {
    receptionChips.push({
      label: '継続・完走率',
      value: `${vr.completionOrContinuePct}%（離脱${vr.dropRatePct}%）`,
      accent: vr.dropRatePct <= 4 ? '#059669' : '#d97706',
    });
  }
  if (vm.annictWatchersCount && vm.annictWatchersCount > 0) {
    receptionChips.push({
      label: '国内視聴登録（Annict）',
      value: `${vm.annictWatchersCount.toLocaleString('ja-JP')}人`,
      accent: '#7c3aed',
    });
  }
  for (const rankText of vr?.notableRankings ?? []) {
    receptionChips.push({
      label: 'ランキング実績',
      value: rankText,
      accent: '#e11d48',
    });
  }
  const chipsHtml = receptionChips
    .map(
      (ch) =>
        `<div style="flex:1;min-width:132px;padding:8px 10px;background:#f8fafc;border:1px solid #cbd5e1;border-top:3px solid ${ch.accent};border-radius:8px;">
          <div style="font-size:10.5px;color:#64748b;font-weight:700;">${escapeHtml(ch.label)}</div>
          <div style="font-size:13.5px;color:#0f172a;font-weight:900;margin-top:2px;">${escapeHtml(ch.value)}</div>
        </div>`,
    )
    .join('');

  const hasHistogram =
    Boolean(vr) &&
    (vr?.scoredVotersCount ?? 0) >= 30 &&
    vr?.tier90To100Pct !== null &&
    vr?.tier80sPct !== null &&
    vr?.tier70sPct !== null &&
    vr?.tier60OrBelowPct !== null;

  const histogramRows = hasHistogram && vr
    ? [
        { label: '90〜100点（神作・大満足）', pct: vr.tier90To100Pct!, color: '#059669' },
        { label: '80点台（良作・好評価）', pct: vr.tier80sPct!, color: '#0284c7' },
        { label: '70点台（佳作・普通）', pct: vr.tier70sPct!, color: '#f59e0b' },
        { label: '60点以下（賛否・合わない）', pct: vr.tier60OrBelowPct!, color: '#ef4444' },
      ]
        .map(
          (row) =>
            `<div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;font-size:12px;">
              <div style="width:162px;flex-shrink:0;color:#334155;font-weight:700;">${escapeHtml(row.label)}</div>
              <div style="flex:1;height:12px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                <div style="width:${Math.max(0, Math.min(100, row.pct))}%;height:100%;background:${row.color};border-radius:999px;"></div>
              </div>
              <div style="width:46px;flex-shrink:0;text-align:right;font-weight:900;color:#0f172a;">${row.pct.toFixed(1)}%</div>
            </div>`,
        )
        .join('')
    : '';
  const histogramBlock = histogramRows
    ? `<div style="margin-top:12px;padding:12px 14px;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;">
        <div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:8px;">📈 視聴者スコア分布（AniList公開投票・計${(vr?.scoredVotersCount ?? 0).toLocaleString('ja-JP')}人）</div>
        ${histogramRows}
      </div>`
    : '';

  const tagsBlock =
    vr?.viewerTags?.length
      ? `<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <span style="font-size:11.5px;font-weight:800;color:#334155;margin-right:2px;">🏷️ 視聴者が支持した要素タグ：</span>
          ${vr.viewerTags
            .map(
              (t) =>
                `<span style="display:inline-block;padding:2px 8px;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:999px;font-size:11px;font-weight:700;">#${escapeHtml(t.label)} ${t.agreementPct}%</span>`,
            )
            .join('')}
        </div>`
      : '';

  const nicoRows = (vr?.niconicoTopEpisodes ?? [])
    .filter((ep) => /^https:\/\/www\.nicovideo\.jp\/watch\//i.test(ep.watchUrl))
    .map((ep) => {
      const epNote = vm.deepDive.episodeHighlights?.[ep.contentId];
      return `<tr style="border-bottom:1px solid #e2e8f0;">
          <td style="padding:7px 9px;font-weight:700;color:#0f172a;">${escapeHtml(ep.episodeLabel)}${epNote ? `<div style="margin-top:3px;font-size:11px;font-weight:500;line-height:1.45;color:#475569;">💡 ${escapeHtml(epNote)}</div>` : ''}</td>
          <td style="padding:7px 9px;text-align:right;white-space:nowrap;color:#334155;">${ep.viewCounter.toLocaleString('ja-JP')}回</td>
          <td style="padding:7px 9px;text-align:right;white-space:nowrap;font-weight:800;color:#e11d48;">${ep.commentCounter.toLocaleString('ja-JP')}件<span style="font-size:10.5px;color:#64748b;font-weight:600;">（${ep.commentRatioPct}%）</span></td>
          <td style="padding:7px 9px;text-align:center;white-space:nowrap;"><a href="${escapeHtml(ep.watchUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:3px 8px;background:#1e293b;color:#f8fafc;border-radius:5px;font-size:11px;font-weight:700;text-decoration:none;">視聴ページ ↗</a></td>
        </tr>`;
    })
    .join('');
  const nicoBlock = nicoRows
    ? `<div style="margin-top:12px;overflow-x:auto;">
        <div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">💬 ニコニコ公式配信で最も盛り上がった回（コメント数TOP${vr?.niconicoTopEpisodes.length ?? 0}）</div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
          <thead><tr style="background:#f1f5f9;border-bottom:1px solid #cbd5e1;color:#334155;"><th style="padding:6px 9px;text-align:left;">エピソード</th><th style="padding:6px 9px;text-align:right;white-space:nowrap;">再生数</th><th style="padding:6px 9px;text-align:right;white-space:nowrap;">コメント（率）</th><th style="padding:6px 9px;text-align:center;white-space:nowrap;">リンク</th></tr></thead>
          <tbody>${nicoRows}</tbody>
        </table>
      </div>`
    : '';

  const praisedItems = vrAnalysis.praisedPoints
    .map((p) => `<li style="margin-bottom:5px;">${escapeHtml(p)}</li>`)
    .join('');
  const divisiveItems = vrAnalysis.divisiveOrCautionPoints
    .map((p) => `<li style="margin-bottom:5px;">${escapeHtml(p)}</li>`)
    .join('');

  const receptionBlock = `<section id="sec-reception" data-spotlight-viewer-reception="1" style="margin:0 0 22px 0;">
    <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #10b981;border-radius:6px;font-size:16.5px;font-weight:800;">📊 一般視聴者のリアル評価・反応データ ＆ 本音レビュー</h2>
    <div style="padding:14px 16px;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;">
      <p style="margin:0 0 10px 0;font-size:13.5px;line-height:1.8;color:#1e293b;font-weight:600;">${escapeHtml(vrAnalysis.overallVerdict)}</p>
      ${chipsHtml ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px;">${chipsHtml}</div>` : ''}
      ${histogramBlock}
      ${tagsBlock}
      ${nicoBlock}
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
        <div style="flex:1;min-width:240px;padding:12px 14px;background:#ecfdf5;border:1px solid #a7f3d0;border-left:4px solid #10b981;border-radius:8px;">
          <div style="font-size:13px;font-weight:900;color:#065f46;margin-bottom:6px;">👍 一般視聴者から高く評価されているポイント</div>
          <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.7;color:#064e3b;">${praisedItems}</ul>
        </div>
        <div style="flex:1;min-width:240px;padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-left:4px solid #f59e0b;border-radius:8px;">
          <div style="font-size:13px;font-weight:900;color:#92400e;margin-bottom:6px;">⚖️ 好みが分かれる点・視聴前の注意点</div>
          <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.7;color:#78350f;">${divisiveItems}</ul>
        </div>
      </div>
      <div style="margin-top:10px;font-size:10.5px;line-height:1.55;color:#64748b;">※評価スコア分布・完走率はAniList公開統計、各話コメント数はニコニコ動画公式検索API、国内視聴登録数はAnnict統計の集計値です。外部レビューサイトのスクレイピング、個人感想文の無断転載、AIによる架空口コミ生成は一切行っていません。</div>
    </div>
  </section>`;

  // Block 2.2: Worldbuilding Keywords Glossary
  const glossaryCards = (vm.deepDive.worldKeywords ?? [])
    .slice(0, 4)
    .map(
      (kwItem) =>
        `<div style="flex:1;min-width:220px;padding:10px 12px;background:#f8fafc;border:1px solid #cbd5e1;border-top:3px solid #0ea5e9;border-radius:8px;">
          <div style="font-size:13px;font-weight:900;color:#0f172a;margin-bottom:4px;">${escapeHtml(kwItem.term)}</div>
          <div style="font-size:12px;line-height:1.65;color:#334155;">${escapeHtml(kwItem.description)}</div>
        </div>`,
    )
    .join('');
  const glossaryBlock = glossaryCards
    ? `<section id="sec-glossary" data-spotlight-glossary="1" style="margin:0 0 22px 0;">
        <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #0ea5e9;border-radius:6px;font-size:16.5px;font-weight:800;">🗺️ 初見でもスッと入れる！世界観・重要キーワード早見メモ</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">${glossaryCards}</div>
      </section>`
    : '';

  // Block 3: Official Video (primary inline + additional franchise PVs collapsible)
  const primaryVideo = vm.videosToEmbed[0] ?? null;
  const extraVideos = vm.videosToEmbed.slice(1, 3);
  const primaryVideoHtml = primaryVideo
    ? primaryVideo.platform === 'youtube'
      ? renderYoutubeOfficialEmbed(primaryVideo.id, primaryVideo.title, primaryVideo.channelName)
      : renderNiconicoOfficialEmbed(primaryVideo.id, primaryVideo.title)
    : '';
  const extraVideosHtml = extraVideos
    .filter((v) => v.platform === 'youtube')
    .map((v) => renderCollapsibleYoutubeEmbed(v))
    .join('');
  const videoBlock = primaryVideoHtml
    ? `<section id="sec-video" data-spotlight-videos="1" style="margin:0 0 22px 0;">
        <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #ef4444;border-radius:6px;font-size:16.5px;font-weight:800;">${escapeHtml(vm.videoHeading)}</h2>
        ${primaryVideoHtml}
        ${extraVideosHtml}
      </section>`
    : '';

  // Block 4: Main Characters & Voice Actors
  const charCards = (dossier?.characters ?? [])
    .slice(0, 6)
    .map((c) => {
      const roleBadge =
        c.role === 'MAIN'
          ? `<span style="display:inline-block;padding:1px 6px;margin-left:6px;background:#ffe4e6;color:#9f1239;border-radius:4px;font-size:9.5px;font-weight:800;">主要</span>`
          : '';
      const vaBadge = c.voiceActor
        ? `<span style="display:inline-block;padding:1px 7px;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:999px;font-size:10.5px;font-weight:700;">CV: ${escapeHtml(c.voiceActor)}</span>`
        : '';
      const readingText = c.reading ? ` <span style="font-size:10.5px;color:#64748b;font-weight:600;">（${escapeHtml(c.reading)}）</span>` : '';
      const resolvedDesc =
        c.description ??
        vm.deepDive.characterBlurbs?.[c.name] ??
        (c.role === 'MAIN' ? '物語の中心を担う主要キャラクター。' : null);
      return `<div style="padding:10px 12px;background:#ffffff;border:1px solid #e2e8f0;border-left:3px solid ${c.role === 'MAIN' ? '#f43f5e' : '#6366f1'};border-radius:8px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
          <div style="font-size:13.5px;font-weight:900;color:#0f172a;">${escapeHtml(c.name)}${readingText}${roleBadge}</div>
          ${vaBadge}
        </div>
        ${resolvedDesc ? `<div style="font-size:12.5px;line-height:1.65;color:#334155;">${escapeHtml(resolvedDesc)}</div>` : ''}
      </div>`;
    })
    .join('');
  const charBlock = charCards
    ? `<section id="sec-characters" data-spotlight-characters="1" style="margin:0 0 22px 0;">
        <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #6366f1;border-radius:6px;font-size:16.5px;font-weight:800;">👥 主要キャラクター ＆ 声優（CV）ガイド</h2>
        ${charCards}
        <div style="margin-top:8px;padding:10px 13px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12.5px;line-height:1.7;color:#334155;">${escapeHtml(vm.deepDive.characterFocus)}</div>
      </section>`
    : '';

  // Block 5: 3 Deep Highlight Points
  const pointsHtml = vm.deepDive.deepPoints
    .map(
      (pt, i) =>
        `<div style="margin:0 0 11px 0;padding:13px 15px;background:#fff1f2;border:1px solid #fecdd3;border-left:4px solid #f43f5e;border-radius:9px;">
          <div style="font-size:14px;font-weight:900;color:#9f1239;margin-bottom:5px;">POINT ${i + 1}｜${escapeHtml(pt.heading)}</div>
          <div style="font-size:13.5px;line-height:1.8;color:#1e293b;">${escapeHtml(pt.body)}</div>
        </div>`,
    )
    .join('');
  const pointsBlock = `<section id="sec-points" data-spotlight-deep-points="1" style="margin:0 0 22px 0;">
    <h2 style="margin:0 0 12px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:6px;font-size:16.5px;font-weight:800;">✨ 『${escapeHtml(vm.displayTitle)}』が刺さる3つの見どころ深掘り</h2>
    ${pointsHtml}
  </section>`;

  // Block 5.5: Behind-the-Scenes Production Trivia
  const prodItems = (vm.deepDive.productionHighlights ?? [])
    .slice(0, 3)
    .map(
      (fact) =>
        `<li style="margin-bottom:7px;font-size:13px;line-height:1.75;color:#1e293b;">${escapeHtml(fact)}</li>`,
    )
    .join('');
  const productionBlock = prodItems
    ? `<section id="sec-production" data-spotlight-production="1" style="margin:0 0 22px 0;">
        <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #6366f1;border-radius:6px;font-size:16.5px;font-weight:800;">🎥 知るともっと面白い！制作秘話・演出＆キャストのこだわり</h2>
        <div style="padding:13px 16px;background:#eef2ff;border:1px solid #c7d2fe;border-left:4px solid #6366f1;border-radius:10px;">
          <ul style="margin:0;padding-left:18px;">${prodItems}</ul>
        </div>
      </section>`
    : '';

  // Block 6: Watch Order, Audience & Schedule
  const relHtml = dossier?.seriesRelations?.length
    ? `<div style="margin-top:10px;padding:10px 13px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;">
        <div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">🗺️ シリーズ関連作・視聴順メモ</div>
        <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.7;color:#334155;">
          ${dossier.seriesRelations
            .map(
              (r) =>
                `<li><strong style="color:#0f172a;">[${escapeHtml(r.relationType)}]</strong> ${escapeHtml(r.title)}${r.seasonYear ? `（${r.seasonYear}年` : ''}${r.episodes ? `${r.seasonYear ? '・' : '（'}全${r.episodes}話` : ''}${r.seasonYear || r.episodes ? '）' : ''}</li>`,
            )
            .join('')}
        </ul>
      </div>`
    : '';
  const scheduleHtml =
    vm.scheduleItems.length > 0
      ? `<div style="margin-top:12px;"><div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:6px;">📺 直近のTV・ABEMA放送スケジュール</div>${renderBroadcastScheduleTable(vm.scheduleItems, 4, config, { showRowAffiliates: false })}</div>`
      : '';

  const watchGuideBlock = `<section id="sec-watch-guide" data-spotlight-watch-guide="1" style="margin:0 0 22px 0;">
    <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #0284c7;border-radius:6px;font-size:16.5px;font-weight:800;">🧭 どこから観る？視聴ガイド ＆ おすすめな人</h2>
    <div style="padding:13px 15px;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;">
      <div style="margin-bottom:8px;padding:7px 11px;background:#eef2ff;border-left:3px solid #4338ca;border-radius:6px;font-size:13px;color:#1e293b;"><strong style="color:#3730a3;">🎯 こんな人に特におすすめ：</strong>${escapeHtml(vm.deepDive.recommendedAudience)}</div>
      <div style="font-size:13px;line-height:1.75;color:#334155;">${escapeHtml(vm.deepDive.watchingGuide)}</div>
      ${relHtml}
      ${scheduleHtml}
    </div>
  </section>`;

  // Block 7: Original Source Material & Adaptation Guide
  const sg = vm.deepDive.sourceGuide;
  const sourceAffBtns = [
    showAmazon
      ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(kw, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:6px 12px;background:#d97706;color:#ffffff;border-radius:6px;font-size:12px;font-weight:800;text-decoration:none;">Amazonで原作を探す →</a>`
      : '',
    showYahoo
      ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(kw)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:6px 12px;background:#dc2626;color:#ffffff;border-radius:6px;font-size:12px;font-weight:800;text-decoration:none;">Yahoo!ショッピングで原作を探す →</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const sourceGuideBlock = `<section id="sec-source-guide" data-spotlight-source-guide="1" style="margin:0 0 22px 0;">
    <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #d97706;border-radius:6px;font-size:16.5px;font-weight:800;">📚 アニメの続き・原作はどこから？小説＆コミカライズ選び方ガイド</h2>
    <div style="padding:13px 15px;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;">
      <div style="margin-bottom:10px;padding:10px 12px;background:#fffbeb;border:1px solid #fde68a;border-left:3px solid #d97706;border-radius:7px;">
        <div style="font-size:12.5px;font-weight:900;color:#92400e;margin-bottom:3px;">📖 原作の読み始め・アニメとの対応目安</div>
        <div style="font-size:12.5px;line-height:1.7;color:#451a03;">${escapeHtml(sg.continuationHint)}</div>
      </div>
      <div style="padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-left:3px solid #475569;border-radius:7px;">
        <div style="font-size:12.5px;font-weight:900;color:#0f172a;margin-bottom:3px;">🔄 小説版・コミカライズ版・関連作の違いと特徴</div>
        <div style="font-size:12.5px;line-height:1.7;color:#334155;">${escapeHtml(sg.versionDifferences)}</div>
      </div>
      ${sourceAffBtns ? `<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">${sourceAffBtns}<span style="font-size:10.5px;color:#64748b;">[PR]</span></div>` : ''}
    </div>
  </section>`;

  return `${profileBlock}${storyBlock}${glossaryBlock}${receptionBlock}${videoBlock}${charBlock}${pointsBlock}${productionBlock}${watchGuideBlock}${sourceGuideBlock}`.replace(
    />\s*\n\s*</g,
    '><',
  );
}

export function renderSpotlightFanRecommendations(
  workTitle: string,
  recommendations: AnimeFanRecommendationEntry[],
  reasons: Record<string, string> | undefined,
  config: AffiliateConfig,
): string {
  if (!Array.isArray(recommendations) || recommendations.length === 0) return '';
  const cards = recommendations
    .slice(0, 4)
    .map((rec, idx) => {
      const primeHref = buildAffiliatePrimeVideoUrl(cleanTitleForAffiliateQuery(rec.title), config);
      const abemaHref = `https://abema.tv/search?q=${encodeURIComponent(cleanTitleForAffiliateQuery(rec.title))}`;
      const reason =
        reasons?.[rec.title] ??
        `視聴者類似投票で+${rec.votes}票を集めている、作風の傾向が近いおすすめ作品です。`;
      return `<div style="margin-bottom:10px;padding:12px 14px;background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid #059669;border-radius:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
          <div style="font-size:14.5px;font-weight:900;color:#0f172a;">${idx + 1}位：『${escapeHtml(rec.title)}』${rec.seasonYear ? `<span style="font-size:11.5px;font-weight:600;color:#64748b;margin-left:6px;">(${rec.seasonYear}年)</span>` : ''}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <span style="display:inline-block;padding:2px 7px;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;border-radius:999px;font-size:10.5px;font-weight:800;">👍 類似投票 +${rec.votes}票</span>
            ${rec.averageScore ? `<span style="display:inline-block;padding:2px 7px;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:999px;font-size:10.5px;font-weight:800;">評価 ${rec.averageScore}/100点</span>` : ''}
          </div>
        </div>
        <div style="font-size:12.5px;line-height:1.65;color:#334155;margin-bottom:8px;">${escapeHtml(reason)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="${escapeHtml(primeHref)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:5px 10px;background:#0284c7;color:#ffffff;border-radius:6px;font-size:11.5px;font-weight:800;text-decoration:none;">▶ Amazon Prime Videoで探す →</a>
          <a href="${escapeHtml(abemaHref)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:5px 10px;background:#059669;color:#ffffff;border-radius:6px;font-size:11.5px;font-weight:800;text-decoration:none;">▶ ABEMAで探す ↗</a>
        </div>
      </div>`;
    })
    .join('');

  return `<section id="sec-more" data-spotlight-fan-recommendations="1" style="margin:20px 0 22px 0;">
    <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #10b981;border-radius:6px;font-size:16.5px;font-weight:800;">🤝 『${escapeHtml(workTitle)}』が好きな人におすすめの類似アニメTOP${Math.min(4, recommendations.length)}</h2>
    <div style="font-size:11.5px;color:#64748b;margin:-4px 0 10px 2px;">※AniList公開「おすすめ類似作品」の一般視聴者投票数（upvote）順で集計しています。</div>
    ${cards}
  </section>`.replace(/>\s*\n\s*</g, '><');
}

export interface AnimeNewsWeekendShowcaseViewModel {
  asOfDateJst: string;
  nextSeasonLabelJa: string;
  clusteredTopics: ClusteredAnimeNewsTopic[];
  recentPvs: YoutubePvCacheEntry[];
  nextSeasonWorks: AniListNextSeasonItem[];
  newsTopicMedia?: Record<string, AnimeNewsTopicMediaEntry>;
  digest: AnimeNewsDigestCommentary;
}

function formatShortMmDd(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const jst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  const mm = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(jst.getUTCDate()).padStart(2, '0');
  return `${mm}/${dd}`;
}

function normNewsMediaKey(raw: string): string {
  return String(raw ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000#＃【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_~〜～]/g, '')
    .trim();
}

const NEWS_MEDIA_GENERIC_STEMS = new Set([
  'ガンダム',
  '機動戦士',
  'ポケモン',
  'ポケット',
  'ワンピー',
  'ドラゴン',
  'プリキュ',
  '異世界',
  '転生し',
  '魔術師',
]);

function findMatchingNewsMedia(
  topic: ClusteredAnimeNewsTopic,
  newsTopicMedia: Record<string, AnimeNewsTopicMediaEntry>,
  recentPvs: YoutubePvCacheEntry[],
): AnimeNewsTopicMediaEntry | null {
  const candidates = [topic.searchKeyword, topic.representativeHeadline];
  const entries = Object.values(newsTopicMedia);
  if (topic.searchKeyword && newsTopicMedia[topic.searchKeyword]) {
    const direct = newsTopicMedia[topic.searchKeyword];
    if (direct.videoId || direct.officialSiteUrl) return direct;
  }
  const kwNorm = normNewsMediaKey(topic.searchKeyword);
  const headNorm = normNewsMediaKey(topic.representativeHeadline);
  const asciiTokens = kwNorm.match(/[a-z0-9]{4,}/g) ?? [];
  for (const e of entries) {
    if (!e.videoId && !e.officialSiteUrl) continue;
    const ek = normNewsMediaKey(e.keyword);
    const em = normNewsMediaKey(e.matchedNativeTitle ?? '');
    if (asciiTokens.length > 0 && ek !== kwNorm) {
      const hasToken = asciiTokens.some((tok) => ek.includes(tok) || em.includes(tok));
      if (!hasToken) continue;
    }
    if (kwNorm.length >= 3 && (ek === kwNorm || (ek.length >= 4 && kwNorm.includes(ek)) || (kwNorm.length >= 4 && ek.includes(kwNorm)))) {
      return e;
    }
    if (em.length >= 3 && ((kwNorm.length >= 3 && (em.includes(kwNorm) || kwNorm.includes(em))) || headNorm.includes(em))) {
      return e;
    }
    // Shared 4-char non-generic franchise stem (e.g. 超かぐやメシ vs 超かぐや姫)
    if (kwNorm.length >= 4 && ek.length >= 4) {
      for (let i = 0; i <= kwNorm.length - 4; i += 1) {
        const stem = kwNorm.slice(i, i + 4);
        if (NEWS_MEDIA_GENERIC_STEMS.has(stem)) continue;
        if (ek.includes(stem) || em.includes(stem)) {
          return e;
        }
      }
    }
  }
  // Fallback to matching verified YouTube PV in recentPvs
  for (const pv of recentPvs) {
    const pm = normNewsMediaKey(pv.matchedTitle ?? '');
    if (pm.length >= 3 && (candidates.some((c) => normNewsMediaKey(c).includes(pm)) || (kwNorm.length >= 3 && pm.includes(kwNorm)))) {
      return {
        keyword: topic.searchKeyword,
        matchedNativeTitle: pv.matchedTitle ?? null,
        videoId: pv.videoId,
        videoTitle: pv.title,
        channelName: pv.channelTitle,
        fetchedAt: pv.fetchedAt,
      };
    }
  }
  return null;
}

export function renderAnimeNewsWeekendShowcase(
  vm: AnimeNewsWeekendShowcaseViewModel,
  config: AffiliateConfig,
): string {
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const newsMediaMap = vm.newsTopicMedia ?? {};

  // Block 1: Clustered Breaking News Topics with embedded official YouTube PVs (ZERO third-party news URLs!)
  const topicByKey = new Map(vm.digest.topics.map((t) => [t.topicKey, t]));
  const usedNewsVideoIds = new Set<string>();
  let inlineNewsEmbeds = 0;
  const topicCards = vm.clusteredTopics
    .map((ct, idx) => {
      const comment = topicByKey.get(ct.topicKey) ?? vm.digest.topics[idx];
      const headline = comment?.headline ?? ct.representativeHeadline;
      const whatHappened = comment?.whatHappened ?? ct.representativeHeadline;
      const whyItMatters = comment?.whyItMatters ?? '';
      const dateStr = formatShortMmDd(ct.latestPublishedAt);
      const kw = cleanTitleForAffiliateQuery(
        extractBaseSeriesTitle(ct.searchKeyword || headline.slice(0, 18)),
      );
      const media = findMatchingNewsMedia(ct, newsMediaMap, vm.recentPvs);
      const validVidId =
        media?.videoId && /^[A-Za-z0-9_-]{11}$/.test(media.videoId) && !usedNewsVideoIds.has(media.videoId)
          ? media.videoId
          : null;
      if (validVidId) usedNewsVideoIds.add(validVidId);

      let videoHtml = '';
      if (validVidId) {
        const vTitle = media?.videoTitle || `${media?.matchedNativeTitle || kw} 公式PV`;
        const vCh = media?.channelName || '公式YouTube';
        if (inlineNewsEmbeds < 3) {
          videoHtml = renderYoutubeOfficialEmbed(validVidId, vTitle, vCh);
          inlineNewsEmbeds += 1;
        } else {
          videoHtml = renderCollapsibleYoutubeEmbed({
            platform: 'youtube',
            id: validVidId,
            title: vTitle,
            channelName: vCh,
          });
        }
      }

      const safeOfficial = isSafeOfficialAnimeUrl(media?.officialSiteUrl)
        ? media!.officialSiteUrl!
        : null;
      const safeNetflix =
        media?.netflixUrl && /^https:\/\/www\.netflix\.com\/title\//i.test(media.netflixUrl)
          ? media.netflixUrl
          : null;
      const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${kw} アニメ 公式PV`)}`;

      const affLinks = [
        showAmazon
          ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(`${kw} 原作`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#92400e;font-weight:700;text-decoration:none;">Amazon</a>`
          : '',
        showYahoo
          ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(kw)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#b91c1c;font-weight:700;text-decoration:none;">Yahoo!</a>`
          : '',
      ]
        .filter(Boolean)
        .join(' / ');

      const coverageBadge =
        ct.coverageCount >= 2
          ? `<span style="display:inline-block;padding:2px 7px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;border-radius:999px;font-size:10.5px;font-weight:800;">🔥 複数メディア ${ct.coverageCount}件報道</span>`
          : '';
      const dateBadge = dateStr
        ? `<span style="font-size:10.5px;color:#64748b;font-weight:700;">${escapeHtml(dateStr)}</span>`
        : '';

      return `<article data-news-topic-card="1" style="margin:0 0 14px 0;padding:13px 15px;background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid #6366f1;border-radius:10px;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
          <span style="display:inline-block;padding:2px 8px;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;border-radius:4px;font-size:10.5px;font-weight:800;">${escapeHtml(ct.categoryBadge)}</span>
          ${coverageBadge}
          ${dateBadge}
        </div>
        <h3 style="margin:0 0 6px 0;font-size:15px;line-height:1.45;font-weight:900;color:#0f172a;">${idx + 1}. ${escapeHtml(headline)}</h3>
        <div style="font-size:13px;line-height:1.75;color:#1e293b;margin-bottom:6px;">${escapeHtml(whatHappened)}</div>
        ${whyItMatters ? `<div style="padding:7px 10px;background:#f8fafc;border-left:3px solid #f59e0b;border-radius:6px;font-size:12px;line-height:1.6;color:#334155;margin-bottom:8px;"><strong style="color:#92400e;">💡 注目ポイント：</strong>${escapeHtml(whyItMatters)}</div>` : ''}
        ${videoHtml ? `<div style="margin:8px 0;">${videoHtml}</div>` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:11.5px;margin-top:6px;">
          ${safeOfficial ? `<a href="${escapeHtml(safeOfficial)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 10px;background:#eef2ff;color:#1d4ed8;border:1px solid #93c5fd;border-radius:5px;font-weight:800;text-decoration:none;">🌐 公式サイト ↗</a>` : ''}
          ${safeNetflix ? `<a href="${escapeHtml(safeNetflix)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 9px;background:#18181b;color:#f8fafc;border-radius:5px;font-weight:800;text-decoration:none;">Netflix ↗</a>` : ''}
          ${!validVidId ? `<a href="${escapeHtml(ytSearchUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 10px;background:#dc2626;color:#ffffff;border-radius:5px;font-weight:800;text-decoration:none;">▶ YouTubeで公式PVを検索 ↗</a>` : ''}
          ${affLinks ? `<span style="margin-left:auto;font-size:10.5px;color:#64748b;">[PR 原作・関連: ${affLinks}]</span>` : ''}
        </div>
      </article>`;
    })
    .join('');

  const newsBlock = topicCards
    ? `<section id="sec-news-topics" data-anime-news-digest="1" style="margin:6px 0 24px 0;">
        <h2 style="margin:0 0 12px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #6366f1;border-radius:6px;font-size:16.5px;font-weight:800;">🗞️ 今週のアニメ最新ニュース＆公式PVまとめ（厳選${vm.clusteredTopics.length}大トピック）</h2>
        <div style="font-size:11.5px;color:#64748b;margin:-6px 0 10px 2px;">※複数の国内アニメ報道から重複を統合し、公式YouTube PVと公式サイトを添えて独自要約しています（外部ニュースサイトへの直リンクなし）。</div>
        ${topicCards}
      </section>`
    : '';

  // Block 2: Distinct Newest Official YouTube PVs (skipping any ID already embedded in Block 1)
  const dedupedRecentPvs = vm.recentPvs.filter((pv) => !usedNewsVideoIds.has(pv.videoId));
  const pvCards = dedupedRecentPvs
    .map((pv, idx) => {
      const note = vm.digest.pvNotes[pv.videoId] ?? '';
      const dateStr = formatShortMmDd(pv.publishedAt);
      const workBadge = pv.matchedTitle
        ? `<span style="display:inline-block;padding:1px 7px;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;border-radius:4px;font-size:10.5px;font-weight:800;">${escapeHtml(pv.matchedTitle)}</span>`
        : '';
      const metaRow = `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">${workBadge}<span style="font-size:10.5px;color:#64748b;font-weight:700;">${escapeHtml(pv.channelTitle)}${dateStr ? ` ・ ${escapeHtml(dateStr)}公開` : ''}</span></div>`;
      if (idx === 0) {
        return `<div style="margin:0 0 12px 0;padding:12px 14px;background:#ffffff;border:1px solid #cbd5e1;border-top:3px solid #ef4444;border-radius:10px;">
          ${metaRow}
          ${note ? `<div style="font-size:12.5px;line-height:1.6;color:#334155;margin-bottom:6px;">💡 ${escapeHtml(note)}</div>` : ''}
          ${renderYoutubeOfficialEmbed(pv.videoId, pv.title, pv.channelTitle)}
        </div>`;
      }
      return `<div style="margin:0 0 10px 0;padding:11px 13px;background:#ffffff;border:1px solid #cbd5e1;border-left:3px solid #ef4444;border-radius:9px;">
        ${metaRow}
        ${note ? `<div style="font-size:12px;line-height:1.55;color:#334155;">💡 ${escapeHtml(note)}</div>` : ''}
        ${renderCollapsibleYoutubeEmbed({
          platform: 'youtube',
          id: pv.videoId,
          title: pv.title,
          channelName: pv.channelTitle,
        })}
      </div>`;
    })
    .join('');

  const pvBlock = pvCards
    ? `<section id="sec-new-pvs" data-anime-new-pvs="1" style="margin:0 0 24px 0;">
        <h2 style="margin:0 0 12px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #ef4444;border-radius:6px;font-size:16.5px;font-weight:800;">🎬 今週解禁された最新公式YouTube PV・特別映像（${dedupedRecentPvs.length}作品・重複なし）</h2>
        ${pvCards}
      </section>`
    : '';

  // Block 3: Next-Season Anticipated Anime TOP 10 (YouTube PV first; sequel-only prep links using base title!)
  const nextCards = vm.nextSeasonWorks
    .slice(0, 10)
    .map((w, idx) => {
      const rank = idx + 1;
      const rankColor = rank === 1 ? '#d97706' : rank === 2 ? '#475569' : rank === 3 ? '#b45309' : '#0f172a';
      const baseTitle = cleanTitleForAffiliateQuery(extractBaseSeriesTitle(w.nativeTitle));
      const isSequel = Boolean(w.hasPrequel);
      const primeUrl = buildAffiliatePrimeVideoUrl(baseTitle, config);
      const abemaUrl = `https://abema.tv/search?q=${encodeURIComponent(baseTitle)}`;
      const safeOfficial = isSafeOfficialAnimeUrl(w.officialSiteUrl) ? w.officialSiteUrl! : null;
      const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${baseTitle} アニメ 公式PV`)}`;
      const previewText = vm.digest.nextSeasonNotes[w.nativeTitle] ?? '';
      const metaPills = [
        `<span style="display:inline-block;padding:2px 7px;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;border-radius:999px;font-size:10.5px;font-weight:800;">期待登録 ${w.popularity.toLocaleString('ja-JP')}人</span>`,
        w.startDateLabel
          ? `<span style="display:inline-block;padding:2px 7px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:999px;font-size:10.5px;font-weight:700;">開始 ${escapeHtml(w.startDateLabel)}</span>`
          : '',
        w.studioName
          ? `<span style="display:inline-block;padding:2px 7px;background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;border-radius:999px;font-size:10.5px;font-weight:700;">制作: ${escapeHtml(w.studioName)}</span>`
          : '',
        w.sourceLabel
          ? `<span style="display:inline-block;padding:2px 7px;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;border-radius:999px;font-size:10.5px;font-weight:700;">${escapeHtml(w.sourceLabel)}</span>`
          : '',
      ]
        .filter(Boolean)
        .join('');

      const vidId = w.verifiedTrailer?.videoId ?? null;
      const trailerHtml = vidId
        ? renderCollapsibleYoutubeEmbed({
            platform: 'youtube',
            id: vidId,
            title: w.verifiedTrailer?.title || `${w.nativeTitle} 公式PV`,
            channelName: w.verifiedTrailer?.channelName || '公式YouTube',
          })
        : '';

      const affLinks = [
        showAmazon
          ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(`${baseTitle} 原作`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#92400e;font-weight:700;text-decoration:none;">Amazon</a>`
          : '',
        showYahoo
          ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(baseTitle)}`, config))}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#b91c1c;font-weight:700;text-decoration:none;">Yahoo!</a>`
          : '',
      ]
        .filter(Boolean)
        .join(' / ');

      return `<article data-next-season-card="1" data-is-sequel="${isSequel ? '1' : '0'}" style="margin:0 0 12px 0;padding:12px 14px;background:#ffffff;border:1px solid #cbd5e1;border-left:4px solid ${rankColor};border-radius:10px;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px;">
          <span style="display:inline-block;padding:2px 8px;background:${rankColor};color:#ffffff;border-radius:6px;font-size:11.5px;font-weight:900;">${rank}位</span>
          <h3 style="margin:0;font-size:15px;font-weight:900;color:#0f172a;line-height:1.35;">${escapeHtml(w.nativeTitle)}</h3>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px;">${metaPills}</div>
        ${previewText ? `<div style="font-size:12.5px;line-height:1.65;color:#334155;margin-bottom:6px;">${escapeHtml(previewText)}</div>` : ''}
        ${trailerHtml ? `<div style="margin:4px 0 8px 0;">${trailerHtml}</div>` : ''}
        <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;font-size:11.5px;">
          ${safeOfficial ? `<a href="${escapeHtml(safeOfficial)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 9px;background:#eef2ff;color:#1d4ed8;border:1px solid #93c5fd;border-radius:5px;font-weight:800;text-decoration:none;">🌐 公式サイト ↗</a>` : ''}
          ${isSequel ? `<a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:4px 10px;background:#0284c7;color:#ffffff;border-radius:5px;font-weight:800;text-decoration:none;">▶ 前作をPrime Videoで予習 →</a><a href="${escapeHtml(abemaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 9px;background:#059669;color:#ffffff;border-radius:5px;font-weight:800;text-decoration:none;">▶ 前作をABEMAで探す ↗</a>` : ''}
          ${!vidId ? `<a href="${escapeHtml(ytSearchUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 9px;background:#dc2626;color:#ffffff;border-radius:5px;font-weight:800;text-decoration:none;">▶ YouTubeで関連PVを探す ↗</a>` : ''}
          ${affLinks ? `<span style="margin-left:auto;font-size:10.5px;color:#64748b;">[PR 原作: ${affLinks}]</span>` : ''}
        </div>
      </article>`;
    })
    .join('');

  const nextSeasonBlock = nextCards
    ? `<section id="sec-next-season" data-anime-next-season="1" style="margin:0 0 22px 0;">
        <h2 style="margin:0 0 10px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #10b981;border-radius:6px;font-size:16.5px;font-weight:800;">🔭 ${escapeHtml(vm.nextSeasonLabelJa)}新作アニメ 期待度ランキングTOP${Math.min(10, vm.nextSeasonWorks.length)}（公式PV＆開始日）</h2>
        <div style="font-size:11.5px;color:#64748b;margin:-4px 0 10px 2px;">※AniList公開の視聴予定・期待登録数（Popularity）順。続編作のみ前作の配信予習リンク（シリーズ基本タイトル検索）を掲載しています。</div>
        ${nextCards}
      </section>`
    : '';

  return `${newsBlock}${pvBlock}${nextSeasonBlock}`.replace(/>\s*\n\s*</g, '><');
}
