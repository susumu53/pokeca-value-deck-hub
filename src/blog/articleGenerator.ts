import {
  AffiliateConfig,
  getBuybackAffiliateOffers,
  getProtectionGearOffers,
  loadAffiliateConfig,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';
import {
  buildFinancialDisclaimerHtml,
  buildPrDisclosureHtml,
  escapeHtml,
  validateArticleCompliance,
} from '@/blog/compliance';
import { GeminiEnhanceOptions, generateEditorialCommentary } from '@/blog/geminiEnhancer';
import {
  renderBookoffBuybackSection,
  renderBuybackAffiliateBox,
  renderCalloutBox,
  renderCardEyecatchBanner,
  renderCategoryFooterBanner,
  renderChangeBadge,
  renderCrossCheckLinksBox,
  renderGlossaryBox,
  renderHeroCardShowcase,
  renderHorizontalBarChart,
  renderKpiGrid,
  renderLiquidationBadge,
  renderLiveTournamentNewsSection,
  renderProtectionGearAffiliateBox,
  renderQuickSummaryBox,
  renderResponsiveTable,
  renderSectionHeading,
  renderShopComparisonCard,
  renderShopDealTable,
  renderSignalBadge,
  renderTableOfContents,
  TableCell,
} from '@/blog/htmlTemplates';
import {
  PublishHistory,
  selectNextCardForValuation,
  selectNextHistoricalAsset,
} from '@/blog/publishHistory';
import { getThumbnailUrlForArticleType } from '@/blog/thumbnailStore';
import { BlogArticleType, EditorialContext, GeneratedArticle } from '@/blog/types';
import { HISTORICAL_ASSET_CASE_STUDIES } from '@/data/historicalAssets';
import {
  buildCardCrossCheckLinks,
  buildDeckCrossCheckLinks,
} from '@/data/referenceEcosystem';
import {
  buildAllFinancialProfiles,
  buildMarketIndexSummary,
  CardFinancialProfile,
  getJstDateString,
  MarketIndexSummary,
} from '@/lib/financialMetrics';
import { formatPct, formatYen, PRICE_DRIVER_LABELS, RARITY_LABELS } from '@/lib/format';
import {
  analyzeRssTrends,
  attachGlobalMarketMetrics,
  buildCatalystWatchlist,
  buildDeckCostAnalytics,
  CardGlobalMetric,
  computeSetScarcityMetrics,
  resolveEurJpyRate,
} from '@/lib/marketIntelligence';
import { BUYBACK_GUIDES } from '@/lib/payoutSimulator';
import {
  getBookoffSnapshot,
  getDecks,
  getFeedsSnapshot,
  getLimitlessSnapshot,
  getLogicalCards,
  getPhysicalCards,
  getTcgdexSnapshot,
} from '@/lib/repository';
import {
  LiveBookoffSnapshot,
  LiveFeedsSnapshot,
  LiveLimitlessSnapshot,
} from '@/types/domain';

export const ARTICLE_CATEGORY_MAP: Record<BlogArticleType, string> = {
  'high-value-ranking': '高額ランキング',
  'spread-exit': 'スプレッド・出口戦略',
  'grading-spread': '鑑定・プレミアム分析',
  'catalyst-watchlist': '注目銘柄・高騰予兆',
  'deck-cost-analysis': 'デッキ構築コスト',
  'card-valuation': '個別銘柄分析',
  'asset-history': '高額カード史・解説',
  'daily-market': '市況レポート',
  'exit-strategy': '出口戦略・流動性',
};

export const DEFAULT_LEAD_CARD_BY_TYPE: Record<BlogArticleType, string> = {
  'card-valuation': 'm2-116-mega-charizard-mur',
  'asset-history': 'sv8a-217-umbreon-sar',
  'high-value-ranking': 'sv8-132-pikachu-sar',
  'grading-spread': 'sv7a-087-latias-sar',
  'catalyst-watchlist': 'sv9-126-lillies-clefairy-sar',
  'spread-exit': 'sv2d-096-iono-sar',
  'exit-strategy': 'sv2d-096-iono-sar',
  'deck-cost-analysis': 'sv8a-221-dragapult-sar',
  'daily-market': 'm1l-091-lillie-determination-sar',
};

function hasLiveCardThumbnail(profile: CardFinancialProfile | undefined): profile is CardFinancialProfile {
  const ev = profile?.physicalCard.marketEvidence;
  return Boolean(
    ev?.isLive &&
      ev.thumbnailUrl &&
      (ev.sourceType === 'yahoo_api' || ev.sourceType === 'rakuten_api'),
  );
}

export function selectLeadCardProfile(
  articleType: BlogArticleType,
  profiles: CardFinancialProfile[],
  preferredProfiles: CardFinancialProfile[] = [],
  targetCardId?: string,
): CardFinancialProfile | null {
  if (targetCardId) {
    const exact = profiles.find((p) => p.physicalCard.id === targetCardId);
    if (hasLiveCardThumbnail(exact)) {
      return exact;
    }
  }

  if (articleType === 'asset-history') {
    const relLive = preferredProfiles.find((p) => hasLiveCardThumbnail(p));
    if (relLive) return relLive;
  }

  const preferredId = DEFAULT_LEAD_CARD_BY_TYPE[articleType];
  if (preferredId) {
    const defaultMatch = profiles.find((p) => p.physicalCard.id === preferredId);
    if (hasLiveCardThumbnail(defaultMatch)) {
      return defaultMatch;
    }
  }

  const preferredLive = preferredProfiles.find((p) => hasLiveCardThumbnail(p));
  if (preferredLive) return preferredLive;

  const anyLive = profiles.find((p) => hasLiveCardThumbnail(p));
  if (anyLive) return anyLive;

  return preferredProfiles[0] ?? profiles[0] ?? null;
}

export interface GenerateBlogArticleOptions {
  articleType?: BlogArticleType | 'auto';
  asOfDateJst?: string;
  targetCardId?: string;
  targetHistoryId?: string;
  eyecatchUrl?: string | null;
  history?: PublishHistory;
  amazonTag?: string;
  affiliateConfig?: AffiliateConfig;
  geminiOptions?: GeminiEnhanceOptions;
}

export function resolveAutoArticleType(asOfDateJst: string): BlogArticleType {
  const [y, m, d] = asOfDateJst.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const day = utcDate.getUTCDay();
  switch (day) {
    case 1: // Mon
      return 'high-value-ranking';
    case 2: // Tue
      return 'spread-exit';
    case 3: // Wed
      return 'grading-spread';
    case 4: // Thu
      return 'catalyst-watchlist';
    case 5: // Fri
      return 'deck-cost-analysis';
    case 6: // Sat
      return 'card-valuation';
    case 0: // Sun
    default:
      return 'asset-history';
  }
}

function buildSourceNotes(extraNotes: string[] = []): string[] {
  return [
    ...extraNotes,
    '価格ソース: Yahoo!ショッピング商品検索API V3（複数店舗実測）／ BOOKOFF公式高価買取リスト ／ 楽天市場API ／ 手動CSV（買取未実測の銘柄は「未実測」として分離表示）',
    '大会メタ・カード詳細・新弾情報: Limitless TCG API / TCGdex API / 国内ポケカメディア公式RSS（ポケカ飯・ポケカブック等）',
  ];
}

function resolveCardNameCell(p: CardFinancialProfile): string {
  const rarityLabel = RARITY_LABELS[p.physicalCard.rarity] ?? p.physicalCard.rarity;
  return `<strong>${escapeHtml(p.logicalCard.name)}</strong><br/><span style="font-size:11px;color:#64748b;">${escapeHtml(p.physicalCard.setCode)} ${escapeHtml(p.physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}</span>`;
}

function buildCardDeepDiveLines(
  profile: CardFinancialProfile,
  globalMetric?: CardGlobalMetric,
): string[] {
  const lines: string[] = [];
  const driverLabel = PRICE_DRIVER_LABELS[profile.physicalCard.priceDriver].label;
  lines.push(
    `カード特徴（${driverLabel}）: ${profile.logicalCard.roleSummary}（${profile.physicalCard.priceDriverNote}）`,
  );

  const ev = profile.physicalCard.marketEvidence;
  const listings = ev?.shopListings ?? [];
  if (ev?.isLive && listings.length >= 2 && profile.askPrice !== null) {
    const shopMax = ev.shopMaxPrice ?? listings[listings.length - 1].price;
    const shopMedian = ev.shopMedianPrice ?? listings[Math.floor(listings.length / 2)].price;
    const maxGap = Math.max(0, shopMax - profile.askPrice);
    lines.push(
      `ショップ価格差: 最安は「${ev.shopName ?? listings[0].shopName}」(${formatYen(profile.askPrice)})。他店中央値 ${formatYen(shopMedian)}・最高値 ${formatYen(shopMax)} と比べ最大 ${formatYen(maxGap)} 安い出品です。`,
    );
  } else if (profile.askPrice !== null) {
    lines.push(
      `価格推移メモ: 直近30日騰落 ${formatPct(profile.change30dPct)} ／ 日次ボラティリティ ${profile.volatility30dPct.toFixed(1)}%（最大下落 ${profile.maxDrawdown30dPct.toFixed(1)}%）`,
    );
  }

  if (profile.adoptingDecks.length > 0) {
    const deckText = profile.adoptingDecks
      .slice(0, 3)
      .map((d) => `${d.name}(採用${d.count}枚)`)
      .join(' / ');
    lines.push(
      `環境採用状況: ${deckText}（合算シェア目安 ${profile.totalDeckAdoptionSharePct.toFixed(1)}%）`,
    );
  } else if (globalMetric?.cardmarketTrendJpy) {
    lines.push(
      `海外相場参考: 欧州Cardmarketトレンドは約${formatYen(globalMetric.cardmarketTrendJpy)}（${globalMetric.cardmarketTrendEur}EUR）です。`,
    );
  }

  return lines;
}

function renderDetailedComparisonSection(
  title: string,
  subtitle: string,
  profiles: CardFinancialProfile[],
  affiliateConfig: AffiliateConfig,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  anchorId?: string,
  limit: number = 4,
): string {
  const unique = Array.from(
    new Map(profiles.map((p) => [p.physicalCard.id, p])).values(),
  ).slice(0, limit);
  if (unique.length === 0) return '';

  const cardsHtml = unique
    .map((profile) =>
      renderShopComparisonCard(
        profile,
        affiliateConfig,
        buildCardDeepDiveLines(profile, globalMetricsMap.get(profile.physicalCard.id)),
      ),
    )
    .join('');

  return `${renderSectionHeading(title, subtitle, anchorId)}${cardsHtml}`;
}

function summarizeTopShopDeal(profiles: CardFinancialProfile[]): string | null {
  let best: { name: string; shopName: string; ask: number; gap: number } | null = null;
  for (const p of profiles) {
    const ev = p.physicalCard.marketEvidence;
    const listings = ev?.shopListings ?? [];
    if (!ev?.isLive || listings.length < 2 || !p.askPrice) continue;
    const maxPrice = ev.shopMaxPrice ?? listings[listings.length - 1].price;
    const gap = Math.max(0, maxPrice - p.askPrice);
    if (!best || gap > best.gap) {
      best = {
        name: p.logicalCard.name,
        shopName: ev.shopName ?? listings[0].shopName,
        ask: p.askPrice,
        gap,
      };
    }
  }
  return best && best.gap > 0
    ? `ショップ間の実売価格差が最大なのは「${best.name}」（最安 ${formatYen(best.ask)} @ ${best.shopName} で最高値比 -${formatYen(best.gap)}）`
    : null;
}

async function generateHighValueRankingArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  limitless: LiveLimitlessSnapshot,
  feeds: LiveFeedsSnapshot,
  bookoff: LiveBookoffSnapshot,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const eurJpyRate = resolveEurJpyRate();
  const topHighValue = [...profiles]
    .sort((a, b) => (b.askPrice ?? b.midPrice ?? 0) - (a.askPrice ?? a.midPrice ?? 0))
    .slice(0, 10);

  const leader = topHighValue[0];
  const dealLine = summarizeTopShopDeal(topHighValue);

  const context: EditorialContext = {
    articleType: 'high-value-ranking',
    asOfDateJst,
    headline: `【${asOfDateJst}】高額ポケカ資産ランキングTOP10`,
    metricsSummary: {
      topCardName: leader?.logicalCard.name ?? '',
      topAskPrice: leader?.askPrice ?? null,
      liveVerifiedCount: summary.liveVerifiedCount,
    },
    highlights: [
      leader
        ? `実売トップは${leader.logicalCard.name}(${leader.physicalCard.rarity})でショップ最安${formatYen(leader.askPrice)}`
        : '主要高額カードTOP10を集計',
      dealLine ?? `追跡${summary.trackedAssetCount}銘柄のうち${summary.liveVerifiedCount}件をEC APIで実測検証`,
    ],
    riskFactors: [
      '最高価格帯は流通在庫が少なくショップによって1万円〜数万円の価格差が生じやすいため、最安店と他店中央値を必ず見比べることが重要です。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const rankingRows: TableCell[][] = topHighValue.map((p, idx) => {
    const gm = globalMetricsMap.get(p.physicalCard.id);
    const psa10 = p.gradingPremiums.find((g) => g.grade === 'PSA10');
    const arsPlus = p.gradingPremiums.find((g) => g.grade === 'ARS10+');
    const bidCell = p.bidPrice !== null ? formatYen(p.bidPrice) : '未実測';
    return [
      { text: `${idx + 1}位`, align: 'center' },
      { html: resolveCardNameCell(p) },
      { text: formatYen(p.askPrice), align: 'right' },
      { text: bidCell, align: 'right' },
      { html: renderLiquidationBadge(p.liquidationRatioPct), align: 'center' },
      { text: psa10 ? formatYen(psa10.midPrice) : '-', align: 'right' },
      { text: arsPlus ? formatYen(arsPlus.midPrice) : '-', align: 'right' },
      { text: gm?.cardmarketTrendJpy ? formatYen(gm.cardmarketTrendJpy) : '-', align: 'right' },
    ];
  });

  const leadProfile = leader;
  const crossCheckLinks = leadProfile
    ? buildCardCrossCheckLinks(
        leadProfile.logicalCard.name,
        leadProfile.physicalCard.setCode,
        leadProfile.physicalCard.cardNumber,
      )
    : buildCardCrossCheckLinks('ポケモンカード', '', '');

  const summaryPoints = [
    leader
      ? `実売最安トップは「${leader.logicalCard.name}」（最安 ${formatYen(leader.askPrice)} ／ 在庫${leader.stockCount}件）`
      : '主要高額カード10銘柄の実売・鑑定・海外相場を比較',
    dealLine ?? `複数ショップの実売価格を横並び比較し、同じカードでも高値掴みを避けられる最安ショップを整理`,
    `買取価格がAPI未実測の枠は「未実測」として分離表記し、根拠のある実売データと直近大会・環境情報のみを掲載`,
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes([
      `欧州Cardmarket相場はTCGdex API取得のEURトレンド価格を参考レート 1EUR=${eurJpyRate}円で円換算しています（日本限定仕様や極端な版違いは除外）。`,
    ]),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-deals', label: 'ショップ選びで数千円〜1万円以上得する実売価格差一覧' },
      { id: 'sec-ranking', label: '高額ポケカランキング TOP10（整合済み比較表）' },
      { id: 'sec-cards-detail', label: '上位カードの画像・複数ショップ比較＆詳細解説' },
      { id: 'sec-bookoff', label: 'ブックオフ公式 高価買取リスト（最新実測TOP12）' },
      { id: 'sec-news', label: '最新大会・環境ニュース（公式RSS × 海外集計）' },
      { id: 'sec-buyback', label: '高額売却＆専門通販のおすすめ宅配買取（PR）' },
      { id: 'sec-gear', label: '高額カードを守る必須保護グッズ（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: '実売トップ銘柄',
        value: leader ? leader.logicalCard.name : '-',
        subtext: leader ? `最安 ${formatYen(leader.askPrice)}` : undefined,
        accentColor: '#0f172a',
      },
      {
        label: '追跡銘柄 / API実測連携',
        value: `${summary.trackedAssetCount} / ${summary.liveVerifiedCount}件`,
        subtext: '買取未実測枠は明記して分離',
        accentColor: '#2563eb',
      },
      {
        label: '30日平均の値動き',
        value: formatPct(summary.avgChange30dPct),
        subtext: `7日平均: ${formatPct(summary.avgChange7dPct)}`,
        accentColor: '#059669',
      },
      {
        label: '計測済み平均換金率',
        value: `${summary.avgLiquidationRatioPct.toFixed(1)}%`,
        subtext: `平均値差(スプレッド): ${summary.avgBidAskSpreadPct.toFixed(1)}%`,
        accentColor: '#d97706',
      },
    ]),
    renderShopDealTable(
      profiles,
      affiliateConfig,
      '1. ショップ選びで差がつく！実売価格差ランキング（Yahoo!実測）',
      'sec-deals',
    ),
    renderSectionHeading(
      '2. 高額ポケモンカード資産ランキング TOP10',
      `実売最安(Ask) × 買取(実測・整合分) × 鑑定品 × 欧州Cardmarket換算 (1EUR=${eurJpyRate}円目安)`,
      'sec-ranking',
    ),
    renderResponsiveTable(
      [
        { label: '順位', align: 'center' },
        { label: 'カード名 / 型番' },
        { label: 'ショップ最安', align: 'right' },
        { label: '最高買取', align: 'right' },
        { label: '換金状況', align: 'center' },
        { label: 'PSA10(参考)', align: 'right' },
        { label: 'ARS10+(参考)', align: 'right' },
        { label: '欧州相場換算', align: 'right' },
      ],
      rankingRows,
    ),
    renderCalloutBox('高額帯の見極めポイント・注意点', `${commentary.analystInsight} ${commentary.riskNote}`, 'insight'),
    renderDetailedComparisonSection(
      '3. 上位高額カードの複数ショップ比較・個別解説',
      '1銘柄ごとに「特徴・他店との価格差・最安ショップ・採用環境」をまとめて確認',
      topHighValue,
      affiliateConfig,
      globalMetricsMap,
      'sec-cards-detail',
      5,
    ),
    renderBookoffBuybackSection(bookoff, 12, affiliateConfig, 'sec-bookoff'),
    renderLiveTournamentNewsSection(limitless, feeds, 'sec-news'),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 高額カード売却・専門通販のおすすめ4選（PR）',
      'sec-buyback',
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderCrossCheckLinksBox('4. 主要相場サイト横断リンク（価格裏取り用）', crossCheckLinks),
    renderGlossaryBox(),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'high-value-ranking',
    asOfDateJst,
    dedupeKey: `high-value-ranking:${asOfDateJst}`,
    title: `【${asOfDateJst} 高額ポケカTOP10】複数ショップ最安価格差・PSA10・最新大会動向まとめ`,
    categoryName: ARTICLE_CATEGORY_MAP['high-value-ranking'],
    keywords: ['ポケカ高額ランキング', '最安ショップ比較', 'PSA10', 'ポケカ相場', 'ポケモンカード'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
  };
}

