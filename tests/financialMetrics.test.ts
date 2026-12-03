import { describe, expect, it } from 'vitest';
import {
  buildAllFinancialProfiles,
  buildCardFinancialProfile,
  buildMarketIndexSummary,
} from '@/lib/financialMetrics';
import { attachGlobalMarketMetrics } from '@/lib/marketIntelligence';
import {
  getDecks,
  getFeedsSnapshot,
  getLimitlessSnapshot,
  getLogicalCards,
  getPhysicalCards,
  getTcgdexSnapshot,
} from '@/lib/repository';
import { LogicalCard, PhysicalCard } from '@/types/domain';

describe('financialMetrics', () => {
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();

  it('computes spread, liquidation ratio, volatility, MDD, and grading premiums accurately', () => {
    const sampleLogical: LogicalCard = {
      id: 'sample-card',
      name: 'テストex',
      category: 'pokemon',
      pokemonType: 'darkness',
      hp: 300,
      regulationMark: 'H',
      isAceSpec: false,
      isBasicEnergy: false,
      roleSummary: 'テスト用カード',
      officialKeyword: 'テストex',
    };

    const samplePhysical: PhysicalCard = {
      id: 'sv-001-sample-sar',
      logicalCardId: 'sample-card',
      setCode: 'SV8a',
      setName: 'テストパック',
      cardNumber: '001/100',
      rarity: 'SAR',
      releaseDate: '2025-01-01',
      updatedAt: '2026-12-03T00:00:00Z',
      priceDriver: 'both',
      priceDriverNote: 'テスト用注記',
      ungraded: {
        shopMinPrice: 40000,
        fleaMarketMedian: 38000,
        buybackMaxPrice: 32000,
        stockCount: 10,
        change7dPct: 5.0,
        change30dPct: 12.0,
      },
      graded: {
        PSA10: {
          shopMinPrice: 80000,
          fleaMarketMedian: 76000,
          buybackMaxPrice: 64000,
          change30dPct: 15.0,
        },
        'ARS10+': {
          shopMinPrice: 120000,
          fleaMarketMedian: 114000,
          buybackMaxPrice: 95000,
          change30dPct: 20.0,
        },
      },
      priceHistory30d: [
        { date: '2026-11-04', shopMin: 35000, fleaMedian: 34000, buybackMax: 28000 },
        { date: '2026-11-10', shopMin: 42000, fleaMedian: 40000, buybackMax: 33000 },
        { date: '2026-11-20', shopMin: 37000, fleaMedian: 36000, buybackMax: 30000 },
        { date: '2026-12-03', shopMin: 40000, fleaMedian: 38000, buybackMax: 32000 },
      ],
      marketEvidence: {
        isLive: true,
        sourceType: 'yahoo_api',
        shopName: 'テストショップ',
        evidenceUrl: 'https://example.com/item',
        thumbnailUrl: null,
        fetchedAt: '2026-12-03T00:00:00Z',
      },
    };

    const profile = buildCardFinancialProfile(samplePhysical, sampleLogical, []);

    expect(profile.isLiveQuote).toBe(true);
    expect(profile.quoteSourceLabel).toBe('Yahoo!実測');
    expect(profile.askPrice).toBe(40000);
    expect(profile.midPrice).toBe(38000);
    expect(profile.bidPrice).toBe(32000);
    expect(profile.bidAskSpreadYen).toBe(8000);
    expect(profile.bidAskSpreadPct).toBeCloseTo(20.0, 1);
    expect(profile.liquidationRatioPct).toBeCloseTo(80.0, 1);
    expect(profile.liquidityTier).toBe('高流動');
    expect(profile.regulationRisk).toBe('H落ち警戒（高）');

    // MDD from peak 40000 -> trough 36000 = -10.0%
    expect(profile.maxDrawdown30dPct).toBeCloseTo(-10.0, 1);
    expect(profile.volatility30dPct).toBeGreaterThan(0);

    const psa10 = profile.gradingPremiums.find((g) => g.grade === 'PSA10');
    expect(psa10).toBeDefined();
    expect(psa10?.multipleVsRaw).toBeCloseTo(2.0, 2);
    // 76000 - 38000 - 5500 = 32500
    expect(psa10?.estimatedNetArbitrageYen).toBe(32500);
  });

  it('builds profiles for repository catalog and computes market index summary', () => {
    const profiles = buildAllFinancialProfiles(logicalCards, physicalCards, decks);
    expect(profiles.length).toBeGreaterThan(20);

    const summary = buildMarketIndexSummary(
      profiles,
      getLimitlessSnapshot(),
      getFeedsSnapshot(),
      getTcgdexSnapshot(),
      '2026-12-03',
    );

    expect(summary.asOfDateJst).toBe('2026-12-03');
    expect(summary.trackedAssetCount).toBe(profiles.length);
    expect(summary.liveVerifiedCount).toBeGreaterThan(0);
    expect(summary.sectorPerformance.length).toBe(4);
    expect(summary.topMomentum.length).toBeGreaterThan(0);
    expect(summary.topLiquidation.length).toBeGreaterThan(0);
    expect(summary.topGradingPremium.length).toBeGreaterThan(0);
    expect(summary.catalysts.topDecks.length).toBeGreaterThan(0);

    const globalMetrics = attachGlobalMarketMetrics(profiles, getTcgdexSnapshot(), 165);
    const masterBallGengar = globalMetrics.find(
      (g) => g.profile.physicalCard.id === 'sv2a-094-gengar-masterball',
    );
    expect(masterBallGengar).toBeDefined();
    expect(masterBallGengar?.cardmarketTrendJpy).toBeNull();
    expect(masterBallGengar?.globalGapPct).toBeNull();
  });
});
