import {
  AffiliateConfig,
  buildCardAffiliateLinks,
  buildDeckCardBuyLinks,
  BuybackAffiliateOffer,
  EMPTY_AFFILIATE_CONFIG,
  getBuybackAffiliateOffers,
  ProtectionGearOffer,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';
import { escapeHtml } from '@/blog/compliance';
import { GeneratedArticle } from '@/blog/types';
import {
  CurrentHighValueCardEntry,
  LiveReportThumbnailsSnapshot,
} from '@/data/currentHighValueReport';
import { DeckGuideBlueprint } from '@/data/deckGuides';
import { CrossCheckLink } from '@/data/referenceEcosystem';
import { DeckCostLineItem, DeckCostResult } from '@/lib/deckCost';
import {
  buildCopyProbabilityStats,
  computeDeckMulliganStats,
  probAtLeastOne,
  probBothInDraw,
} from '@/lib/deckProbability';
import { CardFinancialProfile } from '@/lib/financialMetrics';
import {
  CATEGORY_LABELS,
  formatPct,
  formatYen,
  getOfficialCardSearchUrl,
  RARITY_LABELS,
} from '@/lib/format';
import {
  selectBalancedFeedItems,
  summarizeFeedIntelligence,
} from '@/lib/marketIntelligence';
import {
  CardCategory,
  DeckArchetype,
  FeedArticleItem,
  FeedSourceCategory,
  LiveBookoffSnapshot,
  LiveFeedsSnapshot,
  LiveLimitlessSnapshot,
} from '@/types/domain';

export interface KpiItem {
  label: string;
  value: string;
  subtext?: string;
  accentColor?: string;
}

export interface TableCell {
  text?: string;
  html?: string;
  align?: 'left' | 'right' | 'center';
}

export interface BarChartItem {
  label: string;
  valueText: string;
  ratioPct: number;
  colorHex?: string;
}

export interface TocItem {
  id: string;
  label: string;
}

const SPONSORED_REL = 'sponsored nofollow noopener noreferrer';

function isEcApiThumbnail(profile: CardFinancialProfile): boolean {
  const evidence = profile.physicalCard.marketEvidence;
  return Boolean(
    evidence?.isLive &&
      evidence.thumbnailUrl &&
      (evidence.sourceType === 'yahoo_api' || evidence.sourceType === 'rakuten_api'),
  );
}

function resolveEffectiveAffiliateConfig(options: {
  amazonTag?: string;
  affiliateConfig?: AffiliateConfig;
}): AffiliateConfig {
  const base = options.affiliateConfig ?? EMPTY_AFFILIATE_CONFIG;
  if (options.amazonTag && !base.amazonAssociateTag) {
    return { ...base, amazonAssociateTag: options.amazonTag };
  }
  return base;
}

export function renderEyecatchBanner(
  imageUrl: string,
  altText: string,
  badgeLabel: string,
): string {
  return `<div class="pk-eyecatch" style="position:relative;margin:0 0 18px 0;border-radius:10px;overflow:hidden;border:1px solid #cbd5e1;background:#0f172a;"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(altText)}" style="display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;" /><div style="padding:8px 12px;background:#0f172a;color:#fbbf24;font-size:11px;font-weight:700;letter-spacing:0.05em;">${escapeHtml(badgeLabel)}</div></div>`;
}

export function renderCardEyecatchBanner(
  profile: CardFinancialProfile,
  badgeLabel: string,
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
): string {
  const { physicalCard, logicalCard } = profile;
  const rarityLabel = RARITY_LABELS[physicalCard.rarity] ?? physicalCard.rarity;
  const evidence = physicalCard.marketEvidence;
  const links = buildCardAffiliateLinks(
    logicalCard.name,
    physicalCard.setCode,
    physicalCard.cardNumber,
    evidence?.isLive ? evidence.evidenceUrl : null,
    affiliateConfig,
  );
  const primaryHref = links.evidenceUrl ?? links.yahooUrl;
  const hasThumb = isEcApiThumbnail(profile);

  const leftMedia = hasThumb
    ? `<div style="flex:0 0 192px;text-align:center;"><a href="${escapeHtml(primaryHref)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;text-decoration:none;"><img class="pk-lead-card-thumb" src="${escapeHtml(evidence!.thumbnailUrl!)}" alt="${escapeHtml(logicalCard.name)} ポケモンカード画像" style="width:185px;max-width:100%;height:255px;object-fit:contain;border-radius:10px;background:#ffffff;border:2px solid #f59e0b;padding:4px;box-shadow:0 8px 20px rgba(0,0,0,0.45);display:block;margin:0 auto;" /></a><div style="font-size:10px;color:#cbd5e1;margin-top:5px;">Yahoo!ショッピングAPI提供画像（PR）</div></div>`
    : `<div style="flex:0 0 192px;text-align:center;">${renderCardPlaceholderSpecBox(profile, 240, '185px')}</div>`;

  return `<div class="pk-eyecatch pk-card-eyecatch" style="margin:0 0 18px 0;padding:16px;border-radius:12px;border:2px solid #f59e0b;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);color:#f8fafc;display:flex;flex-wrap:wrap;gap:16px;align-items:center;box-shadow:0 6px 20px rgba(15,23,42,0.22);">${leftMedia}<div style="flex:1 1 250px;"><div style="display:inline-block;padding:3px 10px;background:rgba(245,158,11,0.18);border:1px solid #f59e0b;border-radius:999px;font-size:11px;font-weight:800;color:#fbbf24;letter-spacing:0.05em;margin-bottom:8px;">${escapeHtml(badgeLabel)}</div><div style="font-size:20px;font-weight:900;color:#ffffff;line-height:1.35;margin-bottom:4px;">${escapeHtml(logicalCard.name)}</div><div style="font-size:12.5px;color:#cbd5e1;margin-bottom:10px;">${escapeHtml(physicalCard.setName)} [${escapeHtml(physicalCard.setCode)} ${escapeHtml(physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}]</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;"><div style="padding:6px 10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:6px;font-size:12px;color:#e2e8f0;">売値最安: <strong style="color:#ffffff;font-size:14px;">${escapeHtml(formatYen(profile.askPrice))}</strong></div><div style="padding:6px 10px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.45);border-radius:6px;font-size:12px;color:#d1fae5;">最高買取: <strong style="color:#6ee7b7;font-size:14px;">${escapeHtml(formatYen(profile.bidPrice))}</strong></div><div style="display:flex;align-items:center;">${renderLiquidationBadge(profile.liquidationRatioPct)}</div></div><a href="${escapeHtml(primaryHref)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:9px 16px;background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);color:#0f172a;text-decoration:none;border-radius:7px;font-size:13px;font-weight:900;">🛒 このカードの最安ショップを見る ▶</a></div></div>`;
}

export function renderCategoryFooterBanner(
  imageUrl: string,
  altText: string,
  badgeLabel: string,
): string {
  return `<div class="pk-category-footer-banner" style="margin:18px 0 14px 0;border-radius:10px;overflow:hidden;border:1px solid #cbd5e1;background:#0f172a;"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(altText)}" style="display:block;width:100%;height:auto;max-height:180px;object-fit:cover;" /><div style="padding:7px 12px;background:#0f172a;color:#fbbf24;font-size:11px;font-weight:700;letter-spacing:0.05em;">${escapeHtml(badgeLabel)}</div></div>`;
}

export function renderSectionHeading(
  title: string,
  subtitle?: string,
  anchorId?: string,
): string {
  const idAttr = anchorId ? ` id="${escapeHtml(anchorId)}"` : '';
  const sub = subtitle
    ? `<div style="margin:4px 0 0 0;font-size:12px;color:#cbd5e1;font-weight:400;">${escapeHtml(subtitle)}</div>`
    : '';
  return `<h2${idAttr} style="margin:28px 0 12px 0;padding:10px 14px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:6px;font-size:17px;line-height:1.45;font-weight:700;">${escapeHtml(title)}${sub}</h2>`;
}

export function renderQuickSummaryBox(
  points: string[],
  heading: string = '📌 30秒でわかる！この記事のポイント',
): string {
  const itemsHtml = points
    .slice(0, 4)
    .map(
      (pt) =>
        `<li style="margin-bottom:6px;line-height:1.65;">${escapeHtml(pt)}</li>`,
    )
    .join('');

  return `<div style="margin:0 0 18px 0;padding:14px 16px;background:linear-gradient(135deg,#fffbeb 0%,#fef3c7 100%);border:1px solid #f59e0b;border-left:5px solid #d97706;border-radius:8px;"><div style="font-size:14px;font-weight:800;color:#92400e;margin-bottom:8px;">${escapeHtml(heading)}</div><ul style="margin:0;padding-left:18px;font-size:13.5px;color:#1e293b;font-weight:600;">${itemsHtml}</ul></div>`;
}

export function renderTableOfContents(items: TocItem[]): string {
  if (items.length === 0) return '';
  const listHtml = items
    .map(
      (item, idx) =>
        `<li style="margin:4px 0;"><a href="#${escapeHtml(item.id)}" style="color:#1e40af;text-decoration:none;font-weight:600;font-size:13px;">${idx + 1}. ${escapeHtml(item.label)}</a></li>`,
    )
    .join('');

  return `<div class="pk-toc" style="margin:0 0 20px 0;padding:13px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:13.5px;font-weight:800;color:#0f172a;margin-bottom:8px;">📑 この記事のもくじ（タップで移動）</div><ol style="margin:0;padding-left:18px;list-style:none;">${listHtml}</ol></div>`;
}

export function renderGlossaryBox(): string {
  const terms = [
    {
      term: '売値（ショップ最安 Ask）',
      desc: '今すぐカードショップ等で買える実測最安価格の目安。',
    },
    {
      term: '買値（最高買取 Bid）',
      desc: '店頭・宅配買取に出したときに受け取れる上限査定額の目安。',
    },
    {
      term: '換金率（戻ってくる割合）',
      desc: '売値に対して買取価格が何%か（75%以上なら売りやすい高流動性）。',
    },
    {
      term: 'スプレッド（売値と買値の差）',
      desc: '買ってすぐ売った場合の価格差。狭いほど短期的な値減りが小さい。',
    },
  ];

  const cardsHtml = terms
    .map(
      (item) =>
        `<div style="flex:1 1 240px;min-width:210px;padding:9px 11px;background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;box-sizing:border-box;"><div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:2px;">${escapeHtml(item.term)}</div><div style="font-size:11.5px;color:#475569;line-height:1.5;">${escapeHtml(item.desc)}</div></div>`,
    )
    .join('');

  return `<div style="margin:14px 0 18px 0;padding:12px 14px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:12.5px;font-weight:800;color:#334155;margin-bottom:8px;">📖 かんたん用語ガイド（表の見方）</div><div style="display:flex;flex-wrap:wrap;gap:8px;">${cardsHtml}</div></div>`;
}

export function renderSignalBadge(
  text: string,
  tone: 'green' | 'amber' | 'red' | 'blue' | 'slate' = 'slate',
): string {
  const palette: Record<typeof tone, { bg: string; fg: string; bd: string }> = {
    green: { bg: '#dcfce7', fg: '#166534', bd: '#86efac' },
    amber: { bg: '#fef3c7', fg: '#92400e', bd: '#fcd34d' },
    red: { bg: '#fee2e2', fg: '#991b1b', bd: '#fca5a5' },
    blue: { bg: '#dbeafe', fg: '#1e40af', bd: '#93c5fd' },
    slate: { bg: '#f1f5f9', fg: '#334155', bd: '#cbd5e1' },
  };
  const c = palette[tone];
  return `<span style="display:inline-block;padding:2px 7px;background:${c.bg};color:${c.fg};border:1px solid ${c.bd};border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;">${escapeHtml(text)}</span>`;
}

export function renderLiquidationBadge(ratioPct: number | null): string {
  if (ratioPct === null || !Number.isFinite(ratioPct)) {
    return renderSignalBadge('⚪ 計測中', 'slate');
  }
  if (ratioPct >= 75) {
    return renderSignalBadge(`🟢 高換金 ${ratioPct.toFixed(1)}%`, 'green');
  }
  if (ratioPct >= 55) {
    return renderSignalBadge(`🟡 標準 ${ratioPct.toFixed(1)}%`, 'amber');
  }
  return renderSignalBadge(`🔴 値差注意 ${ratioPct.toFixed(1)}%`, 'red');
}

export function renderChangeBadge(changePct: number): string {
  if (!Number.isFinite(changePct) || changePct === 0) {
    return renderSignalBadge('±0.0%', 'slate');
  }
  if (changePct > 0) {
    return renderSignalBadge(`🔺 ${formatPct(changePct)}`, 'green');
  }
  return renderSignalBadge(`🔻 ${formatPct(changePct)}`, 'red');
}

export function renderKpiGrid(items: KpiItem[]): string {
  const cards = items
    .map((item) => {
      const border = item.accentColor ?? '#1e293b';
      const sub = item.subtext
        ? `<div style="margin-top:4px;font-size:11px;color:#64748b;">${escapeHtml(item.subtext)}</div>`
        : '';
      return `<div style="flex:1 1 180px;min-width:155px;padding:12px 14px;background:#ffffff;border:1px solid #e2e8f0;border-top:3px solid ${escapeHtml(border)};border-radius:8px;box-sizing:border-box;"><div style="font-size:11px;color:#475569;font-weight:700;margin-bottom:4px;">${escapeHtml(item.label)}</div><div style="font-size:19px;font-weight:800;color:#0f172a;line-height:1.2;">${escapeHtml(item.value)}</div>${sub}</div>`;
    })
    .join('');

  return `<div style="display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 18px 0;">${cards}</div>`;
}

export function renderResponsiveTable(
  headers: { label: string; align?: 'left' | 'right' | 'center' }[],
  rows: TableCell[][],
): string {
  const headHtml = headers
    .map(
      (h) =>
        `<th style="padding:9px 10px;background:#1e293b;color:#f8fafc;font-size:12px;font-weight:700;text-align:${h.align ?? 'left'};white-space:nowrap;border-bottom:2px solid #0f172a;">${escapeHtml(h.label)}</th>`,
    )
    .join('');

  const bodyHtml = rows
    .map((row, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const cells = row
        .map((cell) => {
          const content = cell.html !== undefined ? cell.html : escapeHtml(cell.text ?? '');
          return `<td style="padding:8px 10px;font-size:13px;color:#1e293b;text-align:${cell.align ?? 'left'};border-bottom:1px solid #e2e8f0;vertical-align:middle;">${content}</td>`;
        })
        .join('');
      return `<tr style="background:${bg};">${cells}</tr>`;
    })
    .join('');

  return `<div style="overflow-x:auto;margin:12px 0 18px 0;border:1px solid #cbd5e1;border-radius:8px;"><table style="width:100%;border-collapse:collapse;min-width:520px;font-family:sans-serif;"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
}

export function renderHorizontalBarChart(title: string, bars: BarChartItem[]): string {
  const rowsHtml = bars
    .map((bar) => {
      const clampedPct = Math.max(4, Math.min(100, Math.round(bar.ratioPct)));
      const color = bar.colorHex ?? '#2563eb';
      return `<div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;color:#1e293b;"><span style="font-weight:700;">${escapeHtml(bar.label)}</span><span style="font-weight:700;color:#0f172a;">${escapeHtml(bar.valueText)}</span></div><div style="width:100%;height:12px;background:#e2e8f0;border-radius:999px;overflow:hidden;"><div style="width:${clampedPct}%;height:100%;background:${escapeHtml(color)};border-radius:999px;"></div></div></div>`;
    })
    .join('');

  return `<div style="margin:14px 0 18px 0;padding:14px 16px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:12px;">${escapeHtml(title)}</div>${rowsHtml}</div>`;
}

