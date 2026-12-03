import { describe, expect, it } from 'vitest';
import { PHYSICAL_CARDS } from '@/data/physicalCards';
import { getDeckBySlug, getLogicalCards } from '@/lib/repository';
import { calculateDeckCost } from '@/lib/deckCost';

describe('calculateDeckCost', () => {
  const logicalCards = getLogicalCards();
  const physicalCards = PHYSICAL_CARDS;

  it('maps high-rarity options down to the cheapest active standard print in min_playable mode and switches up in max_rarity mode', () => {
    const deck = getDeckBySlug('dragapult-ex')!;
    const minResult = calculateDeckCost(deck.cards, 'min_playable', {}, logicalCards, physicalCards);
    const maxResult = calculateDeckCost(deck.cards, 'max_rarity', {}, logicalCards, physicalCards);

    expect(minResult.totalCost).toBeGreaterThanOrEqual(5000);
    expect(minResult.totalCost).toBeLessThanOrEqual(10500);
    expect(maxResult.totalCost).toBeGreaterThan(minResult.totalCost * 4);
    expect(minResult.remainingBudget).toBe(minResult.totalCost);
    expect(minResult.savedAmount).toBe(0);
  });

  it('keeps festival-lead-seaking below 5,000 JPY and mega-kangaskhan-ogerpon at or above 15,000 JPY', () => {
    const festival = getDeckBySlug('festival-lead-seaking')!;
    const kangaskhan = getDeckBySlug('mega-kangaskhan-ogerpon')!;

    const festivalCost = calculateDeckCost(festival.cards, 'min_playable', {}, logicalCards, physicalCards);
    const kangaskhanCost = calculateDeckCost(kangaskhan.cards, 'min_playable', {}, logicalCards, physicalCards);

    expect(festivalCost.totalCost).toBeLessThan(5000);
    expect(kangaskhanCost.totalCost).toBeGreaterThanOrEqual(15000);
  });

  it('subtracts owned counts accurately, clamps over-owned/negative counts, and returns top 3 bottlenecks and category totals', () => {
    const deck = getDeckBySlug('raging-bolt-ogerpon')!;
    const baseline = calculateDeckCost(deck.cards, 'min_playable', {}, logicalCards, physicalCards);

    const ownedCounts = {
      'ogerpon-teal-ex': 10, // should clamp to 4
      'prime-catcher': 1,
      'fezandipiti-ex': -2, // negative should treat as 0
    };

    const result = calculateDeckCost(deck.cards, 'min_playable', ownedCounts, logicalCards, physicalCards);

    const expectedSaved = 980 * 4 + 1480 * 1;
    expect(result.savedAmount).toBe(expectedSaved);
    expect(result.remainingBudget).toBe(baseline.totalCost - expectedSaved);
    expect(result.topBottleneckCards.length).toBeLessThanOrEqual(3);
    expect(result.topBottleneckCards[0].logicalCard.id).toBe('raging-bolt-ex');
    expect(
      result.categoryTotals.pokemon +
        result.categoryTotals.goods +
        result.categoryTotals.tool +
        result.categoryTotals.supporter +
        result.categoryTotals.stadium +
        result.categoryTotals.energy,
    ).toBe(result.remainingBudget);
  });
});
