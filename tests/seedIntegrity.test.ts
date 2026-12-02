import { describe, expect, it } from 'vitest';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';
import { validateDeckRecipe } from '@/lib/deckValidator';

describe('Seed data & deck integrity', () => {
  it('verifies all 6 seeded decks have exactly 60 cards and pass standard Pokemon TCG rules', () => {
    const decks = getDecks();
    const logicalCards = getLogicalCards();
    const physicalCards = getPhysicalCards();

    expect(decks.length).toBe(6);

    for (const deck of decks) {
      const result = validateDeckRecipe(deck.cards, logicalCards, physicalCards);
      expect(result.errors, `Deck ${deck.slug} had validation errors: ${result.errors.join(', ')}`).toEqual([]);
      expect(result.valid).toBe(true);
      expect(result.totalCount).toBe(60);
    }
  });

  it('rejects decks exceeding 4 copies of a non-basic-energy card or multiple ACE SPEC cards', () => {
    const logicalCards = getLogicalCards();
    const physicalCards = getPhysicalCards();

    const invalidResult = validateDeckRecipe(
      [
        { logicalCardId: 'dragapult-ex', count: 5 },
        { logicalCardId: 'prime-catcher', count: 1 },
        { logicalCardId: 'sparkling-crystal', count: 1 },
      ],
      logicalCards,
      physicalCards,
    );

    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors.some((e) => e.includes('60枚'))).toBe(true);
    expect(invalidResult.errors.some((e) => e.includes('4枚'))).toBe(true);
    expect(invalidResult.errors.some((e) => e.includes('ACE SPEC'))).toBe(true);
  });
});