async function generateSpreadExitArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  limitless: LiveLimitlessSnapshot,
  feeds: LiveFeedsSnapshot,
  bookoff: LiveBookoffSnapshot,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const targets = [...profiles]
    .filter((p) => (p.askPrice ?? 0) >= 1500 && p.liquidationRatioPct !== null && p.bidPrice !== null)
    .sort((a, b) => (b.liquidationRatioPct ?? 0) - (a.liquidationRatioPct ?? 0));

  const bestLiq = targets.slice(0, 6);
  const wideSpread = [...targets].reverse().slice(0, 5);
  const highValuePayouts = [...profiles]
    .filter((p) => (p.midPrice ?? p.askPrice ?? 0) >= 5000 && (p.bidPrice ?? 0) > 0)
    .sort((a, b) => (b.midPrice ?? b.askPrice ?? 0) - (a.midPrice ?? a.askPrice ?? 0))
    .slice(0, 6);

  const lead = bestLiq[0];
  const context: EditorialContext = {
    articleType: 'spread-exit',
    asOfDateJst,
    headline: `【${asOfDateJst}】売値と買値のギャップ（スプレッド）＆出口手取り分析`,
    metricsSummary: {
      avgLiquidationRatioPct: summary.avgLiquidationRatioPct,
      avgBidAskSpreadPct: summary.avgBidAskSpreadPct,
      topLiqCard: lead?.logicalCard.name ?? '',
      topLiqRatio: lead?.liquidationRatioPct ?? null,
    },
    highlights: [
      lead && lead.liquidationRatioPct !== null
        ? `換金率トップは${lead.logicalCard.name}(${lead.physicalCard.rarity})の${lead.liquidationRatioPct.toFixed(1)}%`
        : '主要銘柄のスプレッドを集計',
      `全体の平均スプレッド率は${summary.avgBidAskSpreadPct.toFixed(1)}%`,
    ],
    riskFactors: [
      'スプレッド率が40%を超える銘柄は、ショップ購入直後に売却すると大きく目減りするため短期売買には向きません。',
      'フリマ出品は手取りが高い一方、梱包・状態クレーム対応・配送事故リスクを考慮する必要があります。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const bestRows: TableCell[][] = bestLiq.map((p) => [
    { html: resolveCardNameCell(p) },
    { text: formatYen(p.askPrice), align: 'right' },
    { text: formatYen(p.bidPrice), align: 'right' },
    { text: formatYen(p.bidAskSpreadYen), align: 'right' },
    { html: renderLiquidationBadge(p.liquidationRatioPct), align: 'center' },
    { text: p.quoteSourceLabel, align: 'center' },
  ]);

  const wideRows: TableCell[][] = wideSpread.map((p) => [
    { html: resolveCardNameCell(p) },
    { text: formatYen(p.askPrice), align: 'right' },
    { text: formatYen(p.bidPrice), align: 'right' },
    { text: p.bidAskSpreadPct !== null ? `${p.bidAskSpreadPct.toFixed(1)}%` : '-', align: 'right' },
    { html: renderLiquidationBadge(p.liquidationRatioPct), align: 'center' },
  ]);

  const payoutRows: TableCell[][] = highValuePayouts.map((p) => {
    const mercari = p.payout.platforms.find((pl) => pl.id === 'mercari');
    const isBuybackBetter = p.payout.recommendationType === 'buyback';
    return [
      { html: resolveCardNameCell(p) },
      { text: formatYen(p.payout.salePrice), align: 'right' },
      { text: formatYen(p.payout.bestFleaPlatform.netPayout), align: 'right' },
      { text: formatYen(mercari?.netPayout ?? 0), align: 'right' },
      { text: formatYen(p.bidPrice), align: 'right' },
      {
        html: renderSignalBadge(
          isBuybackBetter ? '🏪 店舗/宅配買取' : `📱 ${p.payout.bestFleaPlatform.name}`,
          isBuybackBetter ? 'amber' : 'blue',
        ),
        align: 'center',
      },
    ];
  });

  const guideRows: TableCell[][] = BUYBACK_GUIDES.map((g) => [
    { text: g.name },
    { text: g.targetUser },
    { text: g.strength },
  ]);

  const crossLinks = lead
    ? buildCardCrossCheckLinks(
        lead.logicalCard.name,
        lead.physicalCard.setCode,
        lead.physicalCard.cardNumber,
      )
    : buildCardCrossCheckLinks('ポケモンカード', '', '');

  const summaryPoints = [
    lead && lead.liquidationRatioPct !== null
      ? `整合データ中で最も換金しやすいのは「${lead.logicalCard.name}」（売値 ${formatYen(lead.askPrice)} / 買取 ${formatYen(lead.bidPrice)} / 換金率 ${lead.liquidationRatioPct.toFixed(1)}%）`
      : '主要カード1,500円以上の換金効率を比較',
    `Yahoo!フリマ（手数料5%）vs メルカリ（手数料10%）vs 最高買取の「実質手取り額」を自動計算`,
    `売値に対して買値が乖離している矛盾データを自動除外した信頼ベースのデータのみを掲載`,
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes([
      'フリマ手数料率は2026年10月確認基準（Yahoo!フリマ5%、楽天ラクマ試算6%、magi7%、スニダン試算7.5%、ヤフオク・メルカリ10%）で計算しています。',
    ]),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-best-liq', label: '値差が小さい高換金ランキング TOP6' },
      { id: 'sec-payout', label: 'フリマ vs 買取 実質手取り比較シミュレーション' },
      { id: 'sec-cards-detail', label: '対象カードの複数ショップ実勢比較' },
      { id: 'sec-bookoff', label: 'ブックオフ公式 高価買取リスト（最新実測TOP12）' },
      { id: 'sec-buyback', label: '目的別おすすめトレカ宅配買取（PR）' },
      { id: 'sec-news', label: '直近大会・環境ニュース速報' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: '計測済み平均 換金率',
        value: `${summary.avgLiquidationRatioPct.toFixed(1)}%`,
        subtext: '買値に対する買取上限の平均比率',
        accentColor: '#059669',
      },
      {
        label: '売値と買値の差(平均)',
        value: `${summary.avgBidAskSpreadPct.toFixed(1)}%`,
        subtext: '売買時に発生する値差コスト目安',
        accentColor: '#d97706',
      },
      {
        label: '換金率トップ銘柄',
        value: lead ? lead.logicalCard.name : '-',
        subtext: lead?.liquidationRatioPct ? `換金率 ${lead.liquidationRatioPct.toFixed(1)}%` : undefined,
        accentColor: '#2563eb',
      },
    ]),
    renderCalloutBox('スプレッド分析のポイント', `${commentary.analystInsight} ${commentary.riskNote}`, 'insight'),
    renderSectionHeading(
      '1. 売値と買値のギャップが小さい高換金率銘柄 TOP6',
      '買ったあとに売り直しても値減りしにくい銘柄（1,500円以上）',
      'sec-best-liq',
    ),
    renderResponsiveTable(
      [
        { label: 'カード名 / 型番' },
        { label: '売値(最安)', align: 'right' },
        { label: '買値(最高買取)', align: 'right' },
        { label: 'ギャップ額', align: 'right' },
        { label: '換金しやすさ', align: 'center' },
        { label: '出典', align: 'center' },
      ],
      bestRows,
    ),
    renderSectionHeading('2. 値差が広い要注意銘柄（ギャップ拡大中）', '購入直後の売却だと手取りが大きく下がりやすいリスト'),
    renderResponsiveTable(
      [
        { label: 'カード名 / 型番' },
        { label: '売値(最安)', align: 'right' },
        { label: '買値(最高買取)', align: 'right' },
        { label: '値差率', align: 'right' },
        { label: '換金判定', align: 'center' },
      ],
      wideRows,
    ),
    renderSectionHeading(
      '3. 高額銘柄の売り方別・実質手取り比較',
      'Yahoo!フリマ(5%) vs メルカリ(10%) vs 店舗最高買取(Bid)',
      'sec-payout',
    ),
    renderResponsiveTable(
      [
        { label: 'カード名 / 型番' },
        { label: '想定売価', align: 'right' },
        { label: '最安フリマ手取', align: 'right' },
        { label: 'メルカリ手取', align: 'right' },
        { label: '店舗最高買取', align: 'right' },
        { label: 'おすすめの売り方', align: 'center' },
      ],
      payoutRows,
    ),
    renderDetailedComparisonSection(
      '4. 高換金率カードのショップ実勢・買取比較',
      '買う前に実売最安と複数ショップ価格を確認',
      bestLiq,
      affiliateConfig,
      globalMetricsMap,
      'sec-cards-detail',
      4,
    ),
    renderSectionHeading('5. 売却チャネル別の使い分け基準', '手間・減額の納得感・まとめ売り適性で比較'),
    renderResponsiveTable(
      [
        { label: '買取チャネル' },
        { label: '向いているケース' },
        { label: '強み・特徴' },
      ],
      guideRows,
    ),
    renderBookoffBuybackSection(bookoff, 12, affiliateConfig, 'sec-bookoff'),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 手間なく高値で売りたい方へ！おすすめトレカ宅配買取（PR）',
      'sec-buyback',
    ),
    renderLiveTournamentNewsSection(limitless, feeds, 'sec-news'),
    renderCrossCheckLinksBox('6. 買取表・フリマ相場 横断比較リンク', crossLinks),
    renderGlossaryBox(),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'spread-exit',
    asOfDateJst,
    dedupeKey: `spread-exit:${asOfDateJst}`,
    title: `【売値と買値ギャップ分析】平均換金率${summary.avgLiquidationRatioPct.toFixed(1)}%・目減りしにくい銘柄と手取り比較`,
    categoryName: ARTICLE_CATEGORY_MAP['spread-exit'],
    keywords: ['ポケカ買取', '換金率', 'スプレッド', 'メルカリ手数料', 'Yahooフリマ'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
  };
}

