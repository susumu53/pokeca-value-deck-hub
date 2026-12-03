import {
  ACTIVE_STANDARD_MARKS,
  DeckArchetype,
  GradeType,
  LiveFeedsSnapshot,
  LiveLimitlessSnapshot,
  LiveTcgdexSnapshot,
  LogicalCard,
  MarketSourceType,
  PhysicalCard,
  PriceDriver,
  RegulationMark,
} from '@/types/domain';
import { PayoutSimulationResult, simulatePayouts } from '@/lib/payoutSimulator';
import { PRICE_DRIVER_LABELS } from '@/lib/format';

export type LiquidityTier = '高流動' | '中流動' | '薄商い';

export type RegulationRiskLevel =
  | 'H落ち警戒（高）'
  | '中期安定（中）'
  | '長期現行（低）'
  | 'レギュ外/基本エネ';

export interface GradingPremiumMetric {
  grade: GradeType;
  shopMinPrice: number | null;
  midPrice: number | null;
  buybackMaxPrice: number | null;
  multipleVsRaw: number | null;
  change30dPct: number;
  estimatedGradingFeeYen: number;
  estimatedNetArbitrageYen: number | null;
}

export interface AdoptingDeckRef {
  slug: string;
  name: string;
  tier: DeckArchetype['tier'];
  sharePct: number;
  count: number;
}

export interface CardFinancialProfile {
  physicalCard: PhysicalCard;
  logicalCard: LogicalCard;
  isLiveQuote: boolean;
  quoteSourceLabel: string;
  askPrice: number | null;
  midPrice: number | null;
  bidPrice: number | null;
  bidAskSpreadYen: number | null;
  bidAskSpreadPct: number | null;
  liquidationRatioPct: number | null;
  stockCount: number;
  liquidityTier: LiquidityTier;
  change7dPct: number;
  change30dPct: number;
  volatility30dPct: number;
  maxDrawdown30dPct: number;
  riskAdjustedScore: number;
  gradingPremiums: GradingPremiumMetric[];
  adoptingDecks: AdoptingDeckRef[];
  totalDeckAdoptionSharePct: number;
  regulationRisk: RegulationRiskLevel;
  payout: PayoutSimulationResult;
}

export interface SectorPerformanceSummary {
  driver: PriceDriver;
  label: string;
  count: number;
  avgChange30dPct: number;
  avgLiquidationRatioPct: number;
}

export interface MarketIndexSummary {
  asOfDateJst: string;
  trackedAssetCount: number;
  liveVerifiedCount: number;
  avgChange7dPct: number;
  avgChange30dPct: number;
  avgLiquidationRatioPct: number;
  avgBidAskSpreadPct: number;
  sectorPerformance: SectorPerformanceSummary[];
  topMomentum: CardFinancialProfile[];
  topLiquidation: CardFinancialProfile[];
  tightSupply: CardFinancialProfile[];
  topGradingPremium: {
    profile: CardFinancialProfile;
    bestGrade: GradingPremiumMetric;
  }[];
  catalysts: {
    topDecks: {
      deckName: string;
      sharePct: number;
      wins: number;
      top8: number;
      url: string;
    }[];
    recentNews: {
      sourceName: string;
      title: string;
      link: string;
      publishedAt: string;
    }[];
    latestSets: {
      id: string;
      name: string;
      releaseDate: string | null;
    }[];
  };
}

const ESTIMATED_GRADING_FEE_YEN: Record<GradeType, number> = {
  PSA10: 5500,
  ARS10: 4500,
  'ARS10+': 4500,
  BGS10: 7000,
};

const GRADE_ORDER: readonly GradeType[] = ['PSA10', 'ARS10', 'ARS10+', 'BGS10'] as const;

export function getQuoteSourceLabel(sourceType?: MarketSourceType): string {
  switch (sourceType) {
    case 'yahoo_api':
      return 'Yahoo!実測';
    case 'rakuten_api':
      return '楽天実測';
    case 'manual_csv':
      return '手動CSV';
    case 'demo_seed':
    default:
      return '参考試算';
  }
}