export function renderCalloutBox(
  title: string,
  bodyText: string,
  tone: 'info' | 'warn' | 'insight' = 'info',
): string {
  const styles =
    tone === 'warn'
      ? { bg: '#fef2f2', border: '#fecaca', accent: '#dc2626', titleColor: '#991b1b' }
      : tone === 'insight'
        ? { bg: '#eff6ff', border: '#bfdbfe', accent: '#2563eb', titleColor: '#1e40af' }
        : { bg: '#f8fafc', border: '#cbd5e1', accent: '#0f172a', titleColor: '#0f172a' };

  return `<div style="margin:14px 0 18px 0;padding:12px 15px;background:${styles.bg};border:1px solid ${styles.border};border-left:4px solid ${styles.accent};border-radius:6px;line-height:1.7;"><div style="font-size:13px;font-weight:700;color:${styles.titleColor};margin-bottom:4px;">${escapeHtml(title)}</div><div style="font-size:14px;color:#1e293b;">${escapeHtml(bodyText)}</div></div>`;
}

function renderCardPlaceholderSpecBox(
  profile: CardFinancialProfile,
  heightPx: number,
  widthCss: string,
): string {
  const { physicalCard, logicalCard } = profile;
  const rarityLabel = RARITY_LABELS[physicalCard.rarity] ?? physicalCard.rarity;
  return `<div style="width:${widthCss};max-width:100%;height:${heightPx}px;margin:0 auto;display:flex;flex-direction:column;justify-content:space-between;padding:14px;box-sizing:border-box;border-radius:10px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);border:2px solid #f59e0b;color:#f8fafc;text-align:left;"><div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;color:#fbbf24;"><span>${escapeHtml(physicalCard.setCode)}</span><span>${escapeHtml(rarityLabel)}</span></div><div style="text-align:center;padding:8px 0;"><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">#${escapeHtml(physicalCard.cardNumber)}</div><div style="font-size:16px;font-weight:800;line-height:1.35;color:#ffffff;">${escapeHtml(logicalCard.name)}</div></div><div style="font-size:10px;color:#cbd5e1;border-top:1px solid rgba(255,255,255,0.16);padding-top:8px;text-align:center;">公式検索テキストリンクから画像確認</div></div>`;
}

function renderCardCtaButtons(
  links: ReturnType<typeof buildCardAffiliateLinks>,
  officialUrl: string,
  shopName: string | null,
  large: boolean = false,
): string {
  const pad = large ? '8px 13px' : '6px 11px';
  const font = large ? '13px' : '12px';

  const evidenceBtn = links.evidenceUrl
    ? `<a href="${escapeHtml(links.evidenceUrl)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:${pad};background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);color:#fbbf24;border:1px solid #f59e0b;text-decoration:none;border-radius:6px;font-size:${font};font-weight:800;">🛒 実測最安ショップ (${escapeHtml(shopName ?? 'EC')})</a>`
    : '';

  return `<div style="display:flex;flex-wrap:wrap;gap:6px;">${evidenceBtn}<a href="${escapeHtml(links.yahooUrl)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:${pad};background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;text-decoration:none;border-radius:6px;font-size:${font};font-weight:700;">Yahoo!で探す</a><a href="${escapeHtml(links.amazonUrl)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:${pad};background:#fffbeb;color:#b45309;border:1px solid #fcd34d;text-decoration:none;border-radius:6px;font-size:${font};font-weight:700;">Amazonで探す</a><a href="${escapeHtml(officialUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:${pad};background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;text-decoration:none;border-radius:6px;font-size:${font};">公式カード検索</a></div>`;
}

