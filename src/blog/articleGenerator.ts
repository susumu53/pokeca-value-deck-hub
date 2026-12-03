import {
  buildFinancialDisclaimerHtml,
  buildPrDisclosureHtml,
  escapeHtml,
  validateArticleCompliance,
} from '@/blog/compliance';
import { GeminiEnhanceOptions, generateEditorialCommentary } from '@/blog/geminiEnhancer';
import {
  renderCalloutBox,
  renderCardLinkRow,
  renderCrossCheckLinksBox,
  renderEyecatchBanner,
  renderHorizontalBarChart,
  renderKpiGrid,
  renderResponsiveTable,
  renderSectionHeading,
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

export interface GenerateBlogArticleOptions {
  articleType?: BlogArticleType | 'auto';
  asOfDateJst?: string;
  targetCardId?: string;
  targetHistoryId?: string;
  eyecatchUrl?: string | null;
  history?: PublishHistory;
  amazonTag?: string;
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
  amazonTag?: string,
): string {
  const rows = profiles
    .map((profile, idx) =>
      renderCardLinkRow(profile, {
        amazonTag,
        includeThumbnail: idx < 3,
      }),
    )
    .join('');
  return `${renderSectionHeading(title, '公式カード検索テキストリンク & 各EC在庫・相場確認導線（PR）')}${rows}`;
}

async function generateHighValueRankingArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  options: GenerateBlogArticleOptions,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const eurJpyRate = resolveEurJpyRate();
  const tcgdex = getTcgdexSnapshot();
  const globalMetrics = attachGlobalMarketMetrics(profiles, tcgdex, eurJpyRate);
  const topHighValue = [...globalMetrics]
    .sort((a, b) => (b.profile.midPrice ?? b.profile.askPrice ?? 0) - (a.profile.midPrice ?? a.profile.askPrice ?? 0))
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
      { text: `${idx + 1}`, align: 'center' },
      { text: `${p.logicalCard.name} (${p.physicalCard.setCode} ${p.physicalCard.rarity})` },
      { text: formatYen(p.askPrice), align: 'right' },
      { text: formatYen(p.bidPrice), align: 'right' },
      { text: psa10 ? formatYen(psa10.midPrice) : '-', align: 'right' },
      { text: arsPlus ? formatYen(arsPlus.midPrice) : '-', align: 'right' },
      { text: item.cardmarketTrendJpy ? formatYen(item.cardmarketTrendJpy) : '-', align: 'right' },
      { text: `${p.stockCount}点 (${p.quoteSourceLabel})`, align: 'center' },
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
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: '時価総額トップ銘柄',
        value: leader ? leader.profile.logicalCard.name : '-',
        subtext: leader ? `Ask ${formatYen(leader.profile.askPrice)}` : undefined,
        accentColor: '#0f172a',
      },
      {
        label: '監視銘柄 / 実測連携',
        value: `${summary.trackedAssetCount} / ${summary.liveVerifiedCount}件`,
        subtext: 'API実測と参考試算を区分表示',
        accentColor: '#2563eb',
      },
      {
        label: '全銘柄 30日平均騰落',
        value: formatPct(summary.avgChange30dPct),
        subtext: `7日平均: ${formatPct(summary.avgChange7dPct)}`,
        accentColor: '#059669',
      },
      {
        label: '全体平均換金率',
        value: `${summary.avgLiquidationRatioPct.toFixed(1)}%`,
        subtext: `平均スプレッド: ${summary.avgBidAskSpreadPct.toFixed(1)}%`,
        accentColor: '#d97706',
      },
    ]),
    renderCalloutBox('高額帯のアセット分析視点', commentary.analystInsight, 'insight'),
    renderSectionHeading('1. 高額ポケモンカード資産ランキング TOP10', `未鑑定Ask/Bid × PSA10 / ARS10+ × 欧州Cardmarket換算 (1EUR=${eurJpyRate}円目安)`),
    renderResponsiveTable(
      [
        { label: '#', align: 'center' },
        { label: '銘柄' },
        { label: '最安Ask', align: 'right' },
        { label: '最高買取Bid', align: 'right' },
        { label: 'PSA10(参考)', align: 'right' },
        { label: 'ARS10+(参考)', align: 'right' },
        { label: '欧州相場換算', align: 'right' },
        { label: '在庫/出典', align: 'center' },
      ],
      rankingRows,
    ),
    renderCalloutBox('リスク管理メモ', commentary.riskNote, 'warn'),
    renderLinksSection(
      '2. TOP銘柄のEC実勢リンク',
      topHighValue.slice(0, 4).map((x) => x.profile),
      options.amazonTag,
    ),
    renderCrossCheckLinksBox('3. 主要相場サイト横断リンク（価格裏取り用）', crossCheckLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'high-value-ranking',
    asOfDateJst,
    dedupeKey: `high-value-ranking:${asOfDateJst}`,
    title: `【${asOfDateJst} 高額ポケカランキングTOP10】未鑑定・PSA10・ARS10+と欧州相場を徹底比較`,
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
    { text: `${p.logicalCard.name} (${p.physicalCard.setCode} ${p.physicalCard.rarity})` },
    { text: formatYen(p.askPrice), align: 'right' },
    { text: formatYen(p.bidPrice), align: 'right' },
    { text: formatYen(p.bidAskSpreadYen), align: 'right' },
    { text: p.bidAskSpreadPct !== null ? `${p.bidAskSpreadPct.toFixed(1)}%` : '-', align: 'right' },
    { text: p.liquidationRatioPct !== null ? `${p.liquidationRatioPct.toFixed(1)}%` : '-', align: 'right' },
    { text: p.quoteSourceLabel, align: 'center' },
  ]);

  const wideRows: TableCell[][] = wideSpread.map((p) => [
    { text: `${p.logicalCard.name} (${p.physicalCard.setCode} ${p.physicalCard.rarity})` },
    { text: formatYen(p.askPrice), align: 'right' },
    { text: formatYen(p.bidPrice), align: 'right' },
    { text: p.bidAskSpreadPct !== null ? `${p.bidAskSpreadPct.toFixed(1)}%` : '-', align: 'right' },
    { text: p.liquidationRatioPct !== null ? `${p.liquidationRatioPct.toFixed(1)}%` : '-', align: 'right' },
  ]);

  const payoutRows: TableCell[][] = highValuePayouts.map((p) => {
    const mercari = p.payout.platforms.find((pl) => pl.id === 'mercari');
    const recLabel =
      p.payout.recommendationType === 'buyback' ? '店舗/宅配買取' : p.payout.bestFleaPlatform.name;
    return [
      { text: `${p.logicalCard.name} (${p.physicalCard.rarity})` },
      { text: formatYen(p.payout.salePrice), align: 'right' },
      { text: formatYen(p.payout.bestFleaPlatform.netPayout), align: 'right' },
      { text: formatYen(mercari?.netPayout ?? 0), align: 'right' },
      { text: formatYen(p.bidPrice), align: 'right' },
      { text: recLabel, align: 'center' },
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
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: '全体平均 換金率(Bid/Ask)',
        value: `${summary.avgLiquidationRatioPct.toFixed(1)}%`,
        subtext: '買値に対する買取上限の平均比率',
        accentColor: '#059669',
      },
      {
        label: '全体平均 スプレッド率',
        value: `${summary.avgBidAskSpreadPct.toFixed(1)}%`,
        subtext: '売買摩擦コストの市場平均',
        accentColor: '#d97706',
      },
      {
        label: '高換金率トップ銘柄',
        value: lead ? lead.logicalCard.name : '-',
        subtext: lead?.liquidationRatioPct ? `換金率 ${lead.liquidationRatioPct.toFixed(1)}%` : undefined,
        accentColor: '#2563eb',
      },
    ]),
    renderCalloutBox('スプレッド分析のポイント', commentary.analystInsight, 'insight'),
    renderSectionHeading('1. 売値と買値ギャップが小さい高換金率銘柄 TOP6', '即時キャッシュ化効率の高い銘柄（1,500円以上）'),
    renderResponsiveTable(
      [
        { label: '銘柄' },
        { label: '売値(Ask)', align: 'right' },
        { label: '買値(Bid)', align: 'right' },
        { label: 'ギャップ額', align: 'right' },
        { label: 'スプレッド率', align: 'right' },
        { label: '換金率', align: 'right' },
        { label: '出典', align: 'center' },
      ],
      bestRows,
    ),
    renderSectionHeading('2. スプレッドが広い要注意銘柄（ギャップ拡大中）', '購入直後の換金目減りが大きい銘柄リスト'),
    renderResponsiveTable(
      [
        { label: '銘柄' },
        { label: '売値(Ask)', align: 'right' },
        { label: '買値(Bid)', align: 'right' },
        { label: 'スプレッド率', align: 'right' },
        { label: '換金率', align: 'right' },
      ],
      wideRows,
    ),
    renderSectionHeading('3. 高額銘柄の出口別・実質手取り比較', 'Yahoo!フリマ(5%) vs メルカリ(10%) vs 店舗最高買取(Bid)'),
    renderResponsiveTable(
      [
        { label: '銘柄' },
        { label: '想定売価', align: 'right' },
        { label: '最安フリマ手取', align: 'right' },
        { label: 'メルカリ手取', align: 'right' },
        { label: '店舗最高買取', align: 'right' },
        { label: '合理的出口', align: 'center' },
      ],
      payoutRows,
    ),
    renderSectionHeading('4. 目的別の宅配買取チャネル整理（PR）', '手間・減額透明性・まとめ売り適性による使い分け'),
    renderResponsiveTable(
      [
        { label: '買取チャネル' },
        { label: '向いているケース' },
        { label: '強み・特徴' },
      ],
      guideRows,
    ),
    renderCalloutBox('出口執行時の注意点', commentary.riskNote, 'warn'),
    renderLinksSection('5. 対象銘柄の最新実勢リンク', bestLiq.slice(0, 3), options.amazonTag),
    renderCrossCheckLinksBox('6. 買取表・フリマ相場 横断比較リンク', crossLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'spread-exit',
    asOfDateJst,
    dedupeKey: `spread-exit:${asOfDateJst}`,
    title: `【売値と買値ギャップ分析】ポケカ平均換金率${summary.avgLiquidationRatioPct.toFixed(1)}%・損しにくい銘柄と出口別手取り比較`,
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
    { text: `${idx + 1}`, align: 'center' },
    { text: `${c.profile.logicalCard.name} (${c.profile.physicalCard.setCode} ${c.profile.physicalCard.rarity})` },
    { text: `${c.catalystScore} / 100`, align: 'right' },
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
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderCalloutBox('注目シグナルの読み解き方', commentary.analystInsight, 'insight'),
    renderSectionHeading('1. 4重定量シグナル 注目銘柄ウォッチリスト TOP8', '競技需要 × 在庫逼迫 × 欧州Cardmarket内外価格差 × 国内RSS熱量'),
    renderResponsiveTable(
      [
        { label: '#', align: 'center' },
        { label: '銘柄' },
        { label: '総合スコア', align: 'right' },
        { label: '最安Ask', align: 'right' },
        { label: '在庫', align: 'right' },
        { label: '欧州比', align: 'right' },
        { label: '主な点灯シグナル' },
      ],
      watchlistRows,
    ),
    renderSectionHeading('2. 国内メディアRSS 直近トレンド集計', 'ポケカ飯・ポケカブック等の公式RSS見出しから頻出テーマを抽出'),
    renderResponsiveTable(
      [
        { label: '環境/デッキキーワード' },
        { label: '言及数', align: 'right' },
        { label: '媒体', align: 'center' },
        { label: '代表トピック（元記事リンク）' },
      ],
      rssRows,
    ),
    renderSectionHeading('3. TCGdex API 最新パック別シークレット枠比率', '通常収録以外の高レア枠が多い弾ほど一点狙いの希少性圧力が高い傾向'),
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
      '4. 注目銘柄の在庫・価格チェックリンク',
      watchlist.slice(0, 4).map((c) => c.profile),
      options.amazonTag,
    ),
    renderCrossCheckLinksBox('5. 相場・環境裏取りリンク集', crossLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'catalyst-watchlist',
    asOfDateJst,
    dedupeKey: `catalyst-watchlist:${asOfDateJst}`,
    title: `【注目銘柄スクリーニング】需給タイト・大会シェア・海外価格差の4重シグナルTOP${watchlist.length} (${asOfDateJst})`,
    categoryName: ARTICLE_CATEGORY_MAP['catalyst-watchlist'],
    keywords: ['ポケカ高騰', '注目カード', 'Cardmarket', 'LimitlessTCG', 'ポケカ相場'],
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
  };
}

