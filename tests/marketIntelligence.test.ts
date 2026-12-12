import { describe, expect, it } from 'vitest';
import {
  analyzeRssTrends,
  attachGlobalMarketMetrics,
  buildCatalystWatchlist,
  buildDeckCostAnalytics,
  computeSetScarcityMetrics,
  selectBalancedFeedItems,
  summarizeFeedIntelligence,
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
    expect(trends[0].sourceCount).toBeGreaterThanOrEqual(1);
    expect(['meta', 'release', 'market', 'card']).toContain(trends[0].topicCategory);
    expect(trends[0].sampleUrl).toMatch(/^https?:\/\//);
  });

  it('balances multi-category feed items and summarizes feed intelligence', () => {
    const sampleFeeds = {
      updatedAt: '2026-12-06T10:00:00.000Z',
      items: [
        {
          sourceId: 'pokekameshi',
          sourceName: 'ポケカ飯',
          sourceCategory: 'deck' as const,
          title: 'シティリーグ優勝デッキ1',
          link: 'https://pokekameshi.com/1',
          publishedAt: '2026-12-06T09:00:00.000Z',
        },
        {
          sourceId: 'pokekameshi',
          sourceName: 'ポケカ飯',
          sourceCategory: 'deck' as const,
          title: 'シティリーグ優勝デッキ2',
          link: 'https://pokekameshi.com/2',
          publishedAt: '2026-12-06T08:00:00.000Z',
        },
        {
          sourceId: 'official-gnews',
          sourceName: 'ポケカ公式',
          sourceCategory: 'official' as const,
          title: '新弾拡張パック発売・抽選販売のお知らせ',
          link: 'https://www.pokemon-card.com/info/1',
          publishedAt: '2026-12-06T07:00:00.000Z',
        },
        {
          sourceId: 'hareruya2',
          sourceName: '晴れる屋2',
          sourceCategory: 'shop' as const,
          title: 'カミツオロチexデッキ解説',
          link: 'https://www.hareruya2.com/blogs/news/1',
          publishedAt: '2026-12-06T06:00:00.000Z',
        },
        {
          sourceId: 'pokebeach',
          sourceName: 'PokéBeach (海外)',
          sourceCategory: 'global' as const,
          title: '30th Celebration Set Guide and Promo Details',
          link: 'https://www.pokebeach.com/1',
          publishedAt: '2026-12-06T05:00:00.000Z',
        },
      ],
    };

    const balanced = selectBalancedFeedItems(sampleFeeds, 4);
    expect(balanced).toHaveLength(4);
    const categories = new Set(balanced.map((i) => i.sourceCategory));
    expect(categories.has('official')).toBe(true);
    expect(categories.has('deck')).toBe(true);
    expect(categories.has('shop')).toBe(true);
    expect(categories.has('global')).toBe(true);

    const intel = summarizeFeedIntelligence(sampleFeeds);
    expect(intel.activeSourceCount).toBe(4);
    expect(intel.totalItemCount).toBe(5);
    expect(intel.releaseAndLotteryAlerts.length).toBeGreaterThanOrEqual(2);
    expect(intel.overseasAlerts).toHaveLength(1);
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