export function renderCardLinkRow(
  profile: CardFinancialProfile,
  options: {
    amazonTag?: string;
    affiliateConfig?: AffiliateConfig;
    includeThumbnail?: boolean;
  } = {},
): string {
  const { physicalCard, logicalCard } = profile;
  const rarityLabel = RARITY_LABELS[physicalCard.rarity] ?? physicalCard.rarity;
  const officialUrl = getOfficialCardSearchUrl(logicalCard.officialKeyword);
  const config = resolveEffectiveAffiliateConfig(options);
  const evidence = physicalCard.marketEvidence;
  const links = buildCardAffiliateLinks(
    logicalCard.name,
    physicalCard.setCode,
    physicalCard.cardNumber,
    evidence?.isLive ? evidence.evidenceUrl : null,
    config,
  );

  const shouldRenderThumb = options.includeThumbnail !== false && isEcApiThumbnail(profile);
  const primaryHref = links.evidenceUrl ?? links.yahooUrl;

  const thumbHtml = shouldRenderThumb
    ? `<div style="flex:0 0 186px;text-align:center;"><a href="${escapeHtml(primaryHref)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;text-decoration:none;"><img class="pk-card-row-img" src="${escapeHtml(evidence!.thumbnailUrl!)}" alt="${escapeHtml(logicalCard.name)} 商品画像" style="width:180px;max-width:100%;height:240px;object-fit:contain;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;padding:4px;display:block;margin:0 auto;" /></a><div style="font-size:10px;color:#64748b;margin-top:4px;">EC API提供画像（実測）</div></div>`
    : `<div style="flex:0 0 186px;text-align:center;">${renderCardPlaceholderSpecBox(profile, 220, '180px')}</div>`;

  return `<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;padding:14px 16px;margin:12px 0;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 2px 8px rgba(15,23,42,0.04);">${thumbHtml}<div style="flex:1 1 260px;"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px;"><span style="font-size:16px;font-weight:800;color:#0f172a;">${escapeHtml(logicalCard.name)}</span><span style="font-size:12px;color:#475569;font-weight:700;">[${escapeHtml(physicalCard.setCode)} ${escapeHtml(physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}]</span>${renderLiquidationBadge(profile.liquidationRatioPct)}${renderChangeBadge(profile.change30dPct)}</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px 0;"><div style="padding:6px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;color:#334155;">ショップ売値(Ask): <strong style="font-size:14px;color:#0f172a;">${escapeHtml(formatYen(profile.askPrice))}</strong></div><div style="padding:6px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;color:#334155;">フリマ中央(Mid): <strong style="font-size:14px;color:#1e40af;">${escapeHtml(formatYen(profile.midPrice))}</strong></div><div style="padding:6px 10px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;font-size:12px;color:#166534;">最高買取(Bid): <strong style="font-size:14px;color:#15803d;">${escapeHtml(formatYen(profile.bidPrice))}</strong></div></div><div style="font-size:11px;color:#64748b;margin-bottom:10px;">価格出典: ${escapeHtml(profile.quoteSourceLabel)} ／ 在庫目安: ${profile.stockCount}点</div>${renderCardCtaButtons(links, officialUrl, evidence?.shopName ?? null)}</div></div>`;
}

export function renderHeroCardShowcase(
  profile: CardFinancialProfile,
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
): string {
  const { physicalCard, logicalCard } = profile;
  const rarityLabel = RARITY_LABELS[physicalCard.rarity] ?? physicalCard.rarity;
  const officialUrl = getOfficialCardSearchUrl(logicalCard.officialKeyword);
  const evidence = physicalCard.marketEvidence;
  const links = buildCardAffiliateLinks(
    logicalCard.name,
    physicalCard.setCode,
    physicalCard.cardNumber,
    evidence?.isLive ? evidence.evidenceUrl : null,
    affiliateConfig,
  );
  const primaryHref = links.evidenceUrl ?? links.yahooUrl;

  const mediaHtml = isEcApiThumbnail(profile)
    ? `<div style="flex:0 0 236px;text-align:center;"><a href="${escapeHtml(primaryHref)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;text-decoration:none;"><img class="pk-card-hero pk-lead-card-thumb" src="${escapeHtml(evidence!.thumbnailUrl!)}" alt="${escapeHtml(logicalCard.name)} 拡大カード画像" style="width:230px;max-width:100%;height:310px;object-fit:contain;border:2px solid #cbd5e1;border-radius:10px;background:#ffffff;padding:6px;box-shadow:0 8px 20px rgba(15,23,42,0.12);display:block;margin:0 auto;" /></a><div style="font-size:11px;color:#64748b;margin-top:5px;">EC API実測画像（タップで商品確認）</div></div>`
    : `<div style="flex:0 0 236px;text-align:center;">${renderCardPlaceholderSpecBox(profile, 300, '230px')}</div>`;

  const hasBuyback = profile.bidPrice !== null && profile.liquidationRatioPct !== null;
  const shopMedian = evidence?.shopMedianPrice ?? profile.midPrice;
  const shopMax = evidence?.shopMaxPrice ?? null;

  const thirdTileHtml = hasBuyback
    ? `<div style="flex:1 1 120px;padding:10px;background:#f0fdf4;border:1px solid #86efac;border-radius:8px;"><div style="font-size:11px;color:#166534;font-weight:700;">最高買取 (Bid)</div><div style="font-size:18px;font-weight:900;color:#15803d;">${escapeHtml(formatYen(profile.bidPrice))}</div></div>`
    : `<div style="flex:1 1 120px;padding:10px;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;"><div style="font-size:11px;color:#92400e;font-weight:700;">他店最高値 (参考)</div><div style="font-size:18px;font-weight:900;color:#b45309;">${escapeHtml(formatYen(shopMax ?? shopMedian))}</div></div>`;

  const badgeStrip = hasBuyback
    ? `${renderLiquidationBadge(profile.liquidationRatioPct)}${renderChangeBadge(profile.change30dPct)}`
    : `${renderSignalBadge('実売ショップ比較ベース', 'blue')}${renderChangeBadge(profile.change30dPct)}`;

  return `<div style="margin:14px 0 20px 0;padding:18px;background:linear-gradient(180deg,#ffffff 0%,#f8fafc 100%);border:2px solid #0f172a;border-radius:12px;box-shadow:0 6px 20px rgba(15,23,42,0.08);display:flex;flex-wrap:wrap;gap:18px;align-items:center;">${mediaHtml}<div style="flex:1 1 280px;"><div style="font-size:11px;font-weight:800;color:#b45309;letter-spacing:0.06em;margin-bottom:4px;">FEATURED CARD ANALYTICS</div><div style="font-size:21px;font-weight:900;color:#0f172a;line-height:1.3;margin-bottom:6px;">${escapeHtml(logicalCard.name)}</div><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px;"><span style="font-size:12.5px;color:#334155;font-weight:700;">${escapeHtml(physicalCard.setName)} [${escapeHtml(physicalCard.setCode)} ${escapeHtml(physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}]</span>${badgeStrip}</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;"><div style="flex:1 1 120px;padding:10px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:11px;color:#64748b;font-weight:700;">売値最安 (Ask)</div><div style="font-size:18px;font-weight:900;color:#0f172a;">${escapeHtml(formatYen(profile.askPrice))}</div></div><div style="flex:1 1 120px;padding:10px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:11px;color:#64748b;font-weight:700;">${hasBuyback ? 'フリマ中央 (Mid)' : 'ショップ中央値'}</div><div style="font-size:18px;font-weight:900;color:#1e40af;">${escapeHtml(formatYen(shopMedian))}</div></div>${thirdTileHtml}</div>${renderCardCtaButtons(links, officialUrl, evidence?.shopName ?? null, true)}</div></div>`;
}

export function renderFeaturedCardGallery(
  title: string,
  profiles: CardFinancialProfile[],
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  anchorId?: string,
  subtitle: string = 'EC API提供の実測カード画像と最新価格（クリックでショップ在庫を確認）',
): string {
  const uniqueMap = new Map<string, CardFinancialProfile>();
  for (const p of profiles) {
    if (!uniqueMap.has(p.physicalCard.id)) {
      uniqueMap.set(p.physicalCard.id, p);
    }
  }
  const unique = Array.from(uniqueMap.values());
  const sorted = [
    ...unique.filter((p) => isEcApiThumbnail(p)),
    ...unique.filter((p) => !isEcApiThumbnail(p)),
  ].slice(0, 6);

  if (sorted.length === 0) return '';

  const cardsHtml = sorted
    .map((profile) => {
      const { physicalCard, logicalCard } = profile;
      const rarityLabel = RARITY_LABELS[physicalCard.rarity] ?? physicalCard.rarity;
      const evidence = physicalCard.marketEvidence;
      const officialUrl = getOfficialCardSearchUrl(logicalCard.officialKeyword);
      const links = buildCardAffiliateLinks(
        logicalCard.name,
        physicalCard.setCode,
        physicalCard.cardNumber,
        evidence?.isLive ? evidence.evidenceUrl : null,
        affiliateConfig,
      );
      const primaryHref = links.evidenceUrl ?? links.yahooUrl;

      const mediaHtml = isEcApiThumbnail(profile)
        ? `<a href="${escapeHtml(primaryHref)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;text-decoration:none;margin-bottom:10px;"><img class="pk-card-gallery-img" src="${escapeHtml(evidence!.thumbnailUrl!)}" alt="${escapeHtml(logicalCard.name)} カード画像" style="width:100%;max-width:210px;height:250px;object-fit:contain;display:block;margin:0 auto;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;padding:4px;" /></a>`
        : `<div style="margin-bottom:10px;">${renderCardPlaceholderSpecBox(profile, 240, '200px')}</div>`;

      const shopButton = links.evidenceUrl
        ? `<a href="${escapeHtml(links.evidenceUrl)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;text-align:center;padding:8px 10px;background:#0f172a;color:#fbbf24;border:1px solid #f59e0b;border-radius:6px;text-decoration:none;font-size:12.5px;font-weight:800;margin-bottom:6px;">🛒 最安ショップを見る (${escapeHtml(formatYen(profile.askPrice))})</a>`
        : `<a href="${escapeHtml(links.yahooUrl)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;text-align:center;padding:8px 10px;background:#0f172a;color:#fbbf24;border:1px solid #f59e0b;border-radius:6px;text-decoration:none;font-size:12.5px;font-weight:800;margin-bottom:6px;">🔍 最新相場を見る</a>`;

      return `<div style="flex:1 1 275px;min-width:245px;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;padding:14px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 3px 10px rgba(15,23,42,0.05);"><div>${mediaHtml}<div style="font-size:15px;font-weight:800;color:#0f172a;line-height:1.35;margin-bottom:4px;">${escapeHtml(logicalCard.name)}</div><div style="font-size:11.5px;color:#64748b;margin-bottom:8px;">[${escapeHtml(physicalCard.setCode)} ${escapeHtml(physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}]</div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;">${renderLiquidationBadge(profile.liquidationRatioPct)}${renderChangeBadge(profile.change30dPct)}</div><div style="display:flex;justify-content:space-between;padding:7px 9px;background:#f8fafc;border-radius:6px;font-size:12px;margin-bottom:10px;"><span>売値: <strong>${escapeHtml(formatYen(profile.askPrice))}</strong></span><span>買取: <strong style="color:#15803d;">${escapeHtml(formatYen(profile.bidPrice))}</strong></span></div></div><div>${shopButton}<div style="display:flex;gap:5px;justify-content:space-between;"><a href="${escapeHtml(links.yahooUrl)}" target="_blank" rel="${SPONSORED_REL}" style="flex:1;text-align:center;padding:5px 4px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:5px;text-decoration:none;font-size:11px;font-weight:700;">Yahoo!</a><a href="${escapeHtml(links.amazonUrl)}" target="_blank" rel="${SPONSORED_REL}" style="flex:1;text-align:center;padding:5px 4px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:5px;text-decoration:none;font-size:11px;font-weight:700;">Amazon</a><a href="${escapeHtml(officialUrl)}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;padding:5px 4px;background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;border-radius:5px;text-decoration:none;font-size:11px;">公式</a></div></div></div>`;
    })
    .join('');

  return `${renderSectionHeading(title, subtitle, anchorId)}<div style="display:flex;flex-wrap:wrap;gap:14px;margin:10px 0 20px 0;">${cardsHtml}</div>`;
}

