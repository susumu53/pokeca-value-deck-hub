import {
  DeckArchetype,
  GradeType,
  LogicalCard,
  PhysicalCard,
  PriceDriver,
  ThreeAxisPrice,
} from '@/types/domain';

function hasSufficientPriceData(card: PhysicalCard): boolean {
  const { shopMinPrice, fleaMarketMedian, buybackMaxPrice } = card.ungraded;
  const hasAnyPrice =
    (shopMinPrice !== null && shopMinPrice > 0) ||
    (fleaMarketMedian !== null && fleaMarketMedian > 0) ||
    (buybackMaxPrice !== null && buybackMaxPrice > 0);
  return hasAnyPrice && card.priceHistory30d.length >= 3;
}

export type RankingGradeFilter = 'ungraded' | GradeType;
export type RankingSortBy = 'flea_median_desc' | 'buyback_max_desc' | 'change_30d_desc' | 'change_7d_desc';
export type RankingDriverFilter = 'all' | PriceDriver;

export interface RankingFilterOptions {
  grade: RankingGradeFilter;
  sortBy: RankingSortBy;
  driverFilter: RankingDriverFilter;
  query?: string;
}

export interface RankedCardEntry {
  rank: number;
  physicalCard: PhysicalCard;
  logicalCard: LogicalCard;
  activePrice: {
    shopMinPrice: number | null;
    fleaMarketMedian: number | null;
    buybackMaxPrice: number | null;
    change7dPct: number;
    change30dPct: number;
  };
  adoptingDecks: {
    slug: string;
    name: string;
    tier: DeckArchetype['tier'];
    count: number;
  }[];
  totalDeckAdoptionSharePct: number;
}

function resolvePriceForGrade(
  card: PhysicalCard,
  grade: RankingGradeFilter,
): RankedCardEntry['activePrice'] | null {
  if (grade === 'ungraded') {
    const p: ThreeAxisPrice = card.ungraded;
    if (p.shopMinPrice === null && p.fleaMarketMedian === null && p.buybackMaxPrice === null) {
      return null;
    }
    return {
      shopMinPrice: p.shopMinPrice,
      fleaMarketMedian: p.fleaMarketMedian,
      buybackMaxPrice: p.buybackMaxPrice,
      change7dPct: p.change7dPct,
      change30dPct: p.change30dPct,
    };
  }

  const gradedEntry = card.graded[grade];
  if (!gradedEntry || (gradedEntry.fleaMarketMedian === null && gradedEntry.shopMinPrice === null)) {
    return null;
  }

  return {
    shopMinPrice: gradedEntry.shopMinPrice,
    fleaMarketMedian: gradedEntry.fleaMarketMedian,
    buybackMaxPrice: gradedEntry.buybackMaxPrice,
    change7dPct: card.ungraded.change7dPct,
    change30dPct: gradedEntry.change30dPct,
  };
}

export function getRankedCards(
  options: RankingFilterOptions,
  logicalCards: LogicalCard[],
  physicalCards: PhysicalCard[],
  decks: DeckArchetype[],
): RankedCardEntry[] {
  const logicalMap = new Map(logicalCards.map((c) => [c.id, c]));
  const normalizedQuery = options.query?.trim().toLowerCase() ?? '';

  const entries: Omit<RankedCardEntry, 'rank'>[] = [];

  for (const physical of physicalCards) {
    if (!hasSufficientPriceData(physical)) continue;

    const logical = logicalMap.get(physical.logicalCardId);
    if (!logical) continue;

    if (options.driverFilter !== 'all' && physical.priceDriver !== options.driverFilter) {
      continue;
    }

    if (normalizedQuery) {
      const targetText = `${logical.name} ${physical.setName} ${physical.setCode} ${physical.cardNumber} ${physical.rarity}`.toLowerCase();
      if (!targetText.includes(normalizedQuery)) {
        continue;
      }
    }

    const activePrice = resolvePriceForGrade(physical, options.grade);
    if (!activePrice) continue;

    const adoptingDecks = decks
      .map((deck) => {
        const match = deck.cards.find((c) => c.logicalCardId === logical.id);
        return match
          ? {
              slug: deck.slug,
              name: deck.name,
              tier: deck.tier,
              count: match.count,
              sharePct: deck.sharePct,
            }
          : null;
      })
      .filter((d): d is NonNullable<typeof d> => d !== null);

    const totalDeckAdoptionSharePct = Number(
      adoptingDecks.reduce((sum, d) => sum + d.sharePct, 0).toFixed(1),
    );

    entries.push({
      physicalCard: physical,
      logicalCard: logical,
      activePrice,
      adoptingDecks: adoptingDecks.map(({ slug, name, tier, count }) => ({
        slug,
        name,
        tier,
        count,
      })),
      totalDeckAdoptionSharePct,
    });
  }

  entries.sort((a, b) => {
    switch (options.sortBy) {
      case 'buyback_max_desc':
        return (b.activePrice.buybackMaxPrice ?? 0) - (a.activePrice.buybackMaxPrice ?? 0);
      case 'change_30d_desc':
        return b.activePrice.change30dPct - a.activePrice.change30dPct;
      case 'change_7d_desc':
        return b.activePrice.change7dPct - a.activePrice.change7dPct;
      case 'flea_median_desc':
      default:
        return (b.activePrice.fleaMarketMedian ?? 0) - (a.activePrice.fleaMarketMedian ?? 0);
    }
  });

  return entries.map((entry, idx) => ({
    rank: idx + 1,
    ...entry,
  }));
}
