import {
  AffiliateConfig,
  getBuybackAffiliateOffers,
  getProtectionGearOffers,
  loadAffiliateConfig,
} from '@/blog/affiliate';
import {
  buildFinancialDisclaimerHtml,
  buildPrDisclosureHtml,
  escapeHtml,
  validateArticleCompliance,
} from '@/blog/compliance';
import { GeminiEnhanceOptions, generateEditorialCommentary } from '@/blog/geminiEnhancer';
import {
  renderBuybackAffiliateBox,
  renderCalloutBox,
  renderCardEyecatchBanner,
  renderCardLinkRow,
  renderCategoryFooterBanner,
  renderChangeBadge,
  renderCrossCheckLinksBox,
  renderFeaturedCardGallery,
  renderGlossaryBox,
  renderHeroCardShowcase,
  renderHorizontalBarChart,
  renderKpiGrid,
  renderLiquidationBadge,
  renderProtectionGearAffiliateBox,
  renderQuickSummaryBox,
  renderResponsiveTable,
  renderSectionHeading,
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
  computeSetScarcityMetrics,
  resolveEurJpyRate,
} from '@/lib/marketIntelligence';
import { BUYBACK_GUIDES } from '@/lib/payoutSimulator';
import {
  getDecks,
  getFeedsSnapshot,
  getLimitlessSnapshot,
  getLogicalCards,
  getPhysicalCards,
  getTcgdexSnapshot,
} from '@/lib/repository';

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
    '価格ソース: Yahoo!ショッピング商品検索API V3 / 楽天市場API / 手動CSV（未連携枠はMVP参考試算値）',
    '大会メタ・カード詳細・新弾情報: Limitless TCG API / TCGdex API / CardBase API互換 / 国内ポケカメディア公式RSS',
  ];
}

function renderLinksSection(
  title: string,
  profiles: CardFinancialProfile[],
  affiliateConfig: AffiliateConfig,
  anchorId?: string,
): string {
  const rows = profiles
    .map((profile) =>
      renderCardLinkRow(profile, {
        affiliateConfig,
        includeThumbnail: true,
      }),
    )
    .join('');
  return `${renderSectionHeading(title, '拡大カード画像・3軸価格 & 各ショップ最安比較リンク（PR）', anchorId)}${rows}`;
}

function resolveCardNameCell(p: CardFinancialProfile): string {
  const rarityLabel = RARITY_LABELS[p.physicalCard.rarity] ?? p.physicalCard.rarity;
  return `<strong>${escapeHtml(p.logicalCard.name)}</strong><br/><span style="font-size:11px;color:#64748b;">${escapeHtml(p.physicalCard.setCode)} ${escapeHtml(p.physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}</span>`;
}