export function classifyRegulationRisk(
  mark: RegulationMark,
  isBasicEnergy: boolean,
): RegulationRiskLevel {
  if (isBasicEnergy || !ACTIVE_STANDARD_MARKS.includes(mark)) {
    return 'レギュ外/基本エネ';
  }
  switch (mark) {
    case 'H':
      return 'H落ち警戒（高）';
    case 'I':
      return '中期安定（中）';
    case 'J':
      return '長期現行（低）';
    default:
      return 'レギュ外/基本エネ';
  }
}

export function classifyLiquidityTier(
  stockCount: number,
  liquidationRatioPct: number | null,
  askPrice: number | null,
): LiquidityTier {
  const ratio = liquidationRatioPct ?? 0;
  if (stockCount >= 8 && ratio >= 72) {
    return '高流動';
  }
  if (stockCount >= 3 || (ratio >= 65 && (askPrice ?? 0) > 0)) {
    return '中流動';
  }
  return '薄商い';
}

function computeVolatilityPct(prices: number[]): number {
  if (prices.length < 2) return 0;
  const returns: number[] = [];
  for (let i = 1; i < prices.length; i += 1) {
    const prev = prices[i - 1];
    const curr = prices[i];
    if (prev > 0 && Number.isFinite(curr)) {
      returns.push(((curr - prev) / prev) * 100);
    }
  }
  if (returns.length === 0) return 0;
  const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const variance =
    returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / returns.length;
  return Number(Math.sqrt(variance).toFixed(2));
}

function computeMaxDrawdownPct(prices: number[]): number {
  if (prices.length < 2) return 0;
  let peak = prices[0];
  let maxDrawdown = 0;
  for (const price of prices) {
    if (price > peak) {
      peak = price;
    }
    if (peak > 0) {
      const dd = ((price - peak) / peak) * 100;
      if (dd < maxDrawdown) {
        maxDrawdown = dd;
      }
    }
  }
  return Number(maxDrawdown.toFixed(2));
}

function roundTo1(value: number): number {
  return Number(value.toFixed(1));
}

export function getJstDateString(now: Date = new Date()): string {
  const jstMs = now.getTime() + 9 * 60 * 60 * 1000;
  return new Date(jstMs).toISOString().slice(0, 10);
}

