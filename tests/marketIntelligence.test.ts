import { describe, expect, it } from 'vitest';
import {
  analyzeRssTrends,
  attachGlobalMarketMetrics,
  buildCatalystWatchlist,
  buildDeckCostAnalytics,
  computeSetScarcityMetrics,
} from '@/lib/marketIntelligence';
import { appendDailyPriceLog, DailyPriceLog } from '@/lib/dailyPriceLog';
import { buildAllFinancialProfiles } from '@/lib/financialMetrics';
import {
  getDecks,
  getFeedsSnapshot,
  getLimitlessSnapshot,
  getLogicalCards,
  getPhysicalCards,
  getTcgdexSnapshot,
} from '@/lib/repository';

describe('marketIntelligence and dailyPriceLog', () => {
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();
  const tcgdex = getTcgdexSnapshot();
  const limitless = getLimitlessSnapshot();
  const feeds = getFeedsSnapshot();
  const profiles = buildAllFinancialProfiles(logicalCards, physicalCards, decks);

  it('attaches TCGdex Cardmarket JPY equivalents and computes global price gaps', () => {
    const globalList = attachGlobalMarketMetrics(profiles, tcgdex, 165);
    expect(globalList.length).toBe(profiles.length);

    const umbreon = globalList.find((g) => g.profile.physicalCard.id === 'sv8a-217-umbreon-sar');
    expect(umbreon).toBeDefined();
    expect(umbreon?.tcgdex?.hp).toBe(280);
    expect(umbreon?.cardmarketTrendJpy).toBeGreaterThan(10000);
    expect(umbreon?.globalGapPct).not.toBeNull();
  });

  it('computes TCGdex set secret scarcity ratios and RSS trend topics', () => {
    const sets = computeSetScarcityMetrics(tcgdex);
    expect(sets.length).toBeGreaterThan(0);
    for (const s of sets) {
      expect(s.secretCardCount).toBeGreaterThanOrEqual(0);
      expect(s.secretRatioPct).toBeGreaterThanOrEqual(0);
    }

    const trends = analyzeRssTrends(feeds);
    expect(trends.length).toBeGreaterThan(0);
    expect(trends[0].mentionCount).toBeGreaterThanOrEqual(1);
    expect(trends[0].sampleUrl).toMatch(/^https?:\/\//);
  });

  it('builds 4-signal catalyst watchlist and deck cost analytics', () => {
    const watchlist = buildCatalystWatchlist(profiles, limitless, feeds, tcgdex, 165);
    expect(watchlist.length).toBeGreaterThan(0);
    expect(watchlist[0].catalystScore).toBeGreaterThanOrEqual(
      watchlist[watchlist.length - 1].catalystScore,
    );
    expect(watchlist[0].triggeredSignals.length).toBeGreaterThan(0);

    const deckAnalytics = buildDeckCostAnalytics(decks, logicalCards, physicalCards);
    expect(deckAnalytics.length).toBe(decks.length);
    for (const entry of deckAnalytics) {
      expect(entry.minPlayableCost).toBeGreaterThan(0);
      expect(entry.maxRarityCost).toBeGreaterThanOrEqual(entry.minPlayableCost);
      expect(entry.rarityMultiple).toBeGreaterThanOrEqual(1);
      expect(entry.bottleneckCards.length).toBeGreaterThan(0);
    }
  });

  it('appends and deduplicates daily price logs per card and JST date', () => {
    const initial: DailyPriceLog = { updatedAt: null, cards: {} };
    const next1 = appendDailyPriceLog(
      initial,
      {
        updatedAt: '2026-12-03T00:00:00Z',
        cards: {
          'sv8a-217-umbreon-sar': {
            sourceType: 'yahoo_api',
            shopMinPrice: 44000,
            stockCount: 4,
            shopName: 'スリフト',
            evidenceUrl: 'https://example.com',
            thumbnailUrl: null,
            fetchedAt: '2026-12-03T00:00:00Z',
          },
        },
      },
      tcgdex,
      '2026-12-03',
    );

    expect(next1.cards['sv8a-217-umbreon-sar']).toHaveLength(1);
    expect(next1.cards['sv8a-217-umbreon-sar'][0].shopMinPrice).toBe(44000);

    // Same date update overwrites rather than duplicating
    const next2 = appendDailyPriceLog(
      next1,
      {
        updatedAt: '2026-12-03T03:00:00Z',
        cards: {
          'sv8a-217-umbreon-sar': {
            sourceType: 'yahoo_api',
            shopMinPrice: 43500,
            stockCount: 3,
            shopName: 'スリフト',
            evidenceUrl: 'https://example.com',
            thumbnailUrl: null,
            fetchedAt: '2026-12-03T03:00:00Z',
          },
        },
      },
      tcgdex,
      '2026-12-03',
    );

    expect(next2.cards['sv8a-217-umbreon-sar']).toHaveLength(1);
    expect(next2.cards['sv8a-217-umbreon-sar'][0].shopMinPrice).toBe(43500);
  });
});