export function renderBuybackAffiliateBox(
  offers: BuybackAffiliateOffer[],
  title: string = '💰 高く売るならここ！おすすめトレカ宅配買取（PR）',
  anchorId?: string,
): string {
  const cardsHtml = offers
    .map((offer) => {
      const beaconHtml = offer.beaconUrl
        ? `<img src="${escapeHtml(offer.beaconUrl)}" width="1" height="1" alt="" style="width:1px;height:1px;border:0;display:inline;" />`
        : '';
      return `<div style="flex:1 1 250px;min-width:230px;padding:13px;background:#ffffff;border:1px solid #fcd34d;border-radius:8px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;"><div><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;"><strong style="font-size:14px;color:#0f172a;">${escapeHtml(offer.name)}</strong>${renderSignalBadge(offer.badge, 'amber')}</div><div style="font-size:11.5px;color:#1e40af;font-weight:700;margin-bottom:5px;">おすすめ: ${escapeHtml(offer.targetUser)}</div><div style="font-size:12px;color:#475569;line-height:1.55;margin-bottom:10px;">${escapeHtml(offer.strength)}</div></div><div><a href="${escapeHtml(offer.url)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;text-align:center;padding:9px 12px;background:linear-gradient(135deg,#d97706 0%,#b45309 100%);color:#ffffff;text-decoration:none;border-radius:6px;font-size:12.5px;font-weight:800;">${escapeHtml(offer.ctaLabel)} ▶</a>${beaconHtml}</div></div>`;
    })
    .join('');

  return `${renderSectionHeading(title, 'まとめて売る・1点査定・専門通販など目的に合わせて選べる買取＆通販チャネル', anchorId)}<div style="margin:10px 0 20px 0;padding:14px;background:linear-gradient(180deg,#fffbeb 0%,#ffffff 100%);border:2px solid #f59e0b;border-radius:10px;"><div style="display:flex;flex-wrap:wrap;gap:12px;">${cardsHtml}</div></div>`;
}

export function renderProtectionGearAffiliateBox(
  offers: ProtectionGearOffer[],
  variant: 'collectible' | 'deck' = 'collectible',
  anchorId?: string,
): string {
  const title =
    variant === 'deck'
      ? '🃏 大会・普段使いの必須サプライ3選（PR）'
      : '🛡️ 高額カードの傷・反りを防ぐ！必須保護グッズ3選（PR）';
  const subtitle =
    variant === 'deck'
      ? '白欠け減額を防ぎ、デッキの出し入れや持ち運びを快適にする定番サプライ'
      : '日焼け・湿気・擦れによる状態減額を防いでカード価値を守る定番ケア用品';

  const cardsHtml = offers
    .map(
      (item) =>
        `<div style="flex:1 1 220px;min-width:210px;padding:12px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;"><div><div style="margin-bottom:5px;">${renderSignalBadge(item.badge, 'blue')}</div><div style="font-size:13.5px;font-weight:800;color:#0f172a;line-height:1.4;margin-bottom:5px;">${escapeHtml(item.name)}</div><div style="font-size:12px;color:#475569;line-height:1.5;margin-bottom:10px;">${escapeHtml(item.description)}</div></div><div style="display:flex;gap:6px;"><a href="${escapeHtml(item.amazonUrl)}" target="_blank" rel="${SPONSORED_REL}" style="flex:1;text-align:center;padding:6px 4px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;border-radius:5px;text-decoration:none;font-size:11.5px;font-weight:700;">Amazon</a><a href="${escapeHtml(item.yahooUrl)}" target="_blank" rel="${SPONSORED_REL}" style="flex:1;text-align:center;padding:6px 4px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;border-radius:5px;text-decoration:none;font-size:11.5px;font-weight:700;">Yahoo!</a></div></div>`,
    )
    .join('');

  return `${renderSectionHeading(title, subtitle, anchorId)}<div style="margin:10px 0 20px 0;padding:14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;"><div style="display:flex;flex-wrap:wrap;gap:12px;">${cardsHtml}</div></div>`;
}

export function renderShopComparisonCard(
  profile: CardFinancialProfile,
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  analysisLines: string[] = [],
): string {
  const { physicalCard, logicalCard } = profile;
  const rarityLabel = RARITY_LABELS[physicalCard.rarity] ?? physicalCard.rarity;
  const officialUrl = getOfficialCardSearchUrl(logicalCard.officialKeyword);
  const evidence = physicalCard.marketEvidence;
  const links = buildCardAffiliateLinks(
    logicalCard.name,
    physicalCard.setCode,
    physicalCard.cardNumber,
    evidence?.isLive ? evidence.evidenceUrl : null,
    affiliateConfig,
  );
  const primaryHref = links.evidenceUrl ?? links.yahooUrl;
  const hasThumb = isEcApiThumbnail(profile);

  const thumbHtml = hasThumb
    ? `<div style="flex:0 0 186px;text-align:center;"><a href="${escapeHtml(primaryHref)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;text-decoration:none;"><img class="pk-card-row-img" src="${escapeHtml(evidence!.thumbnailUrl!)}" alt="${escapeHtml(logicalCard.name)} 商品画像" style="width:180px;max-width:100%;height:240px;object-fit:contain;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;padding:4px;display:block;margin:0 auto;" /></a><div style="font-size:10px;color:#64748b;margin-top:4px;">Yahoo!ショッピングAPI提供画像（PR）</div></div>`
    : `<div style="flex:0 0 186px;text-align:center;">${renderCardPlaceholderSpecBox(profile, 220, '180px')}</div>`;

  const hasBuyback = profile.bidPrice !== null && profile.liquidationRatioPct !== null;
  const statusBadge = hasBuyback
    ? renderLiquidationBadge(profile.liquidationRatioPct)
    : renderSignalBadge('買取未実測（実売ショップ比較ベース）', 'slate');

  const analysisHtml =
    analysisLines.length > 0
      ? `<ul style="margin:0 0 10px 0;padding-left:18px;font-size:12.5px;color:#334155;line-height:1.6;">${analysisLines
          .map((line) => `<li style="margin-bottom:3px;">${escapeHtml(line)}</li>`)
          .join('')}</ul>`
      : '';

  const listings = evidence?.shopListings ?? [];
  let shopCompareHtml = '';
  if (listings.length >= 2 && profile.askPrice !== null) {
    const shopMax = evidence?.shopMaxPrice ?? listings[listings.length - 1].price;
    const maxSavings = Math.max(0, shopMax - profile.askPrice);
    const savingsBadge =
      maxSavings > 0
        ? renderSignalBadge(`💡 最安店なら最高値比 -${formatYen(maxSavings)}お得`, 'green')
        : '';

    const rowsHtml = listings
      .slice(0, 4)
      .map((item, idx) => {
        const diff = item.price - (profile.askPrice ?? item.price);
        const diffText = idx === 0 || diff <= 0 ? '最安' : `+${formatYen(diff)}`;
        const wrappedUrl = wrapYahooAffiliateUrl(item.url, affiliateConfig);
        return `<tr style="background:${idx === 0 ? '#f0fdf4' : '#ffffff'};"><td style="padding:5px 8px;font-size:12px;border-bottom:1px solid #e2e8f0;font-weight:${idx === 0 ? '800' : '500'};color:#0f172a;">${escapeHtml(item.shopName)}</td><td style="padding:5px 8px;font-size:12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:800;color:${idx === 0 ? '#15803d' : '#1e293b'};">${escapeHtml(formatYen(item.price))}</td><td style="padding:5px 8px;font-size:11.5px;border-bottom:1px solid #e2e8f0;text-align:right;color:${idx === 0 ? '#15803d' : '#64748b'};">${escapeHtml(diffText)}</td><td style="padding:5px 8px;font-size:11.5px;border-bottom:1px solid #e2e8f0;text-align:center;"><a href="${escapeHtml(wrappedUrl)}" target="_blank" rel="${SPONSORED_REL}" style="color:#1d4ed8;font-weight:700;text-decoration:none;">見る ▶</a></td></tr>`;
      })
      .join('');

    shopCompareHtml = `<div style="margin:8px 0 10px 0;padding:8px 10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;"><span style="font-size:12px;font-weight:800;color:#0f172a;">🏬 Yahoo!ショップ別 実売価格比較（全${profile.stockCount}件中 上位${Math.min(4, listings.length)}店）</span>${savingsBadge}</div><div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-family:sans-serif;"><thead><tr style="background:#e2e8f0;color:#334155;font-size:11px;"><th style="padding:4px 8px;text-align:left;">ショップ名</th><th style="padding:4px 8px;text-align:right;">販売価格</th><th style="padding:4px 8px;text-align:right;">最安比</th><th style="padding:4px 8px;text-align:center;">商品ページ</th></tr></thead><tbody>${rowsHtml}</tbody></table></div></div>`;
  }

  const bidLabel = evidence?.buybackSource
    ? `公式買取(${evidence.buybackSource}):`
    : '買取上限目安:';
  const priceRowHtml = hasBuyback
    ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px 0;"><div style="padding:5px 9px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;color:#334155;">実売最安: <strong style="color:#0f172a;">${escapeHtml(formatYen(profile.askPrice))}</strong></div><div style="padding:5px 9px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;color:#334155;">他店/フリマ中央: <strong style="color:#1e40af;">${escapeHtml(formatYen(profile.midPrice))}</strong></div><div style="padding:5px 9px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;font-size:12px;color:#166534;">${escapeHtml(bidLabel)} <strong style="color:#15803d;">${escapeHtml(formatYen(profile.bidPrice))}</strong></div></div>`
    : `<div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px 0;"><div style="padding:5px 9px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;color:#334155;">実売最安: <strong style="color:#0f172a;">${escapeHtml(formatYen(profile.askPrice))}</strong></div><div style="padding:5px 9px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;color:#334155;">ショップ中央値: <strong style="color:#1e40af;">${escapeHtml(formatYen(evidence?.shopMedianPrice ?? profile.midPrice))}</strong></div></div>`;

  return `<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;padding:15px 16px;margin:12px 0;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 2px 8px rgba(15,23,42,0.04);">${thumbHtml}<div style="flex:1 1 280px;"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px;"><span style="font-size:16.5px;font-weight:900;color:#0f172a;">${escapeHtml(logicalCard.name)}</span><span style="font-size:12px;color:#475569;font-weight:700;">[${escapeHtml(physicalCard.setCode)} ${escapeHtml(physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}]</span>${statusBadge}${renderChangeBadge(profile.change30dPct)}</div><div style="font-size:11.5px;color:#64748b;margin-bottom:8px;">収録: ${escapeHtml(physicalCard.setName)}（${escapeHtml(physicalCard.releaseDate)}発売） ／ レギュ: ${escapeHtml(profile.regulationRisk)} ／ 出典: ${escapeHtml(profile.quoteSourceLabel)}</div>${analysisHtml}${priceRowHtml}${shopCompareHtml}${renderCardCtaButtons(links, officialUrl, evidence?.shopName ?? null)}</div></div>`;
}