async function generateHighValueRankingArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const eurJpyRate = resolveEurJpyRate();
  const tcgdex = getTcgdexSnapshot();
  const globalMetrics = attachGlobalMarketMetrics(profiles, tcgdex, eurJpyRate);
  const topHighValue = [...globalMetrics]
    .sort(
      (a, b) =>
        (b.profile.midPrice ?? b.profile.askPrice ?? 0) -
        (a.profile.midPrice ?? a.profile.askPrice ?? 0),
    )
    .slice(0, 10);

  const leader = topHighValue[0];
  const context: EditorialContext = {
    articleType: 'high-value-ranking',
    asOfDateJst,
    headline: `【${asOfDateJst}】高額ポケカ資産ランキングTOP10`,
    metricsSummary: {
      topCardName: leader?.profile.logicalCard.name ?? '',
      topAskPrice: leader?.profile.askPrice ?? null,
      liveVerifiedCount: summary.liveVerifiedCount,
    },
    highlights: [
      leader
        ? `首位は${leader.profile.logicalCard.name}(${leader.profile.physicalCard.rarity})でショップ最安${formatYen(leader.profile.askPrice)}`
        : '主要高額カードTOP10を集計',
      `追跡${summary.trackedAssetCount}銘柄の平均換金率は${summary.avgLiquidationRatioPct.toFixed(1)}%`,
    ],
    riskFactors: [
      '最高価格帯は流通在庫が少なくスプレッド（売値と買値の差）が拡大しやすいため、未鑑定と鑑定品の流動性差に留意が必要です。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const rankingRows: TableCell[][] = topHighValue.map((item, idx) => {
    const p = item.profile;
    const psa10 = p.gradingPremiums.find((g) => g.grade === 'PSA10');
    const arsPlus = p.gradingPremiums.find((g) => g.grade === 'ARS10+');
    return [
      { text: `${idx + 1}位`, align: 'center' },
      { html: resolveCardNameCell(p) },
      { text: formatYen(p.askPrice), align: 'right' },
      { text: formatYen(p.bidPrice), align: 'right' },
      { html: renderLiquidationBadge(p.liquidationRatioPct), align: 'center' },
      { text: psa10 ? formatYen(psa10.midPrice) : '-', align: 'right' },
      { text: arsPlus ? formatYen(arsPlus.midPrice) : '-', align: 'right' },
      { text: item.cardmarketTrendJpy ? formatYen(item.cardmarketTrendJpy) : '-', align: 'right' },
    ];
  });

  const leadProfile = leader?.profile;
  const crossCheckLinks = leadProfile
    ? buildCardCrossCheckLinks(
        leadProfile.logicalCard.name,
        leadProfile.physicalCard.setCode,
        leadProfile.physicalCard.cardNumber,
      )
    : buildCardCrossCheckLinks('ポケモンカード', '', '');

  const summaryPoints = [
    leader
      ? `今回の高額トップは「${leader.profile.logicalCard.name}」（売値目安 ${formatYen(leader.profile.askPrice)} / 買取目安 ${formatYen(leader.profile.bidPrice)}）`
      : '主要高額カード10銘柄の売値・買取・鑑定相場を比較',
    `全追跡${summary.trackedAssetCount}銘柄の平均換金率は ${summary.avgLiquidationRatioPct.toFixed(1)}%（75%以上が高換金の目安）`,
    '注目カードの大きな実測画像と、最安ショップ・宅配買取・保護グッズへの比較導線を一括整理',
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes([
      `欧州Cardmarket相場はTCGdex API取得のEURトレンド価格を参考レート 1EUR=${eurJpyRate}円で円換算しています。`,
    ]),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-gallery', label: '注目の高額カード（拡大画像＆最安チェック）' },
      { id: 'sec-ranking', label: '高額ポケカランキング TOP10比較表' },
      { id: 'sec-shops', label: '上位銘柄のショップ在庫・価格リンク' },
      { id: 'sec-buyback', label: '高額売却向けおすすめ宅配買取（PR）' },
      { id: 'sec-gear', label: '高額カードを守る必須保護グッズ（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: '時価総額トップ銘柄',
        value: leader ? leader.profile.logicalCard.name : '-',
        subtext: leader ? `売値 ${formatYen(leader.profile.askPrice)}` : undefined,
        accentColor: '#0f172a',
      },
      {
        label: '監視銘柄 / 実測連携',
        value: `${summary.trackedAssetCount} / ${summary.liveVerifiedCount}件`,
        subtext: 'API実測と参考試算を区分表示',
        accentColor: '#2563eb',
      },
      {
        label: '30日平均の値動き',
        value: formatPct(summary.avgChange30dPct),
        subtext: `7日平均: ${formatPct(summary.avgChange7dPct)}`,
        accentColor: '#059669',
      },
      {
        label: '全体平均の換金率',
        value: `${summary.avgLiquidationRatioPct.toFixed(1)}%`,
        subtext: `平均値差(スプレッド): ${summary.avgBidAskSpreadPct.toFixed(1)}%`,
        accentColor: '#d97706',
      },
    ]),
    renderGlossaryBox(),
    renderFeaturedCardGallery(
      '1. 注目の高額カードギャラリー（拡大画像）',
      topHighValue.map((x) => x.profile),
      affiliateConfig,
      'sec-gallery',
    ),
    renderCalloutBox('高額帯を読み解くポイント', commentary.analystInsight, 'insight'),
    renderSectionHeading(
      '2. 高額ポケモンカード資産ランキング TOP10',
      `売値(Ask) / 買取(Bid) / 換金率判定 × PSA10 / ARS10+ × 欧州相場換算 (1EUR=${eurJpyRate}円目安)`,
      'sec-ranking',
    ),
    renderResponsiveTable(
      [
        { label: '順位', align: 'center' },
        { label: 'カード名 / 型番' },
        { label: 'ショップ最安', align: 'right' },
        { label: '最高買取', align: 'right' },
        { label: '換金しやすさ', align: 'center' },
        { label: 'PSA10(参考)', align: 'right' },
        { label: 'ARS10+(参考)', align: 'right' },
        { label: '欧州相場換算', align: 'right' },
      ],
      rankingRows,
    ),
    renderCalloutBox('売買前の注意点', commentary.riskNote, 'warn'),
    renderLinksSection(
      '3. 上位銘柄の詳細価格・在庫リンク',
      topHighValue.slice(0, 6).map((x) => x.profile),
      affiliateConfig,
      'sec-shops',
    ),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 高額カードを賢く現金化！おすすめ宅配買取（PR）',
      'sec-buyback',
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderCrossCheckLinksBox('4. 主要相場サイト横断リンク（価格裏取り用）', crossCheckLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'high-value-ranking',
    asOfDateJst,
    dedupeKey: `high-value-ranking:${asOfDateJst}`,
    title: `【${asOfDateJst} 高額ポケカランキングTOP10】未鑑定・PSA10・ARS10+と欧州相場を画像付きで比較`,
    categoryName: ARTICLE_CATEGORY_MAP['high-value-ranking'],
    keywords: ['ポケカ高額ランキング', 'PSA10', 'ARS10+', 'ポケカ相場', 'ポケモンカード'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
  };
}