async function generateCatalystWatchlistArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  limitless: LiveLimitlessSnapshot,
  feeds: LiveFeedsSnapshot,
  tcgdex: ReturnType<typeof getTcgdexSnapshot>,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const eurJpyRate = resolveEurJpyRate();
  const watchlist = buildCatalystWatchlist(profiles, limitless, feeds, tcgdex, eurJpyRate).slice(0, 8);
  const rssTrends = analyzeRssTrends(feeds).slice(0, 6);
  const setScarcity = computeSetScarcityMetrics(tcgdex).slice(0, 6);

  const lead = watchlist[0];
  const context: EditorialContext = {
    articleType: 'catalyst-watchlist',
    asOfDateJst,
    headline: `【${asOfDateJst}】4重定量シグナルで注目されるポケカ銘柄ウォッチリスト`,
    metricsSummary: {
      topCandidate: lead?.profile.logicalCard.name ?? '',
      topCatalystScore: lead?.catalystScore ?? 0,
      rssTopicCount: rssTrends.length,
    },
    highlights: [
      lead
        ? `総合シグナル首位は${lead.profile.logicalCard.name}(${lead.profile.physicalCard.rarity})で${lead.catalystScore}点（${lead.triggeredSignals.join(' / ')}）`
        : '4重定量シグナルを計測',
      rssTrends[0]
        ? `国内RSSで最多言及テーマは「${rssTrends[0].label}」（直近${rssTrends[0].mentionCount}件）`
        : '国内RSSトレンドを抽出',
    ],
    riskFactors: [
      'シグナル点灯は需給タイト化の参考指標であり、将来の値上がりを保証するものではありません。',
      '競技採用による上昇はハイクラスパック再録やレギュレーション変更（Hマーク等）で剥落する可能性があります。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const watchlistRows: TableCell[][] = watchlist.map((c, idx) => [
    { text: `${idx + 1}位`, align: 'center' },
    { html: resolveCardNameCell(c.profile) },
    {
      html: renderSignalBadge(
        `${c.catalystScore} / 100`,
        c.catalystScore >= 60 ? 'green' : c.catalystScore >= 40 ? 'amber' : 'slate',
      ),
      align: 'center',
    },
    { text: formatYen(c.profile.askPrice), align: 'right' },
    { text: `${c.profile.stockCount}点`, align: 'right' },
    { text: c.globalGapPct !== null ? formatPct(c.globalGapPct) : '-', align: 'right' },
    { text: c.triggeredSignals.slice(0, 2).join('・') },
  ]);

  const rssRows: TableCell[][] = rssTrends.map((t) => [
    { text: t.label },
    { text: `${t.mentionCount}件`, align: 'right' },
    { text: t.sampleSource, align: 'center' },
    {
      html: `<a href="${escapeHtml(t.sampleUrl)}" target="_blank" rel="nofollow noopener noreferrer">${escapeHtml(t.sampleTitle)}</a>`,
    },
  ]);

  const setRows: TableCell[][] = setScarcity.map((s) => [
    { text: `${s.name} (${s.id})` },
    { text: s.releaseDate ?? '-', align: 'center' },
    { text: `${s.cardCountOfficial}種`, align: 'right' },
    { text: `${s.secretCardCount}種`, align: 'right' },
    { text: `${s.secretRatioPct.toFixed(1)}%`, align: 'right' },
  ]);

  const crossLinks = lead
    ? buildCardCrossCheckLinks(
        lead.profile.logicalCard.name,
        lead.profile.physicalCard.setCode,
        lead.profile.physicalCard.cardNumber,
      )
    : buildCardCrossCheckLinks('ポケモンカード', '', '');

  const summaryPoints = [
    lead
      ? `注目シグナル首位は「${lead.profile.logicalCard.name}」（${lead.catalystScore}点 / 要因: ${lead.triggeredSignals.slice(0, 2).join('・')}）`
      : '4重の需給シグナルから注目カードを抽出',
    rssTrends[0]
      ? `国内ポケカ最新記事で最多登場テーマは「${rssTrends[0].label}」（直近${rssTrends[0].mentionCount}件）`
      : '国内RSS見出しの注目テーマを自動集計',
    `海外直近${limitless.sampleTournaments}大会（${limitless.samplePlayers}名）の上位デッキ傾向とショップ最安価格を並べて解説`,
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes([
      `4重カタリストスコア = 競技採用(30点) + 供給タイト(25点) + 欧州Cardmarket内外差(25点, 1EUR=${eurJpyRate}円換算) + 国内RSS/短期モメンタム(20点)。`,
    ]),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-news', label: '最新大会・国内RSS環境ニュース速報' },
      { id: 'sec-watchlist', label: '注目銘柄ウォッチリスト TOP8' },
      { id: 'sec-rss', label: '国内RSS頻出キーワード＆最新パック希少性' },
      { id: 'sec-cards-detail', label: '注目カードの画像・ショップ最安比較' },
      { id: 'sec-gear', label: '注目カードの傷・反り防止グッズ（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderLiveTournamentNewsSection(limitless, feeds, 'sec-news'),
    renderCalloutBox('注目シグナルの読み解き方', `${commentary.analystInsight} ${commentary.riskNote}`, 'insight'),
    renderSectionHeading(
      '1. 4重定量シグナル 注目銘柄ウォッチリスト TOP8',
      '競技需要 × 在庫の少なさ × 海外Cardmarket価格差 × 国内RSS熱量',
      'sec-watchlist',
    ),
    renderResponsiveTable(
      [
        { label: '順位', align: 'center' },
        { label: 'カード名 / 型番' },
        { label: '注目スコア', align: 'center' },
        { label: '売値(最安)', align: 'right' },
        { label: '在庫', align: 'right' },
        { label: '欧州比', align: 'right' },
        { label: '点灯している理由' },
      ],
      watchlistRows,
    ),
    renderSectionHeading(
      '2. 国内メディアRSS 話題キーワード＆パック別高レア比率',
      '直近記事から頻出環境キーワードとパック封入希少性を集計',
      'sec-rss',
    ),
    renderResponsiveTable(
      [
        { label: '環境・デッキキーワード' },
        { label: '登場数', align: 'right' },
        { label: '媒体', align: 'center' },
        { label: '代表トピック（元記事リンク）' },
      ],
      rssRows,
    ),
    renderResponsiveTable(
      [
        { label: 'パック名' },
        { label: '発売日', align: 'center' },
        { label: '通常枠', align: 'right' },
        { label: 'シークレット等', align: 'right' },
        { label: '高レア比率', align: 'right' },
      ],
      setRows,
    ),
    renderDetailedComparisonSection(
      '3. 注目上位カードのショップ実勢比較・個別解説',
      '在庫が薄いカードほどショップ間の価格差が拡大しやすい傾向',
      watchlist.map((c) => c.profile),
      affiliateConfig,
      globalMetricsMap,
      'sec-cards-detail',
      4,
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderCrossCheckLinksBox('4. 相場・環境裏取りリンク集', crossLinks),
    renderGlossaryBox(),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'catalyst-watchlist',
    asOfDateJst,
    dedupeKey: `catalyst-watchlist:${asOfDateJst}`,
    title: `【注目カード予兆】最新大会トレンド・在庫逼迫・海外価格差の4重シグナルTOP${watchlist.length} (${asOfDateJst})`,
    categoryName: ARTICLE_CATEGORY_MAP['catalyst-watchlist'],
    keywords: ['ポケカ高騰', '注目カード', 'Cardmarket', 'LimitlessTCG', 'ポケカ相場'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
  };
}

async function generateDeckCostAnalysisArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  limitless: LiveLimitlessSnapshot,
  feeds: LiveFeedsSnapshot,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();
  const analytics = buildDeckCostAnalytics(decks, logicalCards, physicalCards);

  const cheapest = [...analytics].sort((a, b) => a.minPlayableCost - b.minPlayableCost)[0];
  const topMeta = analytics[0];

  const profileByLogicalId = new Map<string, CardFinancialProfile[]>();
  for (const p of profiles) {
    const arr = profileByLogicalId.get(p.logicalCard.id) ?? [];
    arr.push(p);
    profileByLogicalId.set(p.logicalCard.id, arr);
  }
  const deckKeyCardProfiles: CardFinancialProfile[] = [];
  for (const entry of analytics) {
    for (const b of entry.bottleneckCards) {
      const candidates = profileByLogicalId.get(b.logicalCard.id) ?? [];
      const best =
        candidates.find((c) => Boolean(c.physicalCard.marketEvidence?.thumbnailUrl)) ??
        candidates[0];
      if (best) {
        deckKeyCardProfiles.push(best);
      }
    }
  }

  const context: EditorialContext = {
    articleType: 'deck-cost-analysis',
    asOfDateJst,
    headline: `【${asOfDateJst}】環境上位デッキ60枚 構築コスト＆高レア資産倍率比較`,
    metricsSummary: {
      deckCount: analytics.length,
      cheapestDeckName: cheapest?.deck.name ?? '',
      cheapestDeckCost: cheapest?.minPlayableCost ?? 0,
      topMetaDeckName: topMeta?.deck.name ?? '',
      topMetaCost: topMeta?.minPlayableCost ?? 0,
    },
    highlights: [
      cheapest
        ? `最安構築は「${cheapest.deck.name}」の通常版 ${formatYen(cheapest.minPlayableCost)}`
        : '主要6デッキの構築費用を算出',
      topMeta
        ? `環境筆頭「${topMeta.deck.name}」は通常版 ${formatYen(topMeta.minPlayableCost)} に対し最高レア版 ${formatYen(topMeta.maxRarityCost)}（${topMeta.rarityMultiple.toFixed(1)}倍）`
        : '通常版と最高レア版の予算差を比較',
    ],
    riskFactors: [
      '汎用エーススペックやシステムポケモン（キチキギスex・ラティアスex等）の単価高騰がデッキ全体の構築費を押し上げます。',
      'Hレギュレーション採用カードのスタン落ち影響に留意が必要です。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const deckRows: TableCell[][] = analytics.map((entry) => {
    const bottleneckText = entry.bottleneckCards
      .slice(0, 2)
      .map((b) => `${b.logicalCard.name}×${b.requiredCount}(${formatYen(b.lineTotalCost)})`)
      .join(' / ');
    return [
      { html: `<strong>${escapeHtml(entry.deck.name)}</strong><br/>${renderSignalBadge(entry.deck.tier, entry.deck.tier === 'Tier 1' ? 'blue' : 'slate')}` },
      { text: `${entry.deck.sharePct.toFixed(1)}% / ${entry.deck.winRatePct.toFixed(1)}%`, align: 'right' },
      { text: formatYen(entry.minPlayableCost), align: 'right' },
      { text: formatYen(entry.maxRarityCost), align: 'right' },
      { text: `${entry.rarityMultiple.toFixed(1)}倍`, align: 'right' },
      { text: formatYen(entry.costPerWinRatePct), align: 'right' },
      { text: bottleneckText },
    ];
  });

  const maxCost = Math.max(1, ...analytics.map((a) => a.minPlayableCost));
  const barItems = analytics.map((a) => ({
    label: `${a.deck.name} (${a.deck.tier})`,
    valueText: `${formatYen(a.minPlayableCost)}（最高レア: ${formatYen(a.maxRarityCost)}）`,
    ratioPct: (a.minPlayableCost / maxCost) * 100,
    colorHex: a.deck.tier === 'Tier 1' ? '#2563eb' : '#059669',
  }));

  const deckLinks = buildDeckCrossCheckLinks(topMeta?.deck.name ?? 'ドラパルトex');

  const summaryPoints = [
    cheapest
      ? `一番安く組める環境デッキは「${cheapest.deck.name}」（通常版60枚で ${formatYen(cheapest.minPlayableCost)}）`
      : '主要環境デッキ60枚の通常版・最高レア版費用を比較',
    topMeta
      ? `環境筆頭「${topMeta.deck.name}」は通常版 ${formatYen(topMeta.minPlayableCost)}、フルレア統一時は ${formatYen(topMeta.maxRarityCost)}`
      : '高レア統一時の資産倍率を可視化',
    '予算を圧迫する主要パーツカード（ドラパルトex・キチキギスex・シークレットボックス等）の最安ショップ比較と直近大会優勝デッキ情報を掲載',
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes([
      'デッキ構築費用は同名・同効果カードの最安通常版ショップ売値（Ask）ベースで60枚全数を合計しています。',
    ]),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-deck-chart', label: '環境デッキ60枚 予算比較グラフ＆一覧表' },
      { id: 'sec-news', label: '最新ジムバトル・海外大会優勝デッキ速報' },
      { id: 'sec-deck-cards', label: 'デッキ主要採用パーツのショップ最安比較' },
      { id: 'sec-deck-gear', label: '大会・普段使いの必須サプライ3選（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: '環境筆頭デッキ（通常版）',
        value: topMeta ? formatYen(topMeta.minPlayableCost) : '-',
        subtext: topMeta ? `${topMeta.deck.name} (シェア ${topMeta.deck.sharePct}%)` : undefined,
        accentColor: '#2563eb',
      },
      {
        label: '最安コスパ環境デッキ',
        value: cheapest ? formatYen(cheapest.minPlayableCost) : '-',
        subtext: cheapest ? `${cheapest.deck.name} (勝率 ${cheapest.deck.winRatePct}%)` : undefined,
        accentColor: '#059669',
      },
      {
        label: 'フルレート最高レア上限',
        value: formatYen(Math.max(...analytics.map((a) => a.maxRarityCost))),
        subtext: 'SAR/UR/MUR統一時の最大資産額',
        accentColor: '#d97706',
      },
    ]),
    renderCalloutBox('競技コストと構築投資のポイント', `${commentary.analystInsight} ${commentary.riskNote}`, 'insight'),
    renderSectionHeading(
      '1. 環境上位デッキ 通常版 vs フルレート 構築費用比較',
      '勝率1%あたりのコストと主要高額ボトルネックカード',
      'sec-deck-chart',
    ),
    renderHorizontalBarChart('通常版 最安構築予算比較（円）', barItems),
    renderResponsiveTable(
      [
        { label: 'デッキ名' },
        { label: 'シェア/勝率', align: 'right' },
        { label: '最安通常版', align: 'right' },
        { label: '最高レア版', align: 'right' },
        { label: 'レア倍率', align: 'right' },
        { label: '勝率1%単価', align: 'right' },
        { label: '費用を押し上げる主要カード' },
      ],
      deckRows,
    ),
    renderLiveTournamentNewsSection(limitless, feeds, 'sec-news'),
    renderDetailedComparisonSection(
      '2. 環境デッキ主要パーツのショップ別価格比較',
      '60枚の中で単価が張るエース・汎用パーツを最安ショップで揃える比較',
      deckKeyCardProfiles,
      affiliateConfig,
      globalMetricsMap,
      'sec-deck-cards',
      4,
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'deck'),
      'deck',
      'sec-deck-gear',
    ),
    renderCrossCheckLinksBox(
      '3. 大会入賞レシピ・環境Tier 横断参照リンク',
      deckLinks,
      'ポケカ飯・ポケカブック・カードラッシュメディア・DMMマイカ・ポケカ入賞デッキ(12万件超)・ハシム(3万件超)・Limitless等で最新レシピを確認',
    ),
    renderGlossaryBox(),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'deck-cost-analysis',
    asOfDateJst,
    dedupeKey: `deck-cost-analysis:${asOfDateJst}`,
    title: `【デッキ構築予算比較】環境最強${analytics.length}デッキの最新作成費用｜最安パーツ＆直近大会メタ`,
    categoryName: ARTICLE_CATEGORY_MAP['deck-cost-analysis'],
    keywords: ['ポケカデッキ価格', '構築費用', '環境デッキ', 'Tier表', 'ドラパルトex'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
  };
}