export function renderShopDealTable(
  profiles: CardFinancialProfile[],
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  title: string = '🛒 ショップ選びでこんなに違う！実売価格差ランキング（Yahoo!実測）',
  anchorId?: string,
  subtitle: string = '同じ美品シングルでも出品ショップによって数千円の価格差がある銘柄を抽出',
): string {
  const dealCandidates = profiles
    .map((p) => {
      const ev = p.physicalCard.marketEvidence;
      const listings = ev?.shopListings ?? [];
      if (!ev?.isLive || listings.length < 2 || !p.askPrice || p.askPrice <= 0) {
        return null;
      }
      const shopMax = ev.shopMaxPrice ?? listings[listings.length - 1].price;
      const shopMedian = ev.shopMedianPrice ?? listings[Math.floor(listings.length / 2)].price;
      const maxGapYen = Math.max(0, shopMax - p.askPrice);
      return {
        profile: p,
        shopName: ev.shopName ?? listings[0].shopName,
        minPrice: p.askPrice,
        shopMedian,
        shopMax,
        maxGapYen,
        listingCount: p.stockCount,
        shopUrl: wrapYahooAffiliateUrl(ev.evidenceUrl ?? listings[0].url, affiliateConfig),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null && x.maxGapYen > 0)
    .sort((a, b) => b.maxGapYen - a.maxGapYen)
    .slice(0, 8);

  if (dealCandidates.length === 0) return '';

  const rows: TableCell[][] = dealCandidates.map((item) => {
    const p = item.profile;
    const rarityLabel = RARITY_LABELS[p.physicalCard.rarity] ?? p.physicalCard.rarity;
    return [
      {
        html: `<strong>${escapeHtml(p.logicalCard.name)}</strong><br/><span style="font-size:11px;color:#64748b;">${escapeHtml(p.physicalCard.setCode)} ${escapeHtml(p.physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}</span>`,
      },
      {
        html: `<strong style="color:#15803d;">${escapeHtml(formatYen(item.minPrice))}</strong><br/><span style="font-size:11px;color:#475569;">${escapeHtml(item.shopName)}</span>`,
        align: 'right',
      },
      { text: formatYen(item.shopMedian), align: 'right' },
      {
        html: renderSignalBadge(`最大 -${formatYen(item.maxGapYen)}安い`, 'green'),
        align: 'center',
      },
      { text: `${item.listingCount}件`, align: 'center' },
      {
        html: `<a href="${escapeHtml(item.shopUrl)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:4px 9px;background:#0f172a;color:#fbbf24;border-radius:5px;font-size:11.5px;font-weight:700;text-decoration:none;white-space:nowrap;">最安を確認 ▶</a>`,
        align: 'center',
      },
    ];
  });

  return `${renderSectionHeading(title, subtitle, anchorId)}${renderResponsiveTable(
    [
      { label: 'カード名 / 型番' },
      { label: '最安ショップ(実売)', align: 'right' },
      { label: '他店中央値', align: 'right' },
      { label: '最高値との差額', align: 'center' },
      { label: '有効在庫', align: 'center' },
      { label: '最安リンク', align: 'center' },
    ],
    rows,
  )}`;
}

const FEED_CATEGORY_BADGE: Record<
  FeedSourceCategory,
  { label: string; tone: 'blue' | 'green' | 'amber' | 'slate' }
> = {
  official: { label: '公式', tone: 'amber' },
  deck: { label: '大会', tone: 'blue' },
  shop: { label: '専門店', tone: 'green' },
  news: { label: 'ニュース', tone: 'amber' },
  community: { label: 'note', tone: 'slate' },
  global: { label: '海外', tone: 'blue' },
};

function renderFeedSourceCell(item: FeedArticleItem): string {
  const cat = item.sourceCategory ?? 'deck';
  const meta = FEED_CATEGORY_BADGE[cat] ?? FEED_CATEGORY_BADGE.deck;
  return `${renderSignalBadge(meta.label, meta.tone)}<div style="font-size:10px;color:#475569;margin-top:2px;font-weight:700;">${escapeHtml(item.sourceName)}</div>`;
}

export function renderLiveTournamentNewsSection(
  limitless: LiveLimitlessSnapshot,
  feeds: LiveFeedsSnapshot,
  anchorId?: string,
): string {
  const recentFeeds = selectBalancedFeedItems(feeds, 10);
  const activeSourceCount = new Set((feeds.items ?? []).map((i) => i.sourceId)).size;
  const topDecks = (limitless.topDecks ?? []).slice(0, 5);
  const recentTournaments = (limitless.tournaments ?? []).slice(0, 4);

  const feedRows: TableCell[][] = recentFeeds.map((item) => [
    { text: item.publishedAt.slice(0, 10), align: 'center' },
    { html: renderFeedSourceCell(item), align: 'center' },
    {
      html: `<a href="${escapeHtml(item.link)}" target="_blank" rel="nofollow noopener noreferrer" style="color:#1e40af;font-weight:700;text-decoration:none;">${escapeHtml(item.title)}</a>`,
    },
  ]);

  const tournamentRows: TableCell[][] = recentTournaments.map((t) => [
    { text: t.date.slice(0, 10), align: 'center' },
    {
      html: `<a href="${escapeHtml(t.url)}" target="_blank" rel="nofollow noopener noreferrer" style="color:#0f172a;font-weight:700;text-decoration:none;">${escapeHtml(t.name)}</a>`,
    },
    { text: `${t.players}名`, align: 'right' },
    { html: renderSignalBadge(t.winnerDeck ?? '集計中', 'amber'), align: 'center' },
  ]);

  const deckShareChips = topDecks
    .map(
      (d) =>
        `<a href="${escapeHtml(d.url)}" target="_blank" rel="nofollow noopener noreferrer" style="display:inline-block;padding:6px 11px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;text-decoration:none;color:#0f172a;font-size:12px;"><strong>${escapeHtml(d.deckName)}</strong> <span style="color:#1d4ed8;font-weight:800;">${d.sharePct.toFixed(1)}%</span> <span style="color:#64748b;font-size:11px;">(優勝${d.wins} / TOP8 ${d.top8})</span></a>`,
    )
    .join('');

  return `${renderSectionHeading(
    '🏆 最新大会・環境トレンド速報（国内外RSS × 海外Limitless集計）',
    `国内外${activeSourceCount}媒体RSS最新記事 ＋ 海外直近${limitless.sampleTournaments}大会（延べ${limitless.samplePlayers}名）の優勝デッキ`,
    anchorId,
  )}${
    feedRows.length > 0
      ? renderResponsiveTable(
          [
            { label: '日付', align: 'center' },
            { label: '区分 / 媒体', align: 'center' },
            { label: '最新大会・新弾・環境記事（クリックで元記事へ）' },
          ],
          feedRows,
        )
      : ''
  }${
    deckShareChips
      ? `<div style="margin:12px 0;padding:12px 14px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:8px;">🌍 海外直近大会の上位アーキタイプ分布（Limitless TCG）</div><div style="display:flex;flex-wrap:wrap;gap:8px;">${deckShareChips}</div></div>`
      : ''
  }${
    tournamentRows.length > 0
      ? renderResponsiveTable(
          [
            { label: '開催日', align: 'center' },
            { label: '大会名' },
            { label: '参加人数', align: 'right' },
            { label: '優勝デッキ', align: 'center' },
          ],
          tournamentRows,
        )
      : ''
  }`;
}

function renderIntelBucketTable(
  heading: string,
  items: FeedArticleItem[],
): string {
  if (items.length === 0) return '';
  const rows: TableCell[][] = items.slice(0, 6).map((item) => [
    { text: item.publishedAt.slice(0, 10), align: 'center' },
    { html: renderFeedSourceCell(item), align: 'center' },
    {
      html: `<a href="${escapeHtml(item.link)}" target="_blank" rel="nofollow noopener noreferrer" style="color:#1e40af;font-weight:700;text-decoration:none;">${escapeHtml(item.title)}</a>`,
    },
  ]);

  return `<div style="margin:12px 0 4px 0;font-size:13.5px;font-weight:800;color:#0f172a;">${escapeHtml(heading)}</div>${renderResponsiveTable(
    [
      { label: '日付', align: 'center' },
      { label: '区分 / 媒体', align: 'center' },
      { label: 'ヘッドライン（外部一次ソースへ）' },
    ],
    rows,
  )}`;
}

export function renderMultiSourceIntelDigestSection(
  feeds: LiveFeedsSnapshot,
  anchorId?: string,
): string {
  const intel = summarizeFeedIntelligence(feeds);
  if (intel.totalItemCount === 0) {
    return '';
  }

  const officialAndNews = [...intel.byCategory.official, ...intel.byCategory.news].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
  const deckAndShop = [...intel.byCategory.deck, ...intel.byCategory.shop].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
  const communityAndGlobal = [...intel.byCategory.community, ...intel.byCategory.global].sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt),
  );

  return `${renderSectionHeading(
    '📡 国内外ポケカ多系統ニュースレーダー（RSS / Atom 自動収集）',
    `稼働 ${intel.activeSourceCount} 媒体・計 ${intel.totalItemCount} 件の一次情報を分野別に整理（公式・抽選・大会・専門店・note・海外）`,
    anchorId,
  )}${renderIntelBucketTable(
    '1. 公式お知らせ・新弾・抽選販売ニュース（ポケカ公式 / 4Gamer / インサイド / GAME Watch / 総合）',
    officialAndNews,
  )}${renderIntelBucketTable(
    '2. 国内大会優勝レシピ＆専門店コラム（ポケカ飯 / ポケカブック / ポケカードラボ / 晴れる屋2）',
    deckAndShop,
  )}${renderIntelBucketTable(
    '3. コミュニティ考察（note）＆海外TCG速報（PokéBeach）',
    communityAndGlobal,
  )}`;
}