async function generateSpreadExitArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const targets = [...profiles]
    .filter((p) => (p.askPrice ?? 0) >= 1500 && p.liquidationRatioPct !== null)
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
        ? `最も換金率が高い銘柄は${lead.logicalCard.name}(${lead.physicalCard.rarity})の${lead.liquidationRatioPct.toFixed(1)}%`
        : '主要銘柄のスプレッドを集計',
      `全体の平均スプレッド率は${summary.avgBidAskSpreadPct.toFixed(1)}%`,
    ],
    riskFactors: [
      'スプレッド率が40%を超える銘柄は、ショップ購入直後に売却すると大きく目減りするため短期売買には向きません。',
      'フリマ出品は純手取りが高い一方、梱包・状態クレーム対応・配送事故リスクを考慮する必要があります。',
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
      ? `一番目減りしにくい高換金カードは「${lead.logicalCard.name}」（換金率 ${lead.liquidationRatioPct.toFixed(1)}%）`
      : '主要カード1,500円以上の換金効率を比較',
    `市場全体の平均換金率は ${summary.avgLiquidationRatioPct.toFixed(1)}% ／ 売値と買値の差は平均 ${summary.avgBidAskSpreadPct.toFixed(1)}%`,
    'フリマ出品（手数料5%〜10%）と宅配買取の手取り額を比べ、最適な売り方（出口）が一目でわかる構成',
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
      { id: 'sec-gallery', label: '換金しやすい注目カード（拡大画像）' },
      { id: 'sec-best-liq', label: '値差が小さい高換金ランキング TOP6' },
      { id: 'sec-payout', label: 'フリマ vs 買取 実質手取り比較' },
      { id: 'sec-buyback', label: '目的別おすすめトレカ宅配買取（PR）' },
      { id: 'sec-gear', label: '査定減額を防ぐ必須保護グッズ（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: '全体平均の換金率',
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
    renderGlossaryBox(),
    renderFeaturedCardGallery(
      '1. 高換金率カードギャラリー（拡大画像＆最安チェック）',
      bestLiq,
      affiliateConfig,
      'sec-gallery',
    ),
    renderCalloutBox('スプレッド分析のポイント', commentary.analystInsight, 'insight'),
    renderSectionHeading(
      '2. 売値と買値のギャップが小さい高換金率銘柄 TOP6',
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
    renderSectionHeading('3. 値差が広い要注意銘柄（ギャップ拡大中）', '購入直後の売却だと手取りが大きく下がりやすいリスト'),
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
      '4. 高額銘柄の売り方別・実質手取り比較',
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
    renderSectionHeading('5. 売却チャネル別の特徴整理（PR）', '手間・減額の納得感・まとめ売り適性で比較'),
    renderResponsiveTable(
      [
        { label: '買取チャネル' },
        { label: '向いているケース' },
        { label: '強み・特徴' },
      ],
      guideRows,
    ),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 手間なく高値で売りたい方へ！おすすめトレカ宅配買取（PR）',
      'sec-buyback',
    ),
    renderCalloutBox('売る前の注意点', commentary.riskNote, 'warn'),
    renderLinksSection('6. 対象カードの画像付き最安リンク', bestLiq.slice(0, 4), affiliateConfig),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderCrossCheckLinksBox('7. 買取表・フリマ相場 横断比較リンク', crossLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'spread-exit',
    asOfDateJst,
    dedupeKey: `spread-exit:${asOfDateJst}`,
    title: `【売値と買値ギャップ分析】ポケカ平均換金率${summary.avgLiquidationRatioPct.toFixed(1)}%・目減りしにくい銘柄と手取り比較`,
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
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const eurJpyRate = resolveEurJpyRate();
  const limitless = getLimitlessSnapshot();
  const feeds = getFeedsSnapshot();
  const tcgdex = getTcgdexSnapshot();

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
      ? `国内ポケカ記事でいま一番話題のキーワードは「${rssTrends[0].label}」（直近${rssTrends[0].mentionCount}回登場）`
      : '国内RSS見出しの注目テーマを自動集計',
    '大会採用率・在庫の少なさ・海外相場との価格差・話題性の4点から見やすく整理',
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
      { id: 'sec-gallery', label: '注目シグナル点灯カード（拡大画像）' },
      { id: 'sec-watchlist', label: '注目銘柄ウォッチリスト TOP8' },
      { id: 'sec-rss', label: '国内ポケカメディア トレンド集計' },
      { id: 'sec-shops', label: '対象カードのショップ在庫チェック' },
      { id: 'sec-gear', label: '注目カードの傷・反り防止グッズ（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderGlossaryBox(),
    renderFeaturedCardGallery(
      '1. 注目シグナル上位カード（拡大画像）',
      watchlist.map((c) => c.profile),
      affiliateConfig,
      'sec-gallery',
    ),
    renderCalloutBox('注目シグナルの読み解き方', commentary.analystInsight, 'insight'),
    renderSectionHeading(
      '2. 4重定量シグナル 注目銘柄ウォッチリスト TOP8',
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
      '3. 国内メディアRSS 直近トレンド集計',
      'ポケカ飯・ポケカブック等の公式RSS見出しから頻出テーマを抽出',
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
    renderSectionHeading('4. 最新パック別シークレット枠比率（希少性指標）', '通常収録以外の高レア枠が多いパックほど1点狙いの希少性が高まりやすい傾向'),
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
    renderCalloutBox('留意点・下落シナリオ', commentary.riskNote, 'warn'),
    renderLinksSection(
      '5. 注目銘柄の在庫・最安チェックリンク',
      watchlist.slice(0, 4).map((c) => c.profile),
      affiliateConfig,
      'sec-shops',
    ),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 注目カードが高値のうちに整理したい方へ（宅配買取比較 PR）',
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderCrossCheckLinksBox('6. 相場・環境裏取りリンク集', crossLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'catalyst-watchlist',
    asOfDateJst,
    dedupeKey: `catalyst-watchlist:${asOfDateJst}`,
    title: `【注目カード予兆】需給タイト・大会シェア・海外価格差の4重シグナルTOP${watchlist.length} (${asOfDateJst})`,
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
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();
  const analytics = buildDeckCostAnalytics(decks, logicalCards, physicalCards);

  const cheapest = [...analytics].sort((a, b) => a.minPlayableCost - b.minPlayableCost)[0];
  const topMeta = analytics[0];

  // Extract major bottleneck cards used in top meta decks to showcase large card images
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
    '予算を圧迫しやすい主要パーツカードの拡大画像＆ショップ最安リンク・必須スリーブ情報も掲載',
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
      { id: 'sec-deck-cards', label: 'デッキ主要採用パーツ（拡大画像＆最安）' },
      { id: 'sec-deck-chart', label: '環境デッキ60枚 予算比較グラフ＆一覧表' },
      { id: 'sec-deck-gear', label: '大会・普段使いの必須サプライ3選（PR）' },
      { id: 'sec-buyback', label: '余剰カードを売ってデッキ資金にする方法（PR）' },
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
    renderGlossaryBox(),
    ...(deckKeyCardProfiles.length > 0
      ? [
          renderFeaturedCardGallery(
            '1. 環境デッキの要・高額パーツカード（拡大画像）',
            deckKeyCardProfiles,
            affiliateConfig,
            'sec-deck-cards',
            'デッキ費用を左右する汎用エース・メインアタッカーの最新ショップ最安値',
          ),
        ]
      : []),
    renderCalloutBox('競技コストと資産価値の分離視点', commentary.analystInsight, 'insight'),
    renderSectionHeading(
      '2. 環境上位デッキ 通常版 vs フルレート 構築費用比較',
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
    renderCalloutBox('構築投資の注意点', commentary.riskNote, 'warn'),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'deck'),
      'deck',
      'sec-deck-gear',
    ),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 使わないカードを整理して新デッキの予算に（宅配買取 PR）',
      'sec-buyback',
    ),
    renderCrossCheckLinksBox(
      '3. 大会入賞レシピ・環境Tier 横断参照リンク',
      deckLinks,
      'ポケカ飯・ポケカブック・カードラッシュメディア・DMMマイカ・ポケカ入賞デッキ(12万件超)・ハシム(3万件超)・Limitless等で最新レシピを確認',
    ),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'deck-cost-analysis',
    asOfDateJst,
    dedupeKey: `deck-cost-analysis:${asOfDateJst}`,
    title: `【デッキ構築予算比較】環境最強${analytics.length}デッキの最新作成費用｜主要パーツ画像＆最安ガイド`,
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
  const tcgdex = getTcgdexSnapshot();
  const globalInfo = attachGlobalMarketMetrics([target], tcgdex, eurJpyRate)[0];

  const rarityLabel = RARITY_LABELS[target.physicalCard.rarity] ?? target.physicalCard.rarity;
  const driverLabel = PRICE_DRIVER_LABELS[target.physicalCard.priceDriver].label;

  // Peer cards sharing the same price driver (excluding target)
  const peerProfiles = profiles
    .filter(
      (p) =>
        p.physicalCard.id !== target.physicalCard.id &&
        p.physicalCard.priceDriver === target.physicalCard.priceDriver,
    )
    .slice(0, 4);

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
      `実売Ask ${formatYen(target.askPrice)} / 買取Bid ${formatYen(target.bidPrice)} で換金率 ${target.liquidationRatioPct !== null ? `${target.liquidationRatioPct.toFixed(1)}%` : '計測中'}`,
      `需要要因は「${driverLabel}」、30日ボラティリティは ${target.volatility30dPct.toFixed(1)}%`,
    ],
    riskFactors: [
      `レギュレーション区分: ${target.regulationRisk}。再録や大会環境の推移によってスプレッドが拡大する可能性があります。`,
      `フリマ最良手取り(${formatYen(target.payout.bestFleaPlatform.netPayout)})と店舗買取(${formatYen(target.bidPrice)})の差額は ${formatYen(Math.abs(target.payout.differenceVsBuyback))} です。`,
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const historyRows: TableCell[][] = target.physicalCard.priceHistory30d.map((pt) => [
    { text: pt.date },
    { text: formatYen(pt.shopMin), align: 'right' },
    { text: formatYen(pt.fleaMedian), align: 'right' },
    { text: formatYen(pt.buybackMax), align: 'right' },
  ]);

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

  const summaryPoints = [
    `ショップ最安 ${formatYen(target.askPrice)} ／ 最高買取 ${formatYen(target.bidPrice)}（換金率 ${target.liquidationRatioPct !== null ? `${target.liquidationRatioPct.toFixed(1)}%` : '計測中'}）`,
    `売る時のベスト出口判定：${target.payout.recommendationType === 'buyback' ? '店舗/宅配買取が合理的' : `${target.payout.bestFleaPlatform.name}出品（想定手取り ${formatYen(target.payout.bestFleaPlatform.netPayout)}）が有利`}`,
    '大型カード画像・30日価格推移・PSA10鑑定倍率・宅配買取比較・状態保護グッズを1ページで総まとめ',
  ];

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: [
      `対象カードデータ種別: ${target.quoteSourceLabel}（${target.physicalCard.marketEvidence?.shopName ?? 'シード試算'}）`,
      ...buildSourceNotes([`欧州Cardmarket換算レート目安: 1EUR=${eurJpyRate}円`]),
    ],
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents([
      { id: 'sec-hero', label: `${target.logicalCard.name} 大型ビジュアル＆価格まとめ` },
      { id: 'sec-history', label: '30日間の価格推移（売値・フリマ・買取）' },
      { id: 'sec-payout', label: 'フリマ vs 買取 実質手取りシミュレーション' },
      { id: 'sec-buyback', label: 'おすすめ宅配買取・必須保護グッズ（PR）' },
      { id: 'sec-peers', label: 'あわせて比較したい同系銘柄' },
    ]),
    `<div id="sec-hero"></div>`,
    renderHeroCardShowcase(target, affiliateConfig),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: `ショップ最安 Ask (${target.quoteSourceLabel})`,
        value: formatYen(target.askPrice),
        subtext: `在庫目安: ${target.stockCount}点 (${target.liquidityTier})`,
        accentColor: '#0f172a',
      },
      {
        label: 'フリマ中央 / 最高買取',
        value: `${formatYen(target.midPrice)} / ${formatYen(target.bidPrice)}`,
        subtext: `30日騰落: ${formatPct(target.change30dPct)}`,
        accentColor: '#2563eb',
      },
      {
        label: '実質換金率 / 値差率',
        value:
          target.liquidationRatioPct !== null
            ? `${target.liquidationRatioPct.toFixed(1)}% / ${target.bidAskSpreadPct?.toFixed(1)}%`
            : '計測中',
        subtext: `値差額: ${formatYen(target.bidAskSpreadYen)}`,
        accentColor: '#059669',
      },
      {
        label: '変動幅 / 最大下落(30日)',
        value: `${target.volatility30dPct.toFixed(1)}% / ${target.maxDrawdown30dPct.toFixed(1)}%`,
        subtext: `安定スコア: ${target.riskAdjustedScore.toFixed(2)}`,
        accentColor: '#d97706',
      },
    ]),
    renderGlossaryBox(),
    renderCalloutBox(
      `値動きの特徴：${driverLabel} × ${target.regulationRisk}`,
      `${target.physicalCard.priceDriverNote} ${commentary.analystInsight}`,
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
    renderSectionHeading(
      '1. 30日3軸価格推移（売値 / フリマ / 買取）',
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
          renderSectionHeading('2. 鑑定グレード別プレミアム比較', '素体(未鑑定)を1.00倍とした場合の倍率（参考試算含む）'),
          renderHorizontalBarChart('鑑定グレード別 相場水準比較', gradingBars),
        ]
      : []),
    renderSectionHeading(
      '3. 売り方別・実質手取りシミュレーション',
      `想定売価 ${formatYen(target.payout.salePrice)} vs 最高買取 ${formatYen(target.bidPrice)}`,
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
    renderSectionHeading('4. 競技需要（採用環境デッキ）とリスク', `合算メタシェア: ${target.totalDeckAdoptionSharePct.toFixed(1)}% / レギュ区分: ${target.regulationRisk}`),
    adoptingDeckHtml,
    renderCalloutBox('リスク評価・留意点', commentary.riskNote, 'warn'),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      `💰 ${target.logicalCard.name}を売るなら比較必須！宅配買取チャネル（PR）`,
      'sec-buyback',
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
    ),
    ...(peerProfiles.length > 0
      ? [
          renderFeaturedCardGallery(
            '5. あわせて比較したい同系注目カード',
            peerProfiles,
            affiliateConfig,
            'sec-peers',
          ),
        ]
      : []),
    renderLinksSection('6. 市場確認・ショップリンク', [target], affiliateConfig),
    renderCrossCheckLinksBox('7. 国内・海外11サイト 相場裏取りリンク', crossLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'card-valuation',
    asOfDateJst,
    dedupeKey: `card-valuation:${target.physicalCard.id}:${asOfDateJst}`,
    title: `【銘柄分析】${target.logicalCard.name}（${target.physicalCard.setCode} ${rarityLabel}）の換金率${target.liquidationRatioPct !== null ? `${target.liquidationRatioPct.toFixed(1)}%` : ''}・鑑定倍率・売り方比較`,
    categoryName: ARTICLE_CATEGORY_MAP['card-valuation'],
    keywords: [
      'ポケモンカード',
      target.logicalCard.name,
      target.physicalCard.setCode,
      '換金率',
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
      : [...relatedProfiles, ...summary.topMomentum.slice(0, 4)];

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
    '現行市場で比較対象となる関連カードの実測画像・最新相場・保管グッズもあわせて掲載',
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
      { id: 'sec-related', label: '現行市場の関連注目カード（拡大画像）' },
      { id: 'sec-gear', label: '長期保管に欠かせない保護グッズ＆買取比較（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderGlossaryBox(),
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
    renderFeaturedCardGallery(
      '3. 現行市場で比較したい関連カード（拡大画像）',
      galleryProfiles,
      affiliateConfig,
      'sec-related',
    ),
    ...(relatedProfiles.length > 0
      ? [renderLinksSection('4. 関連銘柄の詳細ショップリンク', relatedProfiles, affiliateConfig)]
      : []),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 コレクション整理・売却時の宅配買取比較（PR）',
    ),
    renderCrossCheckLinksBox('5. 長期チャート・海外相場 横断リンク（ポケカチャート / PriceCharting 等）', crossLinks),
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
      ? `鑑定で最も価格が跳ねやすい筆頭は「${topItem.profile.logicalCard.name}」（素体比 ${topItem.bestGrade.multipleVsRaw.toFixed(2)}倍）`
      : 'PSA10・ARS10+の未鑑定比プレミアム倍率をランキング',
    '鑑定手数料（PSA約5,500円・ARS約4,500円）を差し引いた後の理論価格差まで可視化',
    '鑑定提出前の傷防止・PSA/ARSケース用のUVカット保護グッズや買取比較も紹介',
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
      { id: 'sec-gallery', label: '鑑定人気が高い注目カード（拡大画像）' },
      { id: 'sec-chart', label: 'PSA10 / ARS10+ 鑑定倍率ランキング' },
      { id: 'sec-table', label: 'グレード別相場＆理論差額一覧' },
      { id: 'sec-gear', label: '鑑定ケース保護グッズ＆買取比較（PR）' },
    ]),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderGlossaryBox(),
    renderFeaturedCardGallery(
      '1. 鑑定人気が高い注目カード（拡大画像）',
      topList.map((x) => x.profile),
      affiliateConfig,
      'sec-gallery',
    ),
    renderCalloutBox('鑑定プレミアムの構造分析', commentary.analystInsight, 'insight'),
    renderSectionHeading(
      '2. 最高鑑定プレミアム倍率ランキング',
      '未鑑定(素体)に対する PSA10 / ARS10+ 評価倍率',
      'sec-chart',
    ),
    renderHorizontalBarChart('未鑑定比 鑑定プレミアム倍率（倍）', barItems),
    renderSectionHeading(
      '3. 鑑定グレード別スプレッド＆理論差額（参考試算）',
      '鑑定手数料目安控除後の価格差（10点取得前提の理論値）',
      'sec-table',
    ),
    renderResponsiveTable(
      [
        { label: 'カード名 / 型番' },
        { label: '未鑑定 中央値', align: 'right' },
        { label: 'PSA10 (倍率)', align: 'right' },
        { label: 'ARS10+ (倍率)', align: 'right' },
        { label: '理論純差額(参考)', align: 'right' },
      ],
      rows,
    ),
    renderCalloutBox('鑑定投資の留意事項', commentary.riskNote, 'warn'),
    renderLinksSection(
      '4. 対象銘柄の最新在庫・最安リンク',
      topList.slice(0, 4).map((x) => x.profile),
      affiliateConfig,
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
      'sec-gear',
    ),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 鑑定品・美品カードの宅配買取比較（PR）',
    ),
    renderCrossCheckLinksBox('5. 鑑定品・海外相場 横断確認リンク', crossLinks),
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
  summary: MarketIndexSummary,
  options: GenerateBlogArticleOptions,
  affiliateConfig: AffiliateConfig,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const leadTop = summary.topMomentum[0];
  const topLiq = summary.topLiquidation[0];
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
      topLiq && topLiq.liquidationRatioPct !== null
        ? `換金率首位は${topLiq.logicalCard.name}の${topLiq.liquidationRatioPct}%`
        : '換金率・スプレッドを集計',
    ],
    riskFactors: [
      '在庫数が3点以下の薄商い枠は1件の成約で表示最安値が大きく跳ねやすいため、MidとBidの乖離確認が不可欠です。',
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
    { text: formatYen(p.bidPrice), align: 'right' },
    { html: renderLiquidationBadge(p.liquidationRatioPct), align: 'center' },
    { html: renderChangeBadge(p.change30dPct), align: 'center' },
    { text: p.quoteSourceLabel, align: 'center' },
  ]);

  const summaryPoints = [
    `全${summary.trackedAssetCount}銘柄の30日平均値動きは ${formatPct(summary.avgChange30dPct)} ／ 平均換金率は ${summary.avgLiquidationRatioPct.toFixed(1)}%`,
    leadTop
      ? `直近30日の上昇トップは「${leadTop.logicalCard.name}」（${formatPct(leadTop.change30dPct)}）`
      : '主要セクター別の騰落率と換金効率を集計',
    '注目カードの拡大画像と、最安ショップ・宅配買取・保管サプライへの導線を掲載',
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
      { id: 'sec-gallery', label: '本日の注目モメンタムカード（拡大画像）' },
      { id: 'sec-sectors', label: 'タイプ別パフォーマンス比較' },
      { id: 'sec-momentum', label: '直近30日 値動き上位ランキング' },
      { id: 'sec-buyback', label: '宅配買取＆必須保護グッズ（PR）' },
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
        label: '平均換金率 (戻ってくる割合)',
        value: `${summary.avgLiquidationRatioPct.toFixed(1)}%`,
        subtext: '店頭買値に対する最高買取の比率',
        accentColor: '#2563eb',
      },
      {
        label: '平均売値/買値の値差',
        value: `${summary.avgBidAskSpreadPct.toFixed(1)}%`,
        subtext: '売買摩擦コストの全体目安',
        accentColor: '#d97706',
      },
    ]),
    renderGlossaryBox(),
    renderFeaturedCardGallery(
      '1. 本日の値動き注目カード（拡大画像）',
      [...summary.topMomentum, ...summary.topLiquidation],
      affiliateConfig,
      'sec-gallery',
    ),
    renderCalloutBox('アナリスト所見（市況構造）', commentary.analystInsight, 'insight'),
    renderSectionHeading(
      '2. 需要タイプ別パフォーマンス',
      'コレクター枠・対戦パーツ・希少枠の30日比較',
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
    renderSectionHeading(
      '3. 30日値動き上位銘柄（モメンタムTOP）',
      '売値（ショップ最安）× 買値（最高買取）× 換金しやすさ',
      'sec-momentum',
    ),
    renderResponsiveTable(
      [
        { label: '順位', align: 'center' },
        { label: 'カード名 / 型番' },
        { label: 'ショップ最安', align: 'right' },
        { label: '最高買取', align: 'right' },
        { label: '換金判定', align: 'center' },
        { label: '30日値動き', align: 'center' },
        { label: '出典', align: 'center' },
      ],
      momentumRows,
    ),
    renderCalloutBox('リスク管理メモ', commentary.riskNote, 'warn'),
    renderLinksSection('4. 注目銘柄の市場確認リンク', summary.topMomentum.slice(0, 4), affiliateConfig),
    renderBuybackAffiliateBox(
      getBuybackAffiliateOffers(affiliateConfig),
      '💰 相場上昇時の利益確定に！おすすめ宅配買取比較（PR）',
      'sec-buyback',
    ),
    renderProtectionGearAffiliateBox(
      getProtectionGearOffers(affiliateConfig, 'collectible'),
      'collectible',
    ),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'daily-market',
    asOfDateJst,
    dedupeKey: `daily-market:${asOfDateJst}`,
    title: `【${asOfDateJst} ポケカ資産市況】平均換金率${summary.avgLiquidationRatioPct.toFixed(1)}%・高騰＆低スプレッド銘柄分析`,
    categoryName: ARTICLE_CATEGORY_MAP['daily-market'],
    keywords: ['ポケモンカード', 'ポケカ相場', 'ポケカ資産', '買取比較', '市況レポート'],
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
  const profiles = buildAllFinancialProfiles(logicalCards, physicalCards, decks);
  const summary = buildMarketIndexSummary(
    profiles,
    getLimitlessSnapshot(),
    getFeedsSnapshot(),
    getTcgdexSnapshot(),
    asOfDateJst,
  );

  let draftArticle: Omit<GeneratedArticle, 'compliance'>;
  switch (resolvedType) {
    case 'high-value-ranking':
      draftArticle = await generateHighValueRankingArticle(
        asOfDateJst,
        profiles,
        summary,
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
        options,
        affiliateConfig,
      );
      break;
    case 'catalyst-watchlist':
      draftArticle = await generateCatalystWatchlistArticle(
        asOfDateJst,
        profiles,
        summary,
        options,
        affiliateConfig,
      );
      break;
    case 'deck-cost-analysis':
      draftArticle = await generateDeckCostAnalysisArticle(
        asOfDateJst,
        profiles,
        summary,
        options,
        affiliateConfig,
      );
      break;
    case 'card-valuation':
      draftArticle = await generateCardValuationArticle(
        asOfDateJst,
        profiles,
        summary,
        options,
        affiliateConfig,
      );
      break;
    case 'asset-history':
      draftArticle = await generateAssetHistoryArticle(
        asOfDateJst,
        profiles,
        summary,
        options,
        affiliateConfig,
      );
      break;
    case 'daily-market':
      draftArticle = await generateDailyMarketArticle(
        asOfDateJst,
        summary,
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
