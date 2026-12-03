import { LiveMarketSnapshot, LiveTcgdexSnapshot } from '@/types/domain';

export interface DailyPriceLogEntry {
  date: string;
  shopMinPrice: number | null;
  stockCount: number | null;
  cardmarketTrendEur: number | null;
  sourceType: string;
}

export interface DailyPriceLog {
  updatedAt: string | null;
  cards: Record<string, DailyPriceLogEntry[]>;
}

export function appendDailyPriceLog(
  existingLog: DailyPriceLog,
  liveMarket: LiveMarketSnapshot,
  liveTcgdex: LiveTcgdexSnapshot,
  dateJst: string,
  maxDays: number = 90,
): DailyPriceLog {
  const nextCards: Record<string, DailyPriceLogEntry[]> = {};
  for (const [cardId, entries] of Object.entries(existingLog.cards ?? {})) {
    nextCards[cardId] = [...entries];
  }

  const allCardIds = new Set([
    ...Object.keys(liveMarket.cards ?? {}),
    ...Object.keys(liveTcgdex.cards ?? {}),
  ]);

  for (const cardId of allCardIds) {
    const market = liveMarket.cards?.[cardId];
    const tcgdex = liveTcgdex.cards?.[cardId];
    const shopMinPrice =
      market && typeof market.shopMinPrice === 'number' ? market.shopMinPrice : null;
    const stockCount =
      market && typeof market.stockCount === 'number' ? market.stockCount : null;
    const cardmarketTrendEur =
      tcgdex?.cardmarket && typeof tcgdex.cardmarket.trend === 'number'
        ? tcgdex.cardmarket.trend
        : null;

    if (shopMinPrice === null && cardmarketTrendEur === null) {
      continue;
    }

    const entry: DailyPriceLogEntry = {
      date: dateJst,
      shopMinPrice,
      stockCount,
      cardmarketTrendEur,
      sourceType: market?.sourceType ?? 'tcgdex',
    };

    const currentList = nextCards[cardId] ?? [];
    const filtered = currentList.filter((item) => item.date !== dateJst);
    filtered.push(entry);
    filtered.sort((a, b) => a.date.localeCompare(b.date));
    nextCards[cardId] = filtered.slice(-maxDays);
  }

  return {
    updatedAt: new Date().toISOString(),
    cards: nextCards,
  };
}