export function renderBookoffBuybackSection(
  snapshot: LiveBookoffSnapshot,
  limit: number = 12,
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  anchorId?: string,
): string {
  const items = (snapshot.items ?? []).slice(0, limit);
  if (items.length === 0) {
    return '';
  }

  const rows: TableCell[][] = items.map((item, idx) => {
    const metaParts = [
      item.rarity ?? '-',
      item.cardNumber ? `[${item.cardNumber}]` : '',
      item.setCode ?? '',
      item.setName ?? '',
    ].filter(Boolean);
    return [
      { text: `${idx + 1}`, align: 'center' },
      { html: `<strong>${escapeHtml(item.title)}</strong>` },
      { html: `<span style="font-size:12px;color:#475569;">${escapeHtml(metaParts.join(' '))}</span>` },
      {
        html: `<strong style="color:#15803d;">${escapeHtml(formatYen(item.buybackPrice))}</strong>`,
        align: 'right',
      },
    ];
  });

  const bookoffOffer = getBuybackAffiliateOffers(affiliateConfig).find((o) => o.id === 'bookoff');
  const ctaHtml = bookoffOffer
    ? `<div style="margin:10px 0 18px 0;padding:12px 14px;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;"><div style="font-size:12px;color:#475569;line-height:1.55;"><div>※ 出典: <a href="${escapeHtml(snapshot.sourceUrl)}" target="_blank" rel="nofollow noopener noreferrer" style="color:#1e40af;font-weight:700;">BOOKOFF公式 トレカ高価買取リスト</a>（公式サイト更新日: ${escapeHtml(snapshot.sourceUpdatedDate ?? '-')} ／ 全${snapshot.totalPokemonItems}件中 上位${items.length}件を表示）</div><div>※ 店舗や状態により買取価格は異なります。買取価格は予告なく変更される場合があります。</div></div><div style="flex-shrink:0;"><a href="${escapeHtml(bookoffOffer.url)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:9px 14px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);color:#fbbf24;border:1px solid #f59e0b;border-radius:6px;text-decoration:none;font-size:12.5px;font-weight:800;">📘 ブックオフ公式宅配買取で見積もる (PR) ▶</a>${
        bookoffOffer.beaconUrl
          ? `<img src="${escapeHtml(bookoffOffer.beaconUrl)}" width="1" height="1" alt="" style="width:1px;height:1px;border:0;display:inline;" />`
          : ''
      }</div></div>`
    : '';

  return `${renderSectionHeading(
    '📘 ブックオフ公式 高価買取リスト（ポケモンカード最新実測）',
    `公式サイト掲載${snapshot.totalPokemonItems}件から高額買取上位${items.length}枚を自動集計`,
    anchorId,
  )}${renderResponsiveTable(
    [
      { label: '#', align: 'center' },
      { label: 'カード名' },
      { label: 'レアリティ・収録パック' },
      { label: '公式買取価格', align: 'right' },
    ],
    rows,
  )}${ctaHtml}`;
}

export function renderCrossCheckLinksBox(
  title: string,
  links: CrossCheckLink[],
  subtitle: string = '各相場サイト・大会データベースで最新実勢を直接照合できる横断リンク（非公式連携・テキストリンク）',
  anchorId?: string,
): string {
  const idAttr = anchorId ? ` id="${escapeHtml(anchorId)}"` : '';
  const chipsHtml = links
    .map(
      (link) =>
        `<a href="${escapeHtml(link.url)}" target="_blank" rel="nofollow noopener noreferrer" style="display:inline-block;padding:6px 10px;background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;text-decoration:none;color:#0f172a;font-size:12px;line-height:1.4;"><strong style="color:#1e293b;">${escapeHtml(link.name)}</strong> <span style="display:inline-block;padding:1px 5px;background:#e2e8f0;color:#475569;border-radius:4px;font-size:10px;font-weight:700;">${escapeHtml(link.badge)}</span><div style="font-size:10px;color:#64748b;margin-top:2px;">${escapeHtml(link.description)}</div></a>`,
    )
    .join('');

  return `<div${idAttr} style="margin:18px 0;padding:14px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(title)}</div><div style="font-size:12px;color:#64748b;margin:3px 0 10px 0;">${escapeHtml(subtitle)}</div><div style="display:flex;flex-wrap:wrap;gap:8px;">${chipsHtml}</div></div>`;
}

const DECK_CATEGORY_ORDER: readonly CardCategory[] = [
  'pokemon',
  'goods',
  'tool',
  'supporter',
  'stadium',
  'energy',
];

export function renderDeckShoppingGuideBox(
  costResult: DeckCostResult,
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  anchorId?: string,
): string {
  const idAttr = anchorId ? ` id="${escapeHtml(anchorId)}"` : '';
  const tierA = costResult.items.filter(
    (item) => item.unitPrice >= 500 || item.logicalCard.isAceSpec,
  );
  const tierB = costResult.items.filter(
    (item) =>
      !item.logicalCard.isAceSpec && item.unitPrice >= 100 && item.unitPrice < 500,
  );
  const tierC = costResult.items.filter(
    (item) => !item.logicalCard.isAceSpec && item.unitPrice < 100,
  );

  const summarizeTier = (list: DeckCostLineItem[]) => ({
    kindCount: list.length,
    cardCount: list.reduce((s, i) => s + i.requiredCount, 0),
    subtotal: list.reduce((s, i) => s + i.lineTotalCost, 0),
    sampleNames: list
      .slice()
      .sort((a, b) => b.lineTotalCost - a.lineTotalCost)
      .slice(0, 3)
      .map((i) => `${i.logicalCard.name}×${i.requiredCount}`)
      .join(' / '),
  });

  const sumA = summarizeTier(tierA);
  const sumB = summarizeTier(tierB);
  const sumC = summarizeTier(tierC);

  const cardbellUrl = affiliateConfig.shops.cardbellUrl || 'https://www.ka-nabell.com/';
  const cardbellBeacon = affiliateConfig.shops.cardbellBeaconUrl
    ? `<img src="${escapeHtml(affiliateConfig.shops.cardbellBeaconUrl)}" width="1" height="1" alt="" style="width:1px;height:1px;border:0;display:inline;" />`
    : '';

  const tierRows = [
    {
      badge: '🔴 優先度A（最優先・核＆高額枠 / 単価500円以上・ACE SPEC）',
      bg: '#fef2f2',
      border: '#fca5a5',
      titleColor: '#991b1b',
      summary: sumA,
      tip: 'デッキの軸となるexやACE SPEC。実店舗在庫が切れやすいため、まずYahoo!/Amazonで単品最安を確保するのが得策です。',
    },
    {
      badge: '🟡 優先度B（中核・汎用パーツ / 単価100〜499円）',
      bg: '#fffbeb',
      border: '#fcd34d',
      titleColor: '#92400e',
      summary: sumB,
      tip: 'ボール・汎用サポート・進化ラインなど他デッキにも使い回せる資産パーツ。同じショップでまとめ買いすると送料を抑えられます。',
    },
    {
      badge: '🟢 優先度C（低単価・ストレージ＆基本エネ / 単価100円未満）',
      bg: '#f0fdf4',
      border: '#86efac',
      titleColor: '#166534',
      summary: sumC,
      tip: '基本エネルギーや汎用ノーマル枠。単品通販の送料負けを防ぐため、カードショップのストレージコーナーや専門通販の同梱が効率的です。',
    },
  ];

  const cardsHtml = tierRows
    .map(
      (row) =>
        `<div style="padding:11px 13px;background:${row.bg};border:1px solid ${row.border};border-radius:8px;margin-bottom:8px;"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;"><span style="font-size:13px;font-weight:800;color:${row.titleColor};">${escapeHtml(row.badge)}</span><span style="font-size:12.5px;font-weight:800;color:#0f172a;">${row.summary.kindCount}種 ${row.summary.cardCount}枚 ／ 小計 ${escapeHtml(formatYen(row.summary.subtotal))}</span></div><div style="font-size:12px;color:#334155;margin-bottom:3px;"><strong>主な該当:</strong> ${escapeHtml(row.summary.sampleNames || '該当なし')}</div><div style="font-size:11.5px;color:#475569;line-height:1.5;">${escapeHtml(row.tip)}</div></div>`,
    )
    .join('');

  return `<div${idAttr} style="margin:16px 0 18px 0;padding:15px 16px;background:#f8fafc;border:2px solid #cbd5e1;border-radius:10px;"><div style="font-size:15px;font-weight:800;color:#0f172a;margin-bottom:4px;">🛒 効率よく揃える！3段階・購入優先度ナビ（全${costResult.totalCount}枚 合計目安: ${escapeHtml(formatYen(costResult.totalCost))}）</div><div style="font-size:12px;color:#475569;margin-bottom:10px;">バラバラに買うと送料が嵩みやすいため、「単価の高い核」と「専門通販のまとめ買い」を分けるのが最安構築のコツです。</div>${cardsHtml}<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:12px;color:#1e293b;line-height:1.5;"><strong>まとめ買い推奨:</strong> トレカ専門通販なら状態ランクを確認しつつ汎用パーツを一括注文して送料を圧縮できます。</div><a href="${escapeHtml(cardbellUrl)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:8px 14px;background:#0f172a;color:#fbbf24;border:1px solid #f59e0b;text-decoration:none;border-radius:6px;font-size:12.5px;font-weight:800;white-space:nowrap;">カーナベルでパーツをまとめて探す ▶</a>${cardbellBeacon}</div></div>`;
}