async function generateCardValuationArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const history = options.history ?? { records: [] };
  const target = options.targetCardId
    ? profiles.find((p) => p.physicalCard.id === options.targetCardId)
    : selectNextCardForValuation(profiles, history);

  if (!target) {
    throw new Error(`指定されたカードIDが見つかりません: ${options.targetCardId}`);
  }

  const eurJpyRate = resolveEurJpyRate();
  const globalInfo = globalMetricsMap.get(target.physicalCard.id);
  const rarityLabel = RARITY_LABELS[target.physicalCard.rarity] ?? target.physicalCard.rarity;
  const driverLabel = PRICE_DRIVER_LABELS[target.physicalCard.priceDriver].label;

  const peerProfiles = profiles
    .filter(
      (p) =>
        p.physicalCard.id !== target.physicalCard.id &&
        p.physicalCard.priceDriver === target.physicalCard.priceDriver,
    )
    .slice(0, 3);

  const context: EditorialContext = {
    articleType: 'card-valuation',
    asOfDateJst,
    headline: `${target.logicalCard.name} [${target.physicalCard.setCode} ${target.physicalCard.cardNumber} ${rarityLabel}]`,
    metricsSummary: {
      askPrice: target.askPrice,
      midPrice: target.midPrice,
      bidPrice: target.bidPrice,
      liquidationRatioPct: target.liquidationRatioPct,
      volatility30dPct: target.volatility30dPct,
      maxDrawdown30dPct: target.maxDrawdown30dPct,
      cardmarketTrendJpy: globalInfo?.cardmarketTrendJpy ?? null,
      deckAdoptionSharePct: target.totalDeckAdoptionSharePct,
      regulationRisk: target.regulationRisk,
    },
    highlights: [
      target.liquidationRatioPct !== null && target.bidPrice !== null
        ? `実売Ask ${formatYen(target.askPrice)} / 買取Bid ${formatYen(target.bidPrice)}（換金率 ${target.liquidationRatioPct.toFixed(1)}%）`
        : `実売最安 ${formatYen(target.askPrice)}（有効在庫 ${target.stockCount}件）`,
      `需要要因は「${driverLabel}」、30日ボラティリティは ${target.volatility30dPct.toFixed(1)}%`,
    ],
    riskFactors: [
      `レギュレーション区分: ${target.regulationRisk}。再録や大会環境の推移によってスプレッドが拡大する可能性があります。`,
      target.bidPrice !== null
        ? `フリマ最良手取り(${formatYen(target.payout.bestFleaPlatform.netPayout)})と店舗買取(${formatYen(target.bidPrice)})の差額は ${formatYen(Math.abs(target.payout.differenceVsBuyback))} です。`
        : '希少カードや高価格帯はショップ間の売値乖離が大きいため、複数店舗の在庫・状態比較が重要です。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const historyRows: TableCell[][] = target.physicalCard.priceHistory30d.map((pt) => [
    { text: pt.date },
    { text: formatYen(pt.shopMin), align: 'right' },
    { text: formatYen(pt.fleaMedian), align: 'right' },
    { text: formatYen(pt.buybackMax), align: 'right' },
  ]);

  const ev = target.physicalCard.marketEvidence;
  const listings = ev?.shopListings ?? [];
  const shopCompareRows: TableCell[][] = listings.map((item, idx) => {
    const diff = item.price - (target.askPrice ?? item.price);
    const wrappedUrl = wrapYahooAffiliateUrl(item.url, affiliateConfig);
    return [
      { text: `${idx + 1}`, align: 'center' },
      { text: item.shopName },
      { text: formatYen(item.price), align: 'right' },
      {
        html: renderSignalBadge(
          idx === 0 || diff <= 0 ? '最安' : `+${formatYen(diff)}`,
          idx === 0 ? 'green' : 'slate',
        ),
        align: 'center',
      },
      {
        html: `<a href="${escapeHtml(wrappedUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="color:#1d4ed8;font-weight:700;text-decoration:none;">ショップで見る ▶</a>`,
        align: 'center',
      },
    ];
  });

  const maxGradeMid = Math.max(
    target.midPrice ?? target.askPrice ?? 1,
    ...target.gradingPremiums.map((g) => g.midPrice ?? g.shopMinPrice ?? 0),
  );

  const gradingBars = [
    {
      label: `未鑑定 (素体 / ${target.quoteSourceLabel})`,
      valueText: `${formatYen(target.midPrice ?? target.askPrice)} (1.00倍)`,
      ratioPct: ((target.midPrice ?? target.askPrice ?? 0) / maxGradeMid) * 100,
      colorHex: '#64748b',
    },
    ...target.gradingPremiums.map((g) => ({
      label: `${g.grade} (鑑定品参考)`,
      valueText: `${formatYen(g.midPrice ?? g.shopMinPrice)} (${g.multipleVsRaw ? `${g.multipleVsRaw.toFixed(2)}倍` : '-'})`,
      ratioPct: (((g.midPrice ?? g.shopMinPrice) ?? 0) / maxGradeMid) * 100,
      colorHex: g.grade === 'BGS10' ? '#7c3aed' : g.grade === 'ARS10+' ? '#d97706' : '#2563eb',
    })),
  ];

  const payoutRows: TableCell[][] = target.payout.platforms.map((pl) => [
    { text: pl.name },
    { text: `${pl.feeRatePct.toFixed(1)}%`, align: 'right' },
    { text: `-${formatYen(pl.feeAmount + pl.shippingCost + pl.transferFee)}`, align: 'right' },
    { text: formatYen(pl.netPayout), align: 'right' },
  ]);

  const adoptingDeckHtml =
    target.adoptingDecks.length > 0
      ? `<ul style="margin:8px 0 16px 0;padding-left:20px;font-size:14px;line-height:1.8;">${target.adoptingDecks
          .map(
            (d) =>
              `<li><strong>${escapeHtml(d.name)}</strong>（${escapeHtml(d.tier)} / シェア ${d.sharePct.toFixed(1)}% / 採用 ${d.count}枚）</li>`,
          )
          .join('')}</ul>`
      : `<p style="font-size:14px;color:#475569;margin:8px 0 16px 0;">現在トラッキング中の環境Tierデッキでの主要採用はありません（コレクター需要・希少性中心の価格形成）。</p>`;

  const tcgdexEntry = globalInfo?.tcgdex;
  const specSummaryParts: string[] = [];
  if (tcgdexEntry?.hp) specSummaryParts.push(`HP ${tcgdexEntry.hp}`);
  if (tcgdexEntry?.abilities?.length) {
    specSummaryParts.push(`特性: ${tcgdexEntry.abilities.map((a) => a.name).join(' / ')}`);
  }
  if (tcgdexEntry?.attacks?.length) {
    specSummaryParts.push(
      `ワザ: ${tcgdexEntry.attacks.map((a) => `${a.name}${a.damage ? `(${a.damage})` : ''}`).join(' / ')}`,
    );
  }
  if (globalInfo?.cardmarketTrendJpy) {
    specSummaryParts.push(
      `欧州Cardmarketトレンド: ${globalInfo.cardmarketTrendEur}EUR (約${formatYen(globalInfo.cardmarketTrendJpy)} / 国内Ask比 ${globalInfo.globalGapPct !== null ? formatPct(globalInfo.globalGapPct) : '-'})`,
    );
  }

  const crossLinks = buildCardCrossCheckLinks(
    target.logicalCard.name,
    target.physicalCard.setCode,
    target.physicalCard.cardNumber,
  );

  const bidSummary =
    target.bidPrice !== null && target.liquidationRatioPct !== null
      ? `ショップ最安 ${formatYen(target.askPrice)} ／ 最高買取 ${formatYen(target.bidPrice)}（換金率 ${target.liquidationRatioPct.toFixed(1)}%）`
      : `ショップ最安 ${formatYen(target.askPrice)}（他店中央値 ${formatYen(ev?.shopMedianPrice ?? target.midPrice)} ／ 買取は未実測）`;

  const summaryPoints = [
    bidSummary,
    listings.length >= 2 && ev?.shopMaxPrice && target.askPrice !== null
      ? `Yahoo!ショップ実測 ${target.stockCount}件中、最安「${ev.shopName}」と最高値(${formatYen(ev.shopMaxPrice)})で最大 ${formatYen(Math.max(0, ev.shopMaxPrice - target.askPrice))} の価格差`
      : `売る場合の最良フリマ手取り目安は ${target.payout.bestFleaPlatform.name}（${formatYen(target.payout.bestFleaPlatform.netPayout)}）`,
    `収録: ${target.physicalCard.setName}（${target.physicalCard.releaseDate}発売）／ レギュレーション区分: ${target.regulationRisk}`,
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: [
      `対象カードデータ種別: ${target.quoteSourceLabel}（${ev?.shopName ?? 'シード試算'}）`,
      ...buildSourceNotes([`欧州Cardmarket換算レート目安: 1EUR=${eurJpyRate}円`]),
    ],
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    `<div id="sec-hero"></div>`,
    renderHeroCardShowcase(target, affiliateConfig),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      ...(shopCompareRows.length > 0 ? [{ id: 'sec-shops', label: `${target.logicalCard.name} 複数ショップ最安比較` }] : []),
      { id: 'sec-history', label: '30日間の価格推移（売値・フリマ・買取参考）' },
      { id: 'sec-payout', label: 'フリマ vs 買取 実質手取りシミュレーション' },
      { id: 'sec-buyback', label: 'おすすめ宅配買取・比較銘柄（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: `ショップ最安 Ask (${target.quoteSourceLabel})`,
        value: formatYen(target.askPrice),
        subtext: `在庫目安: ${target.stockCount}点 (${target.liquidityTier})`,
        accentColor: '#0f172a',
      },
      {
        label: target.bidPrice !== null ? 'フリマ中央 / 最高買取' : '他店中央値 / 最高値',
        value:
          target.bidPrice !== null
            ? `${formatYen(target.midPrice)} / ${formatYen(target.bidPrice)}`
            : `${formatYen(ev?.shopMedianPrice ?? target.midPrice)} / ${formatYen(ev?.shopMaxPrice ?? null)}`,
        subtext: `30日騰落: ${formatPct(target.change30dPct)}`,
        accentColor: '#2563eb',
      },
      {
        label: '実質換金率 / 値差率',
        value:
          target.liquidationRatioPct !== null
            ? `${target.liquidationRatioPct.toFixed(1)}% / ${target.bidAskSpreadPct?.toFixed(1)}%`
            : '買取未実測',
        subtext:
          target.bidAskSpreadYen !== null
            ? `値差額: ${formatYen(target.bidAskSpreadYen)}`
            : 'ショップ間比較ベースで表示中',
        accentColor: '#059669',
      },
      {
        label: '変動幅 / 最大下落(30日)',
        value: `${target.volatility30dPct.toFixed(1)}% / ${target.maxDrawdown30dPct.toFixed(1)}%`,
        subtext: `安定スコア: ${target.riskAdjustedScore.toFixed(2)}`,
        accentColor: '#d97706',
      },
    ]),
    renderCalloutBox(
      `値動きの特徴：${driverLabel} × ${target.regulationRisk}`,
      `${target.physicalCard.priceDriverNote} ${commentary.analystInsight} ${commentary.riskNote}`,
      'insight',
    ),
    ...(specSummaryParts.length > 0
      ? [
          renderCalloutBox(
            'TCGdex API カード性能＆欧州Cardmarket参照値',
            specSummaryParts.join(' ／ '),
            'info',
          ),
        ]
      : []),
    ...(shopCompareRows.length > 0
      ? [
          renderSectionHeading(
            '1. 複数ショップ 実売在庫・価格比較（Yahoo!実測）',
            '同じカードでも出品ショップによる価格差を一覧で確認',
            'sec-shops',
          ),
          renderResponsiveTable(
            [
              { label: '#', align: 'center' },
              { label: 'ショップ名' },
              { label: '販売価格', align: 'right' },
              { label: '最安比', align: 'center' },
              { label: '在庫リンク', align: 'center' },
            ],
            shopCompareRows,
          ),
        ]
      : []),
    renderSectionHeading(
      '2. 30日3軸価格推移（参考ベース推移）',
      `収録: ${target.physicalCard.setName} (${target.physicalCard.releaseDate}発売)`,
      'sec-history',
    ),
    renderResponsiveTable(
      [
        { label: '日付' },
        { label: 'ショップ最安 (Ask)', align: 'right' },
        { label: 'フリマ中央 (Mid)', align: 'right' },
        { label: '最高買取 (Bid)', align: 'right' },
      ],
      historyRows,
    ),
    ...(target.gradingPremiums.length > 0
      ? [
          renderSectionHeading('3. 鑑定グレード別プレミアム比較', '素体(未鑑定)を1.00倍とした場合の倍率（参考試算含む）'),
          renderHorizontalBarChart('鑑定グレード別 相場水準比較', gradingBars),
        ]
      : []),
    renderSectionHeading(
      '4. 売り方別・実質手取りシミュレーション',
      `想定売価 ${formatYen(target.payout.salePrice)}${target.bidPrice !== null ? ` vs 最高買取 ${formatYen(target.bidPrice)}` : ''}`,
      'sec-payout',
    ),
    renderCalloutBox('出口最適化の判定', target.payout.recommendationReason, 'info'),
    renderResponsiveTable(
      [
        { label: '売却チャネル' },
        { label: '手数料率', align: 'right' },
        { label: '手数料＋送料等', align: 'right' },
        { label: '実質手取り額', align: 'right' },
      ],
      payoutRows,
    ),
    renderSectionHeading('5. 競技需要（採用環境デッキ）とリスク', `合算メタシェア: ${target.totalDeckAdoptionSharePct.toFixed(1)}% / レギュ区分: ${target.regulationRisk}`),
    adoptingDeckHtml,
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      `💰 ${target.logicalCard.name}を売るなら比較必須！宅配買取チャネル（PR）`,
      'sec-buyback',
    ),
    ...(peerProfiles.length > 0
      ? [
          renderDetailedComparisonSection(
            '6. あわせて比較したい同系注目カード',
            '需要タイプが共通する比較対象カードの価格差とスペック',
            peerProfiles,
            affiliateConfig,
            globalMetricsMap,
            undefined,
            3,
          ),
        ]
      : []),
    renderCrossCheckLinksBox('7. 国内・海外11サイト 相場裏取りリンク', crossLinks),
    renderGlossaryBox(),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'card-valuation',
    asOfDateJst,
    dedupeKey: `card-valuation:${target.physicalCard.id}:${asOfDateJst}`,
    title: `【銘柄分析】${target.logicalCard.name}（${target.physicalCard.setCode} ${rarityLabel}）の複数ショップ価格・鑑定倍率・売り方比較`,
    categoryName: ARTICLE_CATEGORY_MAP['card-valuation'],
    keywords: [
      'ポケモンカード',
      target.logicalCard.name,
      target.physicalCard.setCode,
      '最安比較',
      'PSA10',
      '買取相場',
    ],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
    targetCardId: target.physicalCard.id,
  };
}

