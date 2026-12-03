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
  renderHorizontalBarChart,
  renderKpiGrid,
  renderResponsiveTable,
  renderSectionHeading,
  TableCell,
} from '@/blog/htmlTemplates';
import { PublishHistory, selectNextCardForValuation } from '@/blog/publishHistory';
import { BlogArticleType, EditorialContext, GeneratedArticle } from '@/blog/types';
import {
  buildAllFinancialProfiles,
  buildMarketIndexSummary,
  CardFinancialProfile,
  getJstDateString,
  MarketIndexSummary,
} from '@/lib/financialMetrics';
import { formatPct, formatYen, PRICE_DRIVER_LABELS, RARITY_LABELS } from '@/lib/format';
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
  'daily-market': '市況レポート',
  'card-valuation': '個別銘柄分析',
  'grading-spread': '鑑定・プレミアム分析',
  'exit-strategy': '出口戦略・流動性',
};

export interface GenerateBlogArticleOptions {
  articleType?: BlogArticleType | 'auto';
  asOfDateJst?: string;
  targetCardId?: string;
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
    case 4: // Thu
      return 'daily-market';
    case 3: // Wed
      return 'grading-spread';
    case 6: // Sat
      return 'exit-strategy';
    case 0: // Sun
    case 2: // Tue
    case 5: // Fri
    default:
      return 'card-valuation';
  }
}