export function renderDeckCoreShoppingCards(
  items: DeckCostLineItem[],
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  anchorId?: string,
): string {
  const sorted = [...items]
    .sort((a, b) => {
      const scoreA = a.lineTotalCost + (a.logicalCard.isAceSpec ? 3000 : 0);
      const scoreB = b.lineTotalCost + (b.logicalCard.isAceSpec ? 3000 : 0);
      return scoreB - scoreA;
    })
    .slice(0, 4);

  if (sorted.length === 0) return '';

  const idAttr = anchorId ? ` id="${escapeHtml(anchorId)}"` : '';
  const cardsHtml = sorted
    .map((item) => {
      const { logicalCard, selectedPhysical } = item;
      const evidence = selectedPhysical.marketEvidence;
      const hasThumb = Boolean(
        evidence?.isLive &&
          evidence.thumbnailUrl &&
          (evidence.sourceType === 'yahoo_api' || evidence.sourceType === 'rakuten_api'),
      );
      const links = buildDeckCardBuyLinks(
        logicalCard.name,
        selectedPhysical.setCode,
        selectedPhysical.cardNumber,
        evidence?.isLive ? evidence.evidenceUrl : null,
        affiliateConfig,
      );
      const yahooHref = links.evidenceUrl ?? links.yahooUrl;
      const rarityLabel = RARITY_LABELS[selectedPhysical.rarity] ?? selectedPhysical.rarity;
      const prob = buildCopyProbabilityStats(item.requiredCount);

      const mediaHtml = hasThumb
        ? `<a href="${escapeHtml(yahooHref)}" target="_blank" rel="${SPONSORED_REL}" style="display:block;flex:0 0 92px;text-align:center;"><img src="${escapeHtml(evidence!.thumbnailUrl!)}" alt="${escapeHtml(logicalCard.name)}" style="width:92px;height:128px;object-fit:contain;border-radius:6px;background:#ffffff;border:1px solid #e2e8f0;padding:2px;" /></a>`
        : `<div style="flex:0 0 92px;height:128px;display:flex;flex-direction:column;justify-content:space-between;padding:8px;box-sizing:border-box;border-radius:6px;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);color:#f8fafc;border:1px solid #f59e0b;"><span style="font-size:10px;font-weight:700;color:#fbbf24;">${escapeHtml(selectedPhysical.setCode)}</span><span style="font-size:11px;font-weight:800;line-height:1.25;text-align:center;">${escapeHtml(logicalCard.name)}</span><span style="font-size:9px;color:#cbd5e1;text-align:center;">${escapeHtml(rarityLabel)}</span></div>`;

      return `<div style="flex:1 1 320px;display:flex;gap:12px;padding:12px;background:#ffffff;border:1px solid #cbd5e1;border-radius:9px;box-shadow:0 1px 4px rgba(15,23,42,0.05);">${mediaHtml}<div style="flex:1 1 auto;min-width:0;"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:4px;"><div style="font-size:14.5px;font-weight:800;color:#0f172a;">${escapeHtml(logicalCard.name)} <span style="color:#1d4ed8;">×${item.requiredCount}枚</span></div>${renderSignalBadge(prob.badgeText, 'blue')}</div><div style="font-size:11px;color:#64748b;margin:2px 0 6px 0;">${escapeHtml(selectedPhysical.setCode)} ${escapeHtml(selectedPhysical.cardNumber)} (${escapeHtml(rarityLabel)}) ／ 単価 ${escapeHtml(formatYen(item.unitPrice))} → 小計 <strong>${escapeHtml(formatYen(item.lineTotalCost))}</strong></div><div style="font-size:11.5px;color:#334155;line-height:1.45;margin-bottom:8px;">${escapeHtml(logicalCard.roleSummary)}</div><div style="display:flex;flex-wrap:wrap;gap:6px;"><a href="${escapeHtml(yahooHref)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:6px 10px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;text-decoration:none;border-radius:5px;font-size:11.5px;font-weight:800;">🛒 Yahoo!最安を見る</a><a href="${escapeHtml(links.amazonUrl)}" target="_blank" rel="${SPONSORED_REL}" style="display:inline-block;padding:6px 10px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;text-decoration:none;border-radius:5px;font-size:11.5px;font-weight:800;">Amazonで探す</a></div></div></div>`;
    })
    .join('');

  return `<div${idAttr} style="margin:14px 0 18px 0;"><div style="display:flex;flex-wrap:wrap;gap:12px;">${cardsHtml}</div></div>`;
}

export function renderDeckFullShoppingListTable(
  costResult: DeckCostResult,
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  anchorId?: string,
): string {
  const idAttr = anchorId ? ` id="${escapeHtml(anchorId)}"` : '';
  const tdStyle = 'padding:5px 7px;border-bottom:1px solid #e2e8f0';
  const thStyle = 'padding:7px;background:#1e293b;color:#f8fafc;font-size:12px;font-weight:700;white-space:nowrap';
  const yBtnStyle = 'display:inline-block;padding:2px 6px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;text-decoration:none;border-radius:3px;font-size:11px;font-weight:700';
  const aBtnStyle = 'display:inline-block;padding:2px 6px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;text-decoration:none;border-radius:3px;font-size:11px;font-weight:700';

  const bodyRowsHtml = DECK_CATEGORY_ORDER.map((category) => {
    const groupItems = costResult.items.filter(
      (item) => item.logicalCard.category === category,
    );
    if (groupItems.length === 0) return '';

    const groupCount = groupItems.reduce((s, i) => s + i.requiredCount, 0);
    const groupSubtotal = groupItems.reduce((s, i) => s + i.lineTotalCost, 0);
    const catLabel = CATEGORY_LABELS[category];

    const dividerRow = `<tr style="background:#f1f5f9"><td colspan="4" style="padding:5px 8px;font-size:12px;font-weight:800;color:#0f172a;border-bottom:1px solid #cbd5e1">${escapeHtml(catLabel)}（${groupCount}枚） — 小計 ${escapeHtml(formatYen(groupSubtotal))}</td></tr>`;

    const itemRows = groupItems
      .map((item, idx) => {
        const { logicalCard, selectedPhysical } = item;
        const evidence = selectedPhysical.marketEvidence;
        const links = buildDeckCardBuyLinks(
          logicalCard.name,
          selectedPhysical.setCode,
          selectedPhysical.cardNumber,
          evidence?.isLive ? evidence.evidenceUrl : null,
          affiliateConfig,
        );
        const yahooHref = links.evidenceUrl ?? links.yahooUrl;
        const prob = buildCopyProbabilityStats(item.requiredCount);
        const rarityLabel = RARITY_LABELS[selectedPhysical.rarity] ?? selectedPhysical.rarity;
        const regBadge = logicalCard.isBasicEnergy
          ? '基本'
          : `${logicalCard.regulationMark}`;
        const rowBg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';

        return `<tr style="background:${rowBg}"><td style="${tdStyle}"><strong>${escapeHtml(logicalCard.name)}</strong> <span style="font-size:10px;color:#475569">[${escapeHtml(regBadge)}/${escapeHtml(selectedPhysical.setCode)} ${escapeHtml(rarityLabel)}]</span></td><td style="${tdStyle};text-align:center;white-space:nowrap"><strong>${item.requiredCount}枚</strong><div style="font-size:10px;color:#2563eb">${escapeHtml(prob.badgeText)}</div></td><td style="${tdStyle};text-align:right;white-space:nowrap"><strong>${escapeHtml(formatYen(item.lineTotalCost))}</strong><div style="font-size:10px;color:#64748b">(@${escapeHtml(formatYen(item.unitPrice))})</div></td><td style="${tdStyle};text-align:center;white-space:nowrap"><a href="${escapeHtml(yahooHref)}" target="_blank" rel="${SPONSORED_REL}" style="${yBtnStyle}">Yahoo!</a> <a href="${escapeHtml(links.amazonUrl)}" target="_blank" rel="${SPONSORED_REL}" style="${aBtnStyle}">Amazon</a></td></tr>`;
      })
      .join('');

    return `${dividerRow}${itemRows}`;
  }).join('');

  const breakdownSummary = DECK_CATEGORY_ORDER.map((cat) => {
    const cnt = costResult.items
      .filter((i) => i.logicalCard.category === cat)
      .reduce((s, i) => s + i.requiredCount, 0);
    return `${CATEGORY_LABELS[cat]}${cnt}枚`;
  }).join(' ／ ');

  return `<div${idAttr} style="margin:12px 0 18px 0"><div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px"><table style="width:100%;border-collapse:collapse;min-width:480px;font-family:sans-serif;font-size:12px;color:#1e293b"><thead><tr><th style="${thStyle};text-align:left">カード名 / 型番</th><th style="${thStyle};text-align:center">枚数 / 確率</th><th style="${thStyle};text-align:right">目安(計/単価)</th><th style="${thStyle};text-align:center">購入</th></tr></thead><tbody>${bodyRowsHtml}</tbody></table></div><div style="padding:10px 14px;background:#0f172a;color:#f8fafc;border-radius:8px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px"><div style="font-size:12px;color:#cbd5e1"><strong>60枚内訳（配置学順）:</strong> ${escapeHtml(breakdownSummary)}</div><div style="font-size:15px;font-weight:900;color:#fbbf24">全${costResult.totalCount}枚 通常版合計目安: ${escapeHtml(formatYen(costResult.totalCost))}</div></div></div>`;
}