export function buildCardFinancialProfile(
  physicalCard: PhysicalCard,
  logicalCard: LogicalCard,
  decks: DeckArchetype[],
): CardFinancialProfile {
  const askPrice = physicalCard.ungraded.shopMinPrice;
  const midPrice = physicalCard.ungraded.fleaMarketMedian;
  const bidPrice = physicalCard.ungraded.buybackMaxPrice;

  const hasAskAndBid =
    askPrice !== null && askPrice > 0 && bidPrice !== null && bidPrice >= 0;

  const bidAskSpreadYen = hasAskAndBid ? askPrice - bidPrice : null;
  const bidAskSpreadPct = hasAskAndBid
    ? roundTo1(((askPrice - bidPrice) / askPrice) * 100)
    : null;
  const liquidationRatioPct = hasAskAndBid
    ? roundTo1((bidPrice / askPrice) * 100)
    : null;

  const series = physicalCard.priceHistory30d
    .map((pt) => pt.fleaMedian || pt.shopMin)
    .filter((v) => Number.isFinite(v) && v > 0);
  const volatility30dPct = computeVolatilityPct(series);
  const maxDrawdown30dPct = computeMaxDrawdownPct(series);
  const riskAdjustedScore = Number(
    (physicalCard.ungraded.change30dPct / Math.max(volatility30dPct, 2)).toFixed(2),
  );

  const gradingPremiums: GradingPremiumMetric[] = [];
  for (const grade of GRADE_ORDER) {
    const entry = physicalCard.graded[grade];
    if (!entry) continue;
    const gradeMid = entry.fleaMarketMedian ?? entry.shopMinPrice;
    const rawRef = midPrice ?? askPrice;
    const multipleVsRaw =
      gradeMid !== null && rawRef !== null && rawRef > 0
        ? Number((gradeMid / rawRef).toFixed(2))
        : null;
    const fee = ESTIMATED_GRADING_FEE_YEN[grade];
    const estimatedNetArbitrageYen =
      gradeMid !== null && rawRef !== null && rawRef > 0
        ? Math.round(gradeMid - rawRef - fee)
        : null;

    gradingPremiums.push({
      grade,
      shopMinPrice: entry.shopMinPrice,
      midPrice: entry.fleaMarketMedian,
      buybackMaxPrice: entry.buybackMaxPrice,
      multipleVsRaw,
      change30dPct: entry.change30dPct,
      estimatedGradingFeeYen: fee,
      estimatedNetArbitrageYen,
    });
  }

  const adoptingDecks: AdoptingDeckRef[] = decks
    .map((deck) => {
      const match = deck.cards.find((c) => c.logicalCardId === logicalCard.id);
      if (!match) return null;
      return {
        slug: deck.slug,
        name: deck.name,
        tier: deck.tier,
        sharePct: deck.sharePct,
        count: match.count,
      };
    })
    .filter((d): d is AdoptingDeckRef => d !== null);

  const totalDeckAdoptionSharePct = roundTo1(
    adoptingDecks.reduce((sum, d) => sum + d.sharePct, 0),
  );

  const sourceType = physicalCard.marketEvidence?.sourceType ?? 'demo_seed';
  const isLiveQuote = Boolean(physicalCard.marketEvidence?.isLive);

  const payout = simulatePayouts(midPrice ?? askPrice ?? 0, bidPrice ?? 0);

  return {
    physicalCard,
    logicalCard,
    isLiveQuote,
    quoteSourceLabel: getQuoteSourceLabel(sourceType),
    askPrice,
    midPrice,
    bidPrice,
    bidAskSpreadYen,
    bidAskSpreadPct,
    liquidationRatioPct,
    stockCount: physicalCard.ungraded.stockCount,
    liquidityTier: classifyLiquidityTier(
      physicalCard.ungraded.stockCount,
      liquidationRatioPct,
      askPrice,
    ),
    change7dPct: physicalCard.ungraded.change7dPct,
    change30dPct: physicalCard.ungraded.change30dPct,
    volatility30dPct,
    maxDrawdown30dPct,
    riskAdjustedScore,
    gradingPremiums,
    adoptingDecks,
    totalDeckAdoptionSharePct,
    regulationRisk: classifyRegulationRisk(
      logicalCard.regulationMark,
      logicalCard.isBasicEnergy,
    ),
    payout,
  };
}

export function buildAllFinancialProfiles(
  logicalCards: LogicalCard[],
  physicalCards: PhysicalCard[],
  decks: DeckArchetype[],
): CardFinancialProfile[] {
  const logicalMap = new Map(logicalCards.map((c) => [c.id, c]));
  const profiles: CardFinancialProfile[] = [];

  for (const physical of physicalCards) {
    const logical = logicalMap.get(physical.logicalCardId);
    if (!logical) continue;

    const hasAnyPrice =
      (physical.ungraded.shopMinPrice ?? 0) > 0 ||
      (physical.ungraded.fleaMarketMedian ?? 0) > 0 ||
      (physical.ungraded.buybackMaxPrice ?? 0) > 0;
    if (!hasAnyPrice || physical.priceHistory30d.length < 3) {
      continue;
    }

    profiles.push(buildCardFinancialProfile(physical, logical, decks));
  }

  return profiles;
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return roundTo1(nums.reduce((sum, n) => sum + n, 0) / nums.length);
}

