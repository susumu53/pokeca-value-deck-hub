import { describe, expect, it } from 'vitest';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';
import { getRankedCards } from '@/lib/ranking';

describe('getRankedCards', () => {
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();

  it('ranks ungraded cards descending by fleaMarketMedian and attaches adopting decks', () => {
    const ranked = getRankedCards(
      { grade: 'ungraded', sortBy: 'flea_median_desc', driverFilter: 'all' },
      logicalCards,
      physicalCards,
      decks,
    );

    expect(ranked.length).toBeGreaterThan(20);
    expect(ranked[0].physicalCard.id).toBe('m2-116-mega-charizard-mur');
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1].activePrice.fleaMarketMedian ?? 0).toBeGreaterThanOrEqual(
        ranked[i].activePrice.fleaMarketMedian ?? 0,
      );
    }

    const dragapultSar = ranked.find((item) => item.physicalCard.id === 'sv8a-221-dragapult-sar')!;
    expect(dragapultSar.adoptingDecks.some((d) => d.slug === 'dragapult-ex')).toBe(true);
  });

  it('filters graded rankings (ARS10+) and excludes cards without that grade price', () => {
    const arsPlus = getRankedCards(
      { grade: 'ARS10+', sortBy: 'flea_median_desc', driverFilter: 'all' },
      logicalCards,
      physicalCards,
      decks,
    );

    expect(arsPlus.length).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < arsPlus.length; i++) {
      expect(arsPlus[i - 1].activePrice.fleaMarketMedian ?? 0).toBeGreaterThanOrEqual(
        arsPlus[i].activePrice.fleaMarketMedian ?? 0,
      );
    }
    expect(arsPlus.every((item) => (item.activePrice.fleaMarketMedian ?? 0) > 0)).toBe(true);
  });

  it('filters by competitive price driver and keyword query', () => {
    const comp = getRankedCards(
      { grade: 'ungraded', sortBy: 'change_30d_desc', driverFilter: 'competitive', query: 'オーガポン' },
      logicalCards,
      physicalCards,
      decks,
    );

    expect(comp.length).toBeGreaterThanOrEqual(2);
    expect(comp.every((item) => item.logicalCard.name.includes('オーガポン'))).toBe(true);
  });
});