async function generateDeckCostAnalysisArticle(
  asOfDateJst: string,
  summary: MarketIndexSummary,
  options: GenerateBlogArticleOptions,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();
  const analytics = buildDeckCostAnalytics(decks, logicalCards, physicalCards);

  const cheapest = [...analytics].sort((a, b) => a.minPlayableCost - b.minPlayableCost)[0];
  const topMeta = analytics[0];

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
      { text: `${entry.deck.name} (${entry.deck.tier})` },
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
    renderCalloutBox('競技コストと資産価値の分離視点', commentary.analystInsight, 'insight'),
    renderSectionHeading('1. 環境上位デッキ 通常版 vs フルレート 構築費用比較', '勝率1%あたりのコストと主要高額ボトルネックカード'),
    renderHorizontalBarChart('通常版 最安構築予算比較（円）', barItems),
    renderResponsiveTable(
      [
        { label: 'アーキタイプ' },
        { label: 'シェア/勝率', align: 'right' },
        { label: '最安通常版', align: 'right' },
        { label: '最高レア版', align: 'right' },
        { label: 'レア倍率', align: 'right' },
        { label: '勝率1%単価', align: 'right' },
        { label: '高額ボトルネックTOP2' },
      ],
      deckRows,
    ),
    renderCalloutBox('構築投資の注意点', commentary.riskNote, 'warn'),
    renderCrossCheckLinksBox(
      '2. 大会入賞レシピ・環境Tier 横断参照リンク',
      deckLinks,
      'ポケカ飯・ポケカブック・カードラッシュメディア・DMMマイカ・ポケカ入賞デッキ(12万件超)・ハシム(3万件超)・Limitless等で最新レシピを確認',
    ),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'deck-cost-analysis',
    asOfDateJst,
    dedupeKey: `deck-cost-analysis:${asOfDateJst}`,
    title: `【デッキ構築予算比較】環境最強${analytics.length}デッキの最新作成費用｜最安通常版 vs フルレート倍率`,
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
      label: `未鑑定 (Raw Mid / ${target.quoteSourceLabel})`,
      valueText: `${formatYen(target.midPrice ?? target.askPrice)} (1.00x)`,
      ratioPct: ((target.midPrice ?? target.askPrice ?? 0) / maxGradeMid) * 100,
      colorHex: '#64748b',
    },
    ...target.gradingPremiums.map((g) => ({
      label: `${g.grade} (鑑定品参考)`,
      valueText: `${formatYen(g.midPrice ?? g.shopMinPrice)} (${g.multipleVsRaw ? `${g.multipleVsRaw.toFixed(2)}x` : '-'})`,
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
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid([
      {
        label: `ショップ最安 Ask (${target.quoteSourceLabel})`,
        value: formatYen(target.askPrice),
        subtext: `在庫目安: ${target.stockCount}点 (${target.liquidityTier})`,
        accentColor: '#0f172a',
      },
      {
        label: 'フリマ中央値 Mid / 最高買取 Bid',
        value: `${formatYen(target.midPrice)} / ${formatYen(target.bidPrice)}`,
        subtext: `30日騰落: ${formatPct(target.change30dPct)}`,
        accentColor: '#2563eb',
      },
      {
        label: '実質換金率 / スプレッド',
        value:
          target.liquidationRatioPct !== null
            ? `${target.liquidationRatioPct.toFixed(1)}% / ${target.bidAskSpreadPct?.toFixed(1)}%`
            : '計測中',
        subtext: `値差: ${formatYen(target.bidAskSpreadYen)}`,
        accentColor: '#059669',
      },
      {
        label: 'ボラティリティ / 最大下落(30d)',
        value: `${target.volatility30dPct.toFixed(1)}% / ${target.maxDrawdown30dPct.toFixed(1)}%`,
        subtext: `リスク調整スコア: ${target.riskAdjustedScore.toFixed(2)}`,
        accentColor: '#d97706',
      },
    ]),
    renderCalloutBox(
      `アセット特性：${driverLabel} × ${target.regulationRisk}`,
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
    renderSectionHeading('1. 30日3軸価格推移（Ask / Mid / Bid）', `収録: ${target.physicalCard.setName} (${target.physicalCard.releaseDate}発売)`),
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
          renderSectionHeading('2. 鑑定グレード別プレミアム比較', '未鑑定(Raw)を1.00xとした倍率と評価額（参考試算含む）'),
          renderHorizontalBarChart('鑑定グレード別 相場水準比較', gradingBars),
        ]
      : []),
    renderSectionHeading('3. 出口別・実質手取りシミュレーション', `想定売価 ${formatYen(target.payout.salePrice)} vs 最高買取 ${formatYen(target.bidPrice)}`),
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
    renderLinksSection('5. 市場確認・検索リンク', [target], options.amazonTag),
    renderCrossCheckLinksBox('6. 国内・海外11サイト 相場裏取りリンク', crossLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'card-valuation',
    asOfDateJst,
    dedupeKey: `card-valuation:${target.physicalCard.id}:${asOfDateJst}`,
    title: `【銘柄分析】${target.logicalCard.name}（${target.physicalCard.setCode} ${rarityLabel}）の換金率${target.liquidationRatioPct !== null ? `${target.liquidationRatioPct.toFixed(1)}%` : ''}・鑑定倍率・出口戦略`,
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
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderCalloutBox(
      `歴史的背景サマリー（${targetCase.eraLabel}）`,
      `${targetCase.historicalRangeNote} ${commentary.analystInsight}`,
      'insight',
    ),
    renderSectionHeading('1. 資産価値を支える5大金融ファクター評価', '過去事例における構造的強みの分解（5段階参考スコア）'),
    renderHorizontalBarChart('5大アセット評価ファクター', factorBars),
    renderSectionHeading('2. 価格形成と市場構造のタイムライン', '黎明・流通・成熟の各フェーズで何が起きたか'),
    renderResponsiveTable(
      [
        { label: 'フェーズ' },
        { label: '市場イベント・需給変化' },
        { label: '価格形成の特徴' },
      ],
      timelineRows,
    ),
    renderCalloutBox('金融的教訓（リスク・留意点）', `${targetCase.financialLesson} ${commentary.riskNote}`, 'warn'),
    ...(relatedProfiles.length > 0
      ? [renderLinksSection('3. 現行市場で比較対象となる関連銘柄の実勢', relatedProfiles, options.amazonTag)]
      : []),
    renderCrossCheckLinksBox('4. 長期チャート・海外相場 横断リンク（ポケカチャート / PriceCharting 等）', crossLinks),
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
      { text: `${item.profile.logicalCard.name} (${item.profile.physicalCard.setCode} ${item.profile.physicalCard.rarity})` },
      { text: formatYen(rawMid), align: 'right' },
      {
        text: psa10
          ? `${formatYen(psa10.midPrice)} (${psa10.multipleVsRaw?.toFixed(2) ?? '-'}x)`
          : '-',
        align: 'right',
      },
      {
        text: arsPlus
          ? `${formatYen(arsPlus.midPrice)} (${arsPlus.multipleVsRaw?.toFixed(2) ?? '-'}x)`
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
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderCalloutBox('鑑定プレミアムの構造分析', commentary.analystInsight, 'insight'),
    renderSectionHeading('1. 最高鑑定プレミアム倍率ランキング', '未鑑定(Raw)に対する PSA10 / ARS10+ 評価倍率'),
    renderHorizontalBarChart('未鑑定比 鑑定プレミアム倍率（倍）', barItems),
    renderSectionHeading('2. 鑑定グレード別スプレッド＆理論裁定余地（参考試算）', '鑑定手数料目安控除後の価格差（10点取得前提の理論値）'),
    renderResponsiveTable(
      [
        { label: '銘柄' },
        { label: '未鑑定 Mid', align: 'right' },
        { label: 'PSA10 (倍率)', align: 'right' },
        { label: 'ARS10+ (倍率)', align: 'right' },
        { label: '理論純差額(参考)', align: 'right' },
      ],
      rows,
    ),
    renderCalloutBox('鑑定投資の留意事項', commentary.riskNote, 'warn'),
    renderLinksSection(
      '3. 対象銘柄の最新在庫・相場リンク',
      topList.slice(0, 4).map((x) => x.profile),
      options.amazonTag,
    ),
    renderCrossCheckLinksBox('4. 鑑定品・海外相場 横断確認リンク', crossLinks),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'grading-spread',
    asOfDateJst,
    dedupeKey: `grading-spread:${asOfDateJst}`,
    title: `【鑑定プレミアム分析】PSA10とARS10+の価格倍率TOP${topList.length}＆コスト控除後の実質スプレッド`,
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
    { text: formatPct(sec.avgChange30dPct), align: 'right' },
    { text: `${sec.avgLiquidationRatioPct.toFixed(1)}%`, align: 'right' },
  ]);

  const momentumRows: TableCell[][] = summary.topMomentum.map((p, idx) => [
    { text: `${idx + 1}`, align: 'center' },
    { text: `${p.logicalCard.name} (${p.physicalCard.setCode} ${p.physicalCard.rarity})` },
    { text: formatYen(p.askPrice), align: 'right' },
    { text: formatYen(p.bidPrice), align: 'right' },
    { text: p.liquidationRatioPct !== null ? `${p.liquidationRatioPct.toFixed(1)}%` : '-', align: 'right' },
    { text: formatPct(p.change30dPct), align: 'right' },
    { text: p.quoteSourceLabel, align: 'center' },
  ]);

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: buildSourceNotes(),
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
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
        label: '平均換金率 (Bid/Ask)',
        value: `${summary.avgLiquidationRatioPct.toFixed(1)}%`,
        subtext: '店頭買値に対する最高買取の比率',
        accentColor: '#2563eb',
      },
      {
        label: '平均Bid/Askスプレッド',
        value: `${summary.avgBidAskSpreadPct.toFixed(1)}%`,
        subtext: '売買摩擦コストの全体目安',
        accentColor: '#d97706',
      },
    ]),
    renderCalloutBox('アナリスト所見（市況構造）', commentary.analystInsight, 'insight'),
    renderSectionHeading('1. 需要ドライバー別パフォーマンス', 'コレクター・競技・複合・希少枠の30日比較'),
    renderResponsiveTable(
      [
        { label: 'セクター' },
        { label: '銘柄数', align: 'right' },
        { label: '30日平均騰落', align: 'right' },
        { label: '平均換金率', align: 'right' },
      ],
      sectorRows,
    ),
    renderSectionHeading('2. 30日モメンタム上位銘柄', 'Ask（ショップ最安）× Bid（最高買取）× 換金率'),
    renderResponsiveTable(
      [
        { label: '#', align: 'center' },
        { label: '銘柄' },
        { label: 'ショップ最安', align: 'right' },
        { label: '最高買取', align: 'right' },
        { label: '換金率', align: 'right' },
        { label: '30日騰落', align: 'right' },
        { label: '出典', align: 'center' },
      ],
      momentumRows,
    ),
    renderCalloutBox('リスク管理メモ', commentary.riskNote, 'warn'),
    renderLinksSection('3. 注目銘柄の市場確認リンク', summary.topMomentum.slice(0, 4), options.amazonTag),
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

  const amazonTag =
    (options.amazonTag ?? process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG ?? '').trim() || undefined;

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
      draftArticle = await generateHighValueRankingArticle(asOfDateJst, profiles, summary, {
        ...options,
        amazonTag,
      });
      break;
    case 'spread-exit':
    case 'exit-strategy': {
      const generated = await generateSpreadExitArticle(asOfDateJst, profiles, summary, {
        ...options,
        amazonTag,
      });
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
      draftArticle = await generateGradingSpreadArticle(asOfDateJst, summary, {
        ...options,
        amazonTag,
      });
      break;
    case 'catalyst-watchlist':
      draftArticle = await generateCatalystWatchlistArticle(asOfDateJst, profiles, summary, {
        ...options,
        amazonTag,
      });
      break;
    case 'deck-cost-analysis':
      draftArticle = await generateDeckCostAnalysisArticle(asOfDateJst, summary, {
        ...options,
        amazonTag,
      });
      break;
    case 'card-valuation':
      draftArticle = await generateCardValuationArticle(asOfDateJst, profiles, summary, {
        ...options,
        amazonTag,
      });
      break;
    case 'asset-history':
      draftArticle = await generateAssetHistoryArticle(asOfDateJst, profiles, summary, {
        ...options,
        amazonTag,
      });
      break;
    case 'daily-market':
      draftArticle = await generateDailyMarketArticle(asOfDateJst, summary, {
        ...options,
        amazonTag,
      });
      break;
  }

  const eyecatchUrl =
    options.eyecatchUrl !== undefined
      ? options.eyecatchUrl
      : getThumbnailUrlForArticleType(resolvedType);

  if (eyecatchUrl) {
    const eyecatchHtml = renderEyecatchBanner(
      eyecatchUrl,
      draftArticle.title,
      `RESEARCH REPORT // ${draftArticle.categoryName}`,
    );
    const prHtml = buildPrDisclosureHtml();
    if (draftArticle.htmlBody.startsWith(prHtml)) {
      draftArticle = {
        ...draftArticle,
        htmlBody: `${prHtml}${eyecatchHtml}${draftArticle.htmlBody.slice(prHtml.length)}`,
      };
    } else {
      draftArticle = {
        ...draftArticle,
        htmlBody: `${eyecatchHtml}${draftArticle.htmlBody}`,
      };
    }
  }

  const compliance = validateArticleCompliance(draftArticle);
  return {
    ...draftArticle,
    compliance,
  };
}