export function renderDeckProbabilitySummaryBox(
  blueprint: DeckGuideBlueprint,
  deck: DeckArchetype,
  anchorId?: string,
): string {
  const idAttr = anchorId ? ` id="${escapeHtml(anchorId)}"` : '';
  const mulligan = computeDeckMulliganStats(blueprint.basicPokemonCount, 60);

  const hitCount = deck.cards
    .filter((c) => blueprint.hitCardIds.includes(c.logicalCardId))
    .reduce((sum, c) => sum + c.count, 0);
  const hit7 = probAtLeastOne(60, hitCount, 7);
  const hit8 = probAtLeastOne(60, hitCount, 8);

  const comboHtml = blueprint.comboReference
    ? (() => {
        const combo7 = probBothInDraw(
          60,
          blueprint.comboReference.copiesA,
          blueprint.comboReference.copiesB,
          7,
        );
        const combo8 = probBothInDraw(
          60,
          blueprint.comboReference.copiesA,
          blueprint.comboReference.copiesB,
          8,
        );
        return `<div style="margin-top:10px;padding:10px 12px;background:#fffbeb;border:1px solid #fcd34d;border-radius:7px;font-size:12.5px;color:#78350f;line-height:1.6;"><strong>⚡ 2枚コンボ同時初手率（上振れルート切り分け）:</strong> 「${escapeHtml(blueprint.comboReference.labelA)}(${blueprint.comboReference.copiesA}枚) ＋ ${escapeHtml(blueprint.comboReference.labelB)}(${blueprint.comboReference.copiesB}枚)」が両方揃う確率は初手7枚で <strong>${combo7.toFixed(2)}%</strong>（ドロー込み8枚で <strong>${combo8.toFixed(2)}%</strong>）。${escapeHtml(blueprint.comboReference.note)}</div>`;
      })()
    : '';

  const copyRefRows: TableCell[][] = [4, 3, 2, 1].map((copies) => {
    const s = buildCopyProbabilityStats(copies, 60);
    return [
      { text: `${copies}枚採用`, align: 'center' },
      { text: `${s.opening7Pct.toFixed(2)}%`, align: 'right' },
      { text: `${s.opening8Pct.toFixed(2)}%`, align: 'right' },
      { text: `${s.atLeastOnePrizedPct.toFixed(2)}%`, align: 'right' },
      { text: `${s.allPrizedPct.toFixed(2)}%`, align: 'right' },
    ];
  });

  return `<div${idAttr} style="margin:14px 0 18px 0;padding:14px 16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;"><div style="font-size:14.5px;font-weight:800;color:#1e3a8a;margin-bottom:8px;">📐 超幾何分布に基づく初手・サイド落ち確率データ（60枚デッキ厳密値）</div><div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:10px;"><div style="flex:1 1 200px;padding:10px 12px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:11px;color:#64748b;">たねポケモン総数 (${mulligan.basicPokemonCount}枚)</div><div style="font-size:18px;font-weight:900;color:#0f172a;">初手たね率 ${mulligan.hasBasicOpening7Pct.toFixed(2)}%</div><div style="font-size:11px;color:#475569;">マリガン（引き直し）率: ${mulligan.mulliganPct.toFixed(2)}%</div></div><div style="flex:1 1 240px;padding:10px 12px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:11px;color:#64748b;">${escapeHtml(blueprint.hitCardGroupLabel)}</div><div style="font-size:18px;font-weight:900;color:#1d4ed8;">当たり札 ${hitCount}枚 → 8枚確認 ${hit8.toFixed(2)}%</div><div style="font-size:11px;color:#475569;">初手7枚時点での到達率: ${hit7.toFixed(2)}%（サポート除外合算）</div></div></div>${comboHtml}<div style="font-size:12px;font-weight:700;color:#1e3a8a;margin-top:10px;">採用枚数別の初手到達率・サイド落ち早見表</div>${renderResponsiveTable(
    [
      { label: '採用枚数', align: 'center' },
      { label: '初手7枚で1枚以上', align: 'right' },
      { label: '8枚(ドロー込)', align: 'right' },
      { label: '1枚以上サイド落ち', align: 'right' },
      { label: '全枚数サイド落ち', align: 'right' },
    ],
    copyRefRows,
  )}</div>`;
}

export function renderHighValueReportCardGallery(
  cards: CurrentHighValueCardEntry[],
  thumbnails: LiveReportThumbnailsSnapshot,
  affiliateConfig: AffiliateConfig = EMPTY_AFFILIATE_CONFIG,
  anchorId?: string,
): string {
  const idAttr = anchorId ? ` id="${escapeHtml(anchorId)}"` : '';
  const cardStyle = 'flex:1 1 300px;display:flex;gap:10px;padding:10px;background:#ffffff;border:1px solid #cbd5e1;border-radius:9px';
  const yBtn = 'display:inline-block;padding:4px 8px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;text-decoration:none;border-radius:4px;font-size:11px;font-weight:700';
  const aBtn = 'display:inline-block;padding:4px 8px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;text-decoration:none;border-radius:4px;font-size:11px;font-weight:700';

  const itemsHtml = cards
    .map((c) => {
      const thumbEntry = thumbnails.cards[c.id];
      const links = buildDeckCardBuyLinks(
        c.cardName.replace(/（[^）]*）/g, '').trim(),
        c.setCode,
        c.cardNumber,
        thumbEntry?.evidenceUrl ?? null,
        affiliateConfig,
      );
      const yahooHref = links.evidenceUrl ?? links.yahooUrl;
      const tierBadge =
        c.tier === 'S'
          ? renderSignalBadge(`${c.rank}位 / Tier S`, 'amber')
          : renderSignalBadge(`${c.rank}位 / Tier A`, 'blue');

      const imgHtml = thumbEntry?.thumbnailUrl
        ? `<a href="${escapeHtml(yahooHref)}" target="_blank" rel="${SPONSORED_REL}" style="flex:0 0 118px;display:block;text-align:center"><img src="${escapeHtml(thumbEntry.thumbnailUrl)}" alt="${escapeHtml(c.cardName)} ポケモンカード" style="width:118px;height:165px;object-fit:contain;border-radius:6px;background:#f8fafc;border:1px solid #cbd5e1;padding:2px" /></a>`
        : `<div style="flex:0 0 118px;height:165px;display:flex;flex-direction:column;justify-content:space-between;padding:8px;box-sizing:border-box;border-radius:6px;background:#0f172a;color:#f8fafc;border:1px solid #f59e0b"><span style="font-size:10px;color:#fbbf24;font-weight:700">${escapeHtml(c.setCode)}</span><span style="font-size:11px;font-weight:800;text-align:center">${escapeHtml(c.cardName)}</span><span style="font-size:9px;color:#cbd5e1;text-align:center">${escapeHtml(c.cardNumber)}</span></div>`;

      const liveNote = thumbEntry
        ? `<div style="font-size:10.5px;color:#15803d;font-weight:700;margin:2px 0">Yahoo!実売例: ${escapeHtml(formatYen(thumbEntry.shopMinPrice))} (${escapeHtml(thumbEntry.shopName)})</div>`
        : '';

      return `<div style="${cardStyle}">${imgHtml}<div style="flex:1 1 auto;min-width:0"><div style="margin-bottom:3px">${tierBadge}</div><div style="font-size:14px;font-weight:800;color:#0f172a;line-height:1.3">${escapeHtml(c.cardName)}</div><div style="font-size:10.5px;color:#64748b;margin:2px 0 4px 0">${escapeHtml(c.setName)} [${escapeHtml(c.cardNumber)} / ${escapeHtml(c.releaseYm)}]</div><div style="font-size:11.5px;color:#1e293b;line-height:1.45">素体販売: <strong>${escapeHtml(c.rawSellRange)}</strong><br/>素体買取: <strong>${escapeHtml(c.rawBuybackRange)}</strong><br/>PSA10: <strong>${escapeHtml(c.psa10Range)}</strong></div>${liveNote}<div style="font-size:11px;color:#475569;margin:3px 0 6px 0;line-height:1.4">${escapeHtml(c.highlightNote)}</div><div><a href="${escapeHtml(yahooHref)}" target="_blank" rel="${SPONSORED_REL}" style="${yBtn}">Yahoo!実物を見る</a> <a href="${escapeHtml(links.amazonUrl)}" target="_blank" rel="${SPONSORED_REL}" style="${aBtn}">Amazon</a></div></div></div>`;
    })
    .join('');

  return `<div${idAttr} style="margin:12px 0 18px 0"><div style="display:flex;flex-wrap:wrap;gap:10px">${itemsHtml}</div></div>`;
}

export function renderPreviewDocument(article: GeneratedArticle): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(article.title)} - プレビュー</title>
</head>
<body style="margin:0;padding:24px 16px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif;color:#0f172a;">
  <main style="max-width:780px;margin:0 auto;background:#ffffff;padding:24px;border-radius:12px;box-shadow:0 4px 20px rgba(15,23,42,0.08);">
    <div style="font-size:12px;color:#64748b;margin-bottom:8px;">カテゴリ: <strong>${escapeHtml(article.categoryName)}</strong> ／ 種別: ${escapeHtml(article.articleType)} ／ 生成: ${escapeHtml(article.generatedBy)} ／ コンプライアンス: ${article.compliance.valid ? 'PASS' : 'FAIL'}</div>
    <h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.4;color:#0f172a;border-bottom:2px solid #e2e8f0;padding-bottom:12px;">${escapeHtml(article.title)}</h1>
    ${article.htmlBody}
  </main>
</body>
</html>
`;
}