export function buildMarketIndexSummary(
  profiles: CardFinancialProfile[],
  limitless: LiveLimitlessSnapshot,
  feeds: LiveFeedsSnapshot,
  tcgdex: LiveTcgdexSnapshot,
  asOfDateJst: string = getJstDateString(),
): MarketIndexSummary {
  const trackedAssetCount = profiles.length;
  const liveVerifiedCount = profiles.filter((p) => p.isLiveQuote).length;

  const avgChange7dPct = avg(profiles.map((p) => p.change7dPct));
  const avgChange30dPct = avg(profiles.map((p) => p.change30dPct));
  const liqRatios = profiles
    .map((p) => p.liquidationRatioPct)
    .filter((v): v is number => v !== null);
  const spreads = profiles
    .map((p) => p.bidAskSpreadPct)
    .filter((v): v is number => v !== null);

  const avgLiquidationRatioPct = avg(liqRatios);
  const avgBidAskSpreadPct = avg(spreads);

  const drivers: PriceDriver[] = ['collector', 'competitive', 'both', 'scarcity'];
  const sectorPerformance: SectorPerformanceSummary[] = drivers.map((driver) => {
    const group = profiles.filter((p) => p.physicalCard.priceDriver === driver);
    const groupLiq = group
      .map((p) => p.liquidationRatioPct)
      .filter((v): v is number => v !== null);
    return {
      driver,
      label: PRICE_DRIVER_LABELS[driver].label,
      count: group.length,
      avgChange30dPct: avg(group.map((p) => p.change30dPct)),
      avgLiquidationRatioPct: avg(groupLiq),
    };
  });

  const topMomentum = [...profiles]
    .sort((a, b) => b.change30dPct - a.change30dPct)
    .slice(0, 7);

  const topLiquidation = [...profiles]
    .filter((p) => (p.midPrice ?? p.askPrice ?? 0) >= 1500 && p.liquidationRatioPct !== null)
    .sort((a, b) => (b.liquidationRatioPct ?? 0) - (a.liquidationRatioPct ?? 0))
    .slice(0, 7);

  const tightSupply = [...profiles]
    .filter((p) => (p.askPrice ?? 0) >= 3000)
    .sort((a, b) => {
      if (a.stockCount !== b.stockCount) return a.stockCount - b.stockCount;
      return (b.askPrice ?? 0) - (a.askPrice ?? 0);
    })
    .slice(0, 6);

  const topGradingPremium = profiles
    .map((profile) => {
      const psa = profile.gradingPremiums.find((g) => g.grade === 'PSA10');
      const arsPlus = profile.gradingPremiums.find((g) => g.grade === 'ARS10+');
      const bestGrade = arsPlus && (arsPlus.multipleVsRaw ?? 0) > (psa?.multipleVsRaw ?? 0)
        ? arsPlus
        : psa ?? profile.gradingPremiums[0];
      return bestGrade && bestGrade.multipleVsRaw !== null
        ? { profile, bestGrade }
        : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => (b.bestGrade.multipleVsRaw ?? 0) - (a.bestGrade.multipleVsRaw ?? 0))
    .slice(0, 7);

  return {
    asOfDateJst,
    trackedAssetCount,
    liveVerifiedCount,
    avgChange7dPct,
    avgChange30dPct,
    avgLiquidationRatioPct,
    avgBidAskSpreadPct,
    sectorPerformance,
    topMomentum,
    topLiquidation,
    tightSupply,
    topGradingPremium,
    catalysts: {
      topDecks: (limitless.topDecks ?? []).slice(0, 5).map((d) => ({
        deckName: d.deckName,
        sharePct: d.sharePct,
        wins: d.wins,
        top8: d.top8,
        url: d.url,
      })),
      recentNews: (feeds.items ?? []).slice(0, 5).map((item) => ({
        sourceName: item.sourceName,
        title: item.title,
        link: item.link,
        publishedAt: item.publishedAt,
      })),
      latestSets: (tcgdex.latestSets ?? []).slice(0, 4).map((s) => ({
        id: s.id,
        name: s.name,
        releaseDate: s.releaseDate,
      })),
    },
  };
}