async function generateAssetHistoryArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const history = options.history ?? { records: [] };
  const targetCase = options.targetHistoryId
    ? HISTORICAL_ASSET_CASE_STUDIES.find((c) => c.id === options.targetHistoryId)
    : selectNextHistoricalAsset(HISTORICAL_ASSET_CASE_STUDIES, history);

  if (!targetCase) {
    throw new Error(`指定された歴史ケースIDが見つかりません: ${options.targetHistoryId}`);
  }

  const relatedProfiles = targetCase.relatedPhysicalCardIds
    .map((id) => profiles.find((p) => p.physicalCard.id === id))
    .filter((p): p is CardFinancialProfile => p !== undefined);

  const galleryProfiles =
    relatedProfiles.length >= 2
      ? relatedProfiles
      : [...relatedProfiles, ...summary.topMomentum.slice(0, 3)];

  const context: EditorialContext = {
    articleType: 'asset-history',
    asOfDateJst,
    headline: targetCase.title,
    metricsSummary: {
      eraLabel: targetCase.eraLabel,
      categoryTheme: targetCase.categoryTheme,
      ipPower: targetCase.fiveFactorScores.ipPower,
      supplyScarcity: targetCase.fiveFactorScores.supplyScarcity,
      globalDemand: targetCase.fiveFactorScores.globalDemand,
    },
    highlights: [targetCase.summary, targetCase.financialLesson],
    riskFactors: [targetCase.riskLesson],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const factorBars = [
    {
      label: 'IP・キャラクター人気 (IP Power)',
      valueText: `${targetCase.fiveFactorScores.ipPower} / 5`,
      ratioPct: (targetCase.fiveFactorScores.ipPower / 5) * 100,
      colorHex: '#2563eb',
    },
    {
      label: '供給制約・絶版/封入希少性 (Scarcity)',
      valueText: `${targetCase.fiveFactorScores.supplyScarcity} / 5`,
      ratioPct: (targetCase.fiveFactorScores.supplyScarcity / 5) * 100,
      colorHex: '#7c3aed',
    },
    {
      label: 'イラスト・コレクション評価 (Art Value)',
      valueText: `${targetCase.fiveFactorScores.artValue} / 5`,
      ratioPct: (targetCase.fiveFactorScores.artValue / 5) * 100,
      colorHex: '#db2777',
    },
    {
      label: '海外需要・国際流動性 (Global Demand)',
      valueText: `${targetCase.fiveFactorScores.globalDemand} / 5`,
      ratioPct: (targetCase.fiveFactorScores.globalDemand / 5) * 100,
      colorHex: '#059669',
    },
    {
      label: '鑑定難度・状態プレミアム (Grading)',
      valueText: `${targetCase.fiveFactorScores.gradingDifficulty} / 5`,
      ratioPct: (targetCase.fiveFactorScores.gradingDifficulty / 5) * 100,
      colorHex: '#d97706',
    },
  ];

  const timelineRows: TableCell[][] = targetCase.timeline.map((pt) => [
    { text: pt.period },
    { text: pt.event },
    { text: pt.priceContext },
  ]);

  const leadRel = relatedProfiles[0];
  const crossLinks = leadRel
    ? buildCardCrossCheckLinks(
        leadRel.logicalCard.name,
        leadRel.physicalCard.setCode,
        leadRel.physicalCard.cardNumber,
      )
    : buildCardCrossCheckLinks('ポケモンカード', '', '');

  const summaryPoints = [
    `解説テーマ：${targetCase.eraLabel}「${targetCase.categoryTheme}」`,
    `歴史から学べる核心：${targetCase.financialLesson}`,
    '現行市場で比較対象となる関連カードの実測ショップ価格・最新比較と長期保管グッズも紹介',
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes([
      `歴史ケーススタディ対象時代: ${targetCase.eraLabel}（${targetCase.categoryTheme}）`,
    ]),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-factors', label: '高額化する5大要素のスコア分析' },
      { id: 'sec-timeline', label: '価格形成のタイムライン（当時〜現在）' },
      { id: 'sec-related', label: '現行市場の関連注目カード（ショップ価格比較）' },
      { id: 'sec-gear', label: '長期保管に欠かせない保護グッズ（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderCalloutBox(
      `歴史的背景サマリー（${targetCase.eraLabel}）`,
      `${targetCase.historicalRangeNote} ${commentary.analystInsight}`,
      'insight',
    ),
    renderSectionHeading(
      '1. 資産価値を支える5大金融ファクター評価',
      '過去事例における構造的強みの分解（5段階参考スコア）',
      'sec-factors',
    ),
    renderHorizontalBarChart('5大アセット評価ファクター', factorBars),
    renderSectionHeading(
      '2. 価格形成と市場構造のタイムライン',
      '黎明・流通・成熟の各フェーズで何が起きたか',
      'sec-timeline',
    ),
    renderResponsiveTable(
      [
        { label: 'フェーズ' },
        { label: '市場イベント・需給変化' },
        { label: '価格形成の特徴' },
      ],
      timelineRows,
    ),
    renderCalloutBox('金融的教訓（リスク・留意点）', `${targetCase.financialLesson} ${commentary.riskNote}`, 'warn'),
    renderDetailedComparisonSection(
      '3. 現行市場で比較したい関連カード（ショップ価格差＆解説）',
      '過去の歴史と照らし合わせて追跡したい現行銘柄',
      galleryProfiles,
      affiliateConfig,
      globalMetricsMap,
      'sec-related',
      4,
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderCrossCheckLinksBox('4. 長期チャート・海外相場 横断リンク（ポケカチャート / PriceCharting 等）', crossLinks),
    renderGlossaryBox(),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'asset-history',
    asOfDateJst,
    dedupeKey: `asset-history:${targetCase.id}:${asOfDateJst}`,
    title: `【ポケカ高額史】${targetCase.title}｜5大要因と現行相場への教訓`,
    categoryName: ARTICLE_CATEGORY_MAP['asset-history'],
    keywords: ['ポケカ歴史', '高額カード', 'ポケカ投資', targetCase.categoryTheme, 'PSA10'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
    targetHistoryId: targetCase.id,
  };
}

async function generateGradingSpreadArticle(
  asOfDateJst: string,
  summary: MarketIndexSummary,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const topList = summary.topGradingPremium;
  const topItem = topList[0];

  const context: EditorialContext = {
    articleType: 'grading-spread',
    asOfDateJst,
    headline: `【${asOfDateJst}】PSA10・ARS10+ 鑑定プレミアム倍率分析`,
    metricsSummary: {
      analyzedCount: topList.length,
      topCard: topItem ? topItem.profile.logicalCard.name : 'なし',
      topMultiple: topItem?.bestGrade.multipleVsRaw ?? null,
    },
    highlights: [
      topItem && topItem.bestGrade.multipleVsRaw
        ? `最高倍率は${topItem.profile.logicalCard.name}の${topItem.bestGrade.grade}（未鑑定比 ${topItem.bestGrade.multipleVsRaw.toFixed(2)}倍）`
        : '主要高額カードの鑑定倍率を集計',
    ],
    riskFactors: [
      '鑑定費用（PSA目安5,500円・ARS目安4,500円・BGS目安7,000円）や返送待ち期間中の相場下落リスクを考慮する必要があります。',
      'センタリング・白欠け等でPSA9以下に留まった場合、素体価格と大差ない水準になる点に注意が必要です。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const maxMult = Math.max(
    1,
    ...topList.map((item) => item.bestGrade.multipleVsRaw ?? 1),
  );

  const barItems = topList.map((item) => ({
    label: `${item.profile.logicalCard.name} (${item.profile.physicalCard.rarity}) / ${item.bestGrade.grade}`,
    valueText: `${item.bestGrade.multipleVsRaw?.toFixed(2) ?? '-'}倍 (${formatYen(item.bestGrade.midPrice ?? item.bestGrade.shopMinPrice)})`,
    ratioPct: ((item.bestGrade.multipleVsRaw ?? 1) / maxMult) * 100,
    colorHex: item.bestGrade.grade === 'ARS10+' ? '#d97706' : '#2563eb',
  }));

  const rows: TableCell[][] = topList.map((item) => {
    const rawMid = item.profile.midPrice ?? item.profile.askPrice;
    const psa10 = item.profile.gradingPremiums.find((g) => g.grade === 'PSA10');
    const arsPlus = item.profile.gradingPremiums.find((g) => g.grade === 'ARS10+');
    return [
      { html: resolveCardNameCell(item.profile) },
      { text: formatYen(rawMid), align: 'right' },
      {
        text: psa10
          ? `${formatYen(psa10.midPrice)} (${psa10.multipleVsRaw?.toFixed(2) ?? '-'}倍)`
          : '-',
        align: 'right',
      },
      {
        text: arsPlus
          ? `${formatYen(arsPlus.midPrice)} (${arsPlus.multipleVsRaw?.toFixed(2) ?? '-'}倍)`
          : '-',
        align: 'right',
      },
      {
        text:
          item.bestGrade.estimatedNetArbitrageYen !== null
            ? formatYen(item.bestGrade.estimatedNetArbitrageYen)
            : '-',
        align: 'right',
      },
    ];
  });

  const crossLinks = topItem
    ? buildCardCrossCheckLinks(
        topItem.profile.logicalCard.name,
        topItem.profile.physicalCard.setCode,
        topItem.profile.physicalCard.cardNumber,
      )
    : buildCardCrossCheckLinks('ポケモンカード', '', '');

  const summaryPoints = [
    topItem && topItem.bestGrade.multipleVsRaw
      ? `鑑定で価格差が出やすい筆頭は「${topItem.profile.logicalCard.name}」（素体比 ${topItem.bestGrade.multipleVsRaw.toFixed(2)}倍）`
      : 'PSA10・ARS10+の未鑑定比プレミアム倍率をランキング',
    '実売Askを上回る矛盾のないデータのみに厳選したうえで鑑定手数料（PSA約5,500円・ARS約4,500円）控除後の差額を比較',
    '素体仕入れ時のショップ最安比較と、PSA/ARSケースのUV保護グッズをまとめて確認可能',
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes([
      '鑑定品相場・鑑定コスト目安（PSA 5,500円 / ARS 4,500円 / BGS 7,000円）は理論比較用の参考試算値を含みます。',
    ]),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-chart', label: 'PSA10 / ARS10+ 鑑定倍率ランキング' },
      { id: 'sec-table', label: 'グレード別相場＆理論差額一覧' },
      { id: 'sec-cards-detail', label: '鑑定人気カードの素体ショップ比較' },
      { id: 'sec-gear', label: '鑑定ケース保護グッズ＆保管用品（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderCalloutBox('鑑定プレミアムの構造分析', `${commentary.analystInsight} ${commentary.riskNote}`, 'insight'),
    renderSectionHeading(
      '1. 最高鑑定プレミアム倍率ランキング',
      '未鑑定(素体)に対する PSA10 / ARS10+ 評価倍率',
      'sec-chart',
    ),
    renderHorizontalBarChart('未鑑定比 鑑定プレミアム倍率（倍）', barItems),
    renderSectionHeading(
      '2. 鑑定グレード別スプレッド＆理論差額（参考試算）',
      '鑑定手数料目安控除後の価格差（10点取得前提の理論値）',
      'sec-table',
    ),
    renderResponsiveTable(
      [
        { label: 'カード名 / 型番' },
        { label: '未鑑定 基準値', align: 'right' },
        { label: 'PSA10 (倍率)', align: 'right' },
        { label: 'ARS10+ (倍率)', align: 'right' },
        { label: '理論純差額(参考)', align: 'right' },
      ],
      rows,
    ),
    renderDetailedComparisonSection(
      '3. 鑑定人気カードの素体実売ショップ比較',
      '素体購入時の最安ショップと他店価格差をチェック',
      topList.map((x) => x.profile),
      affiliateConfig,
      globalMetricsMap,
      'sec-cards-detail',
      4,
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderCrossCheckLinksBox('4. 鑑定品・海外相場 横断確認リンク', crossLinks),
    renderGlossaryBox(),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'grading-spread',
    asOfDateJst,
    dedupeKey: `grading-spread:${asOfDateJst}`,
    title: `【鑑定プレミアム分析】PSA10とARS10+の価格倍率TOP${topList.length}＆コスト控除後の実質値差`,
    categoryName: ARTICLE_CATEGORY_MAP['grading-spread'],
    keywords: ['PSA10', 'ARS10+', 'ポケカ鑑定', 'スプレッド', 'ポケモンカード'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
  };
}

async function generateDailyMarketArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  limitless: LiveLimitlessSnapshot,
  feeds: LiveFeedsSnapshot,
  bookoff: LiveBookoffSnapshot,
  globalMetricsMap: Map<string, CardGlobalMetric>,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const leadTop = summary.topMomentum[0];
  const topLiq = summary.topLiquidation[0];
  const dealLine = summarizeTopShopDeal(profiles);

  const context: EditorialContext = {
    articleType: 'daily-market',
    asOfDateJst,
    headline: `【${asOfDateJst}】ポケカ資産市場 日次市況レポート`,
    metricsSummary: {
      trackedAssetCount: summary.trackedAssetCount,
      liveVerifiedCount: summary.liveVerifiedCount,
      avgChange30dPct: summary.avgChange30dPct,
      avgLiquidationRatioPct: summary.avgLiquidationRatioPct,
      avgBidAskSpreadPct: summary.avgBidAskSpreadPct,
    },
    highlights: [
      leadTop
        ? `30日騰落率トップは${leadTop.logicalCard.name}(${leadTop.physicalCard.rarity})で${formatPct(leadTop.change30dPct)}`
        : '主要銘柄を横断集計',
      dealLine ??
        (topLiq && topLiq.liquidationRatioPct !== null
          ? `換金率首位は${topLiq.logicalCard.name}の${topLiq.liquidationRatioPct}%`
          : '実売・流動性を集計'),
    ],
    riskFactors: [
      '在庫数が3点以下の薄商い枠は1件の成約で表示最安値が大きく跳ねやすいため、他店中央値との比較が不可欠です。',
      'Hレギュレーション採用カードのローテーション警戒による季節変動に留意が必要です。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const sectorRows: TableCell[][] = summary.sectorPerformance.map((sec) => [
    { text: sec.label },
    { text: `${sec.count}銘柄`, align: 'right' },
    { html: renderChangeBadge(sec.avgChange30dPct), align: 'center' },
    { html: renderLiquidationBadge(sec.avgLiquidationRatioPct), align: 'center' },
  ]);

  const momentumRows: TableCell[][] = summary.topMomentum.map((p, idx) => [
    { text: `${idx + 1}位`, align: 'center' },
    { html: resolveCardNameCell(p) },
    { text: formatYen(p.askPrice), align: 'right' },
    { text: p.bidPrice !== null ? formatYen(p.bidPrice) : '未実測', align: 'right' },
    { html: renderLiquidationBadge(p.liquidationRatioPct), align: 'center' },
    { html: renderChangeBadge(p.change30dPct), align: 'center' },
    { text: p.quoteSourceLabel, align: 'center' },
  ]);

  const summaryPoints = [
    dealLine ?? `全${summary.trackedAssetCount}銘柄の30日平均値動きは ${formatPct(summary.avgChange30dPct)}`,
    leadTop
      ? `直近30日のモメンタムトップは「${leadTop.logicalCard.name}」（${formatPct(leadTop.change30dPct)}）`
      : '主要セクター別の騰落率と換金効率を集計',
    `国内主要メディア最新記事＋海外直近${limitless.sampleTournaments}大会の優勝デッキ速報も1記事で確認可能`,
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes(),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-deals', label: '今すぐ確認したいショップ間価格差ランキング' },
      { id: 'sec-news', label: '国内RSS＆海外大会 最新環境レポート' },
      { id: 'sec-sectors', label: 'タイプ別＆モメンタム上位一覧表' },
      { id: 'sec-cards-detail', label: '注目モメンタムカードのショップ比較＆解説' },
      { id: 'sec-bookoff', label: 'ブックオフ公式 高価買取リスト（最新実測TOP12）' },
      { id: 'sec-buyback', label: '利益確定に使える宅配買取比較（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: '監視銘柄 / 実測連携',
        value: `${summary.trackedAssetCount} / ${summary.liveVerifiedCount}件`,
        subtext: 'API・CSV実測と試算を分離管理',
        accentColor: '#0f172a',
      },
      {
        label: '全銘柄 30日平均騰落',
        value: formatPct(summary.avgChange30dPct),
        subtext: `7日平均: ${formatPct(summary.avgChange7dPct)}`,
        accentColor: summary.avgChange30dPct >= 0 ? '#059669' : '#dc2626',
      },
      {
        label: '計測済み平均換金率',
        value: `${summary.avgLiquidationRatioPct.toFixed(1)}%`,
        subtext: '店頭買値に対する最高買取の比率',
        accentColor: '#2563eb',
      },
      {
        label: '計測済み平均値差',
        value: `${summary.avgBidAskSpreadPct.toFixed(1)}%`,
        subtext: '売買摩擦コストの全体目安',
        accentColor: '#d97706',
      },
    ]),
    renderShopDealTable(
      profiles,
      affiliateConfig,
      '1. 本日のお得な実売価格差ランキング（Yahoo!ショップ比較）',
      'sec-deals',
    ),
    renderLiveTournamentNewsSection(limitless, feeds, 'sec-news'),
    renderCalloutBox('本日の市況所見・リスクメモ', `${commentary.analystInsight} ${commentary.riskNote}`, 'insight'),
    renderSectionHeading(
      '2. 需要タイプ別パフォーマンス＆30日値動き上位',
      'コレクター枠・対戦パーツ・希少枠の30日比較とモメンタムTOP',
      'sec-sectors',
    ),
    renderResponsiveTable(
      [
        { label: 'カテゴリー' },
        { label: '銘柄数', align: 'right' },
        { label: '30日平均騰落', align: 'center' },
        { label: '平均換金率', align: 'center' },
      ],
      sectorRows,
    ),
    renderResponsiveTable(
      [
        { label: '順位', align: 'center' },
        { label: 'カード名 / 型番' },
        { label: 'ショップ最安', align: 'right' },
        { label: '最高買取', align: 'right' },
        { label: '換金状況', align: 'center' },
        { label: '30日値動き', align: 'center' },
        { label: '出典', align: 'center' },
      ],
      momentumRows,
    ),
    renderDetailedComparisonSection(
      '3. 本日の注目モメンタムカード（ショップ別比較＆解説）',
      '上位カードの最安店舗と他店中央値を比較',
      summary.topMomentum,
      affiliateConfig,
      globalMetricsMap,
      'sec-cards-detail',
      4,
    ),
    renderBookoffBuybackSection(bookoff, 12, affiliateConfig, 'sec-bookoff'),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 相場上昇時の整理・利益確定に！おすすめ宅配買取比較（PR）',
      'sec-buyback',
    ),
    renderGlossaryBox(),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'daily-market',
    asOfDateJst,
    dedupeKey: `daily-market:${asOfDateJst}`,
    title: `【${asOfDateJst} ポケカ市況】ショップ最安価格差＆最新大会トレンド・値動き注目銘柄まとめ`,
    categoryName: ARTICLE_CATEGORY_MAP['daily-market'],
    keywords: ['ポケモンカード', 'ポケカ相場', 'ショップ比較', '大会トレンド', '市況レポート'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
  };
}

export async function generateBlogArticle(
  options: GenerateBlogArticleOptions = {},
): Promise<GeneratedArticle> {
  const asOfDateJst = options.asOfDateJst ?? getJstDateString();
  const resolvedType: BlogArticleType =
    !options.articleType || options.articleType === 'auto'
      ? resolveAutoArticleType(asOfDateJst)
      : options.articleType;

  const baseAffiliate = options.affiliateConfig ?? loadAffiliateConfig();
  const amazonOverride =
    (options.amazonTag ?? '').trim() || baseAffiliate.amazonAssociateTag;
  const affiliateConfig: AffiliateConfig = {
    ...baseAffiliate,
    amazonAssociateTag: amazonOverride,
  };

  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();
  const limitless = getLimitlessSnapshot();
  const feeds = getFeedsSnapshot();
  const tcgdex = getTcgdexSnapshot();
  const bookoff = getBookoffSnapshot();
  const profiles = buildAllFinancialProfiles(logicalCards, physicalCards, decks);
  const summary = buildMarketIndexSummary(profiles, limitless, feeds, tcgdex, asOfDateJst);
  const eurJpyRate = resolveEurJpyRate();
  const globalMetrics = attachGlobalMarketMetrics(profiles, tcgdex, eurJpyRate);
  const globalMetricsMap = new Map(globalMetrics.map((gm) => [gm.profile.physicalCard.id, gm]));

  let draftArticle: Omit<GeneratedArticle, 'compliance'>;
  switch (resolvedType) {
    case 'high-value-ranking':
      draftArticle = await generateHighValueRankingArticle(
        asOfDateJst,
        profiles,
        summary,
        limitless,
        feeds,
        bookoff,
        globalMetricsMap,
        options,
        affiliateConfig,
      );
      break;
    case 'spread-exit':
    case 'exit-strategy': {
      const generated = await generateSpreadExitArticle(
        asOfDateJst,
        profiles,
        summary,
        limitless,
        feeds,
        bookoff,
        globalMetricsMap,
        options,
        affiliateConfig,
      );
      draftArticle =
        resolvedType === 'exit-strategy'
          ? {
              ...generated,
              articleType: 'exit-strategy',
              dedupeKey: `exit-strategy:${asOfDateJst}`,
              categoryName: ARTICLE_CATEGORY_MAP['exit-strategy'],
            }
          : generated;
      break;
    }
    case 'grading-spread':
      draftArticle = await generateGradingSpreadArticle(
        asOfDateJst,
        summary,
        globalMetricsMap,
        options,
        affiliateConfig,
      );
      break;
    case 'catalyst-watchlist':
      draftArticle = await generateCatalystWatchlistArticle(
        asOfDateJst,
        profiles,
        summary,
        limitless,
        feeds,
        tcgdex,
        globalMetricsMap,
        options,
        affiliateConfig,
      );
      break;
    case 'deck-cost-analysis':
      draftArticle = await generateDeckCostAnalysisArticle(
        asOfDateJst,
        profiles,
        summary,
        limitless,
        feeds,
        globalMetricsMap,
        options,
        affiliateConfig,
      );
      break;
    case 'card-valuation':
      draftArticle = await generateCardValuationArticle(
        asOfDateJst,
        profiles,
        summary,
        globalMetricsMap,
        options,
        affiliateConfig,
      );
      break;
    case 'asset-history':
      draftArticle = await generateAssetHistoryArticle(
        asOfDateJst,
        profiles,
        summary,
        globalMetricsMap,
        options,
        affiliateConfig,
      );
      break;
    case 'daily-market':
      draftArticle = await generateDailyMarketArticle(
        asOfDateJst,
        profiles,
        summary,
        limitless,
        feeds,
        bookoff,
        globalMetricsMap,
        options,
        affiliateConfig,
      );
      break;
  }

  const preferredIds = draftArticle.targetHistoryId
    ? HISTORICAL_ASSET_CASE_STUDIES.find((c) => c.id === draftArticle.targetHistoryId)
        ?.relatedPhysicalCardIds ?? []
    : [];
  const preferredProfiles = preferredIds
    .map((id) => profiles.find((p) => p.physicalCard.id === id))
    .filter((p): p is CardFinancialProfile => p !== undefined);

  const leadCard = selectLeadCardProfile(
    resolvedType,
    profiles,
    preferredProfiles,
    draftArticle.targetCardId ?? options.targetCardId,
  );

  if (resolvedType !== 'card-valuation' && leadCard && hasLiveCardThumbnail(leadCard)) {
    const cardBannerHtml = renderCardEyecatchBanner(
      leadCard,
      `注目ポケモンカード // ${draftArticle.categoryName}`,
      affiliateConfig,
    );
    const prHtml = buildPrDisclosureHtml();
    if (draftArticle.htmlBody.startsWith(prHtml)) {
      draftArticle = {
        ...draftArticle,
        htmlBody: `${prHtml}${cardBannerHtml}${draftArticle.htmlBody.slice(prHtml.length)}`,
      };
    } else {
      draftArticle = {
        ...draftArticle,
        htmlBody: `${cardBannerHtml}${draftArticle.htmlBody}`,
      };
    }
  }

  const eyecatchUrl =
    options.eyecatchUrl !== undefined
      ? options.eyecatchUrl
      : getThumbnailUrlForArticleType(resolvedType);

  if (eyecatchUrl) {
    const footerBannerHtml = renderCategoryFooterBanner(
      eyecatchUrl,
      draftArticle.title,
      `CATEGORY ARCHIVE // ${draftArticle.categoryName}`,
    );
    const disclaimerMarker = '<div data-compliance="financial-disclaimer"';
    const disclaimerIndex = draftArticle.htmlBody.lastIndexOf(disclaimerMarker);
    if (disclaimerIndex >= 0) {
      draftArticle = {
        ...draftArticle,
        htmlBody: `${draftArticle.htmlBody.slice(0, disclaimerIndex)}${footerBannerHtml}${draftArticle.htmlBody.slice(disclaimerIndex)}`,
      };
    } else {
      draftArticle = {
        ...draftArticle,
        htmlBody: `${draftArticle.htmlBody}${footerBannerHtml}`,
      };
    }
  }

  if (affiliateConfig.valueCommerceSid && affiliateConfig.valueCommercePid) {
    const vcBeacon = `<img src="https://ad.jp.ap.valuecommerce.com/servlet/gifbanner?sid=${encodeURIComponent(affiliateConfig.valueCommerceSid)}&amp;pid=${encodeURIComponent(affiliateConfig.valueCommercePid)}" width="1" height="1" alt="" style="width:1px;height:1px;border:0;display:inline;" />`;
    draftArticle = {
      ...draftArticle,
      htmlBody: `${draftArticle.htmlBody}${vcBeacon}`,
    };
  }

  const compliance = validateArticleCompliance(draftArticle);
  return {
    ...draftArticle,
    compliance,
  };
}