function buildSourceNotes(): string[] {
  return [
    '価格ソース: Yahoo!ショッピング商品検索API V3 / 楽天市場API / 手動CSV（未連携枠はMVP参考試算値）',
    '大会メタ・新弾情報: Limitless TCG 公開API / TCGdex API / 国内ポケカメディア公式RSS',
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

async function generateDailyMarketArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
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

  const liquidityRows: TableCell[][] = summary.topLiquidation.map((p) => [
    { text: `${p.logicalCard.name} (${p.physicalCard.rarity})` },
    { text: formatYen(p.askPrice), align: 'right' },
    { text: formatYen(p.bidPrice), align: 'right' },
    { text: p.bidAskSpreadPct !== null ? `${p.bidAskSpreadPct.toFixed(1)}%` : '-', align: 'right' },
    { text: p.liquidationRatioPct !== null ? `${p.liquidationRatioPct.toFixed(1)}%` : '-', align: 'right' },
    { text: p.liquidityTier, align: 'center' },
  ]);

  const catalystItems = [
    ...summary.catalysts.topDecks.slice(0, 3).map(
      (d) =>
        `<li><strong>海外環境メタ:</strong> ${escapeHtml(d.deckName)}（使用率 ${d.sharePct.toFixed(1)}% / 入賞 ${d.top8}件）</li>`,
    ),
    ...summary.catalysts.recentNews.slice(0, 3).map(
      (n) =>
        `<li><strong>${escapeHtml(n.sourceName)}:</strong> <a href="${escapeHtml(n.link)}" target="_blank" rel="nofollow noopener noreferrer">${escapeHtml(n.title)}</a></li>`,
    ),
  ].join('');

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
    renderSectionHeading('1. 需要ドライバー別（セクター）パフォーマンス', 'コレクター需要・競技需要・複合・希少枠の30日比較'),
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
    renderSectionHeading('3. 高換金率・低スプレッド銘柄（1,500円以上）', 'キャッシュ化効率の高い主要アセット'),
    renderResponsiveTable(
      [
        { label: '銘柄' },
        { label: 'Ask(売値)', align: 'right' },
        { label: 'Bid(買取)', align: 'right' },
        { label: 'スプレッド率', align: 'right' },
        { label: '換金率', align: 'right' },
        { label: '流動性', align: 'center' },
      ],
      liquidityRows,
    ),
    renderSectionHeading('4. 環境メタ・直近カタリスト', 'Limitless TCG大会シェア & 国内情報メディア動向'),
    `<ul style="margin:10px 0 18px 0;padding-left:20px;font-size:14px;line-height:1.8;color:#1e293b;">${catalystItems}</ul>`,
    renderCalloutBox('リスク管理メモ', commentary.riskNote, 'warn'),
    renderLinksSection('5. 注目銘柄の市場確認リンク', summary.topMomentum.slice(0, 4), options.amazonTag),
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

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: [
      `対象カードデータ種別: ${target.quoteSourceLabel}（${target.physicalCard.marketEvidence?.shopName ?? 'シード試算'}）`,
      ...buildSourceNotes(),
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
    ratioPct: (((item.bestGrade.multipleVsRaw ?? 1) / maxMult) * 100),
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

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: [
      '鑑定品相場・鑑定コスト目安（PSA 5,500円 / ARS 4,500円 / BGS 7,000円）は理論比較用の参考試算値を含みます。',
      ...buildSourceNotes(),
    ],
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

async function generateExitStrategyArticle(
  asOfDateJst: string,
  profiles: CardFinancialProfile[],
  summary: MarketIndexSummary,
  options: GenerateBlogArticleOptions,
): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const highValueTargets = [...profiles]
    .filter((p) => (p.midPrice ?? p.askPrice ?? 0) >= 5000 && (p.bidPrice ?? 0) > 0)
    .sort((a, b) => (b.midPrice ?? b.askPrice ?? 0) - (a.midPrice ?? a.askPrice ?? 0))
    .slice(0, 7);

  const lead = highValueTargets[0];
  const context: EditorialContext = {
    articleType: 'exit-strategy',
    asOfDateJst,
    headline: `【${asOfDateJst}】高額ポケカの出口戦略＆手取り最大化比較`,
    metricsSummary: {
      targetCount: highValueTargets.length,
      leadCardName: lead ? lead.logicalCard.name : '',
      leadSpreadYen: lead ? lead.payout.spreadBetweenBestAndWorstFlea : 0,
    },
    highlights: [
      lead
        ? `${lead.logicalCard.name}（想定売価 ${formatYen(lead.payout.salePrice)}）ではフリマ選びだけで最大 ${formatYen(lead.payout.spreadBetweenBestAndWorstFlea)} の手取り差が発生`
        : '主要高額カードの売却手取りを横断比較',
    ],
    riskFactors: [
      '個人間フリマは手取りが高い反面、状態基準の認識違いによる返品・キャンセルや配送事故リスクが伴います。',
      '店舗買取・宅配買取は査定減額ルールや買取表の有効期限に注意が必要です。',
    ],
  };

  const commentary = await generateEditorialCommentary(context, options.geminiOptions);

  const rows: TableCell[][] = highValueTargets.map((p) => {
    const mercari = p.payout.platforms.find((pl) => pl.id === 'mercari');
    const recLabel =
      p.payout.recommendationType === 'buyback' ? '店舗/宅配買取' : p.payout.bestFleaPlatform.name;
    return [
      { text: `${p.logicalCard.name} (${p.physicalCard.rarity})` },
      { text: formatYen(p.payout.salePrice), align: 'right' },
      { text: formatYen(p.payout.bestFleaPlatform.netPayout), align: 'right' },
      { text: formatYen(mercari?.netPayout ?? 0), align: 'right' },
      { text: formatYen(p.bidPrice), align: 'right' },
      { text: formatYen(p.payout.spreadBetweenBestAndWorstFlea), align: 'right' },
      { text: recLabel, align: 'center' },
    ];
  });

  const guideRows: TableCell[][] = BUYBACK_GUIDES.map((g) => [
    { text: g.name },
    { text: g.targetUser },
    { text: g.strength },
  ]);

  const disclaimerHtml = buildFinancialDisclaimerHtml({
    asOfDateJst,
    liveVerifiedCount: summary.liveVerifiedCount,
    trackedAssetCount: summary.trackedAssetCount,
    sourceNotes: [
      'フリマ手数料率は2026年10月確認基準（Yahoo!フリマ5%、楽天ラクマ試算6%、magi7%、スニダン試算7.5%、ヤフオク・メルカリ10%）で計算しています。',
      ...buildSourceNotes(),
    ],
    generatedBy: commentary.generatedBy,
  });

  const htmlBody = [
    buildPrDisclosureHtml(),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderCalloutBox('執行コスト（手数料・スプレッド）の視点', commentary.analystInsight, 'insight'),
    renderSectionHeading('1. 高額銘柄の売却出口別・実質手取り比較', 'Yahoo!フリマ(5%) vs メルカリ(10%) vs 店舗最高買取(Bid)'),
    renderResponsiveTable(
      [
        { label: '銘柄' },
        { label: '想定売価', align: 'right' },
        { label: '最安フリマ手取', align: 'right' },
        { label: 'メルカリ手取', align: 'right' },
        { label: '店舗最高買取', align: 'right' },
        { label: 'フリマ間差額', align: 'right' },
        { label: '合理的出口', align: 'center' },
      ],
      rows,
    ),
    renderSectionHeading('2. 目的別の宅配買取チャネル整理（PR）', '手間・減額透明性・まとめ売り適性による使い分け'),
    renderResponsiveTable(
      [
        { label: '買取チャネル' },
        { label: '向いているケース' },
        { label: '強み・特徴' },
      ],
      guideRows,
    ),
    renderCalloutBox('出口執行時の注意点', commentary.riskNote, 'warn'),
    renderLinksSection('3. 対象カードの最新実勢確認リンク', highValueTargets.slice(0, 4), options.amazonTag),
    disclaimerHtml,
  ].join('');

  return {
    articleType: 'exit-strategy',
    asOfDateJst,
    dedupeKey: `exit-strategy:${asOfDateJst}`,
    title: `【出口戦略・流動性】高額ポケカを手取り最大で現金化する方法｜フリマ手数料5%〜10%と買取の分岐点`,
    categoryName: ARTICLE_CATEGORY_MAP['exit-strategy'],
    keywords: ['ポケカ買取', 'メルカリ手数料', 'Yahooフリマ', '出口戦略', 'トレカ手取り'],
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

  const amazonTag = (options.amazonTag ?? process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG ?? '').trim() || undefined;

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
    case 'daily-market':
      draftArticle = await generateDailyMarketArticle(asOfDateJst, profiles, summary, {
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
    case 'grading-spread':
      draftArticle = await generateGradingSpreadArticle(asOfDateJst, summary, {
        ...options,
        amazonTag,
      });
      break;
    case 'exit-strategy':
      draftArticle = await generateExitStrategyArticle(asOfDateJst, profiles, summary, {
        ...options,
        amazonTag,
      });
      break;
  }

  const compliance = validateArticleCompliance(draftArticle);
  return {
    ...draftArticle,
    compliance,
  };
}
