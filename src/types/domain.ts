export type CardCategory =
  | 'pokemon'
  | 'goods'
  | 'tool'
  | 'supporter'
  | 'stadium'
  | 'energy';

export type PokemonType =
  | 'grass'
  | 'fire'
  | 'water'
  | 'lightning'
  | 'psychic'
  | 'fighting'
  | 'darkness'
  | 'metal'
  | 'dragon'
  | 'colorless';

export type RegulationMark = 'H' | 'I' | 'J' | 'BASIC_ENERGY' | 'G';

/**
 * Active standard regulation marks (2026 season: H, I, J + basic energies).
 * Kept as a master configuration constant instead of hardcoding inside business logic
 * so future rotation changes can be applied cleanly.
 */
export const ACTIVE_STANDARD_MARKS: readonly RegulationMark[] = [
  'H',
  'I',
  'J',
  'BASIC_ENERGY',
] as const;

export type Rarity =
  | 'C'
  | 'U'
  | 'R'
  | 'RR'
  | 'ACE'
  | 'AR'
  | 'SR'
  | 'SAR'
  | 'UR'
  | 'MUR'
  | 'MASTER_BALL'
  | 'PROMO';

export type GradeType = 'PSA10' | 'ARS10' | 'ARS10+' | 'BGS10';

export type PriceDriver = 'competitive' | 'collector' | 'scarcity' | 'both';

export type MarketSourceType = 'rakuten_api' | 'yahoo_api' | 'manual_csv' | 'demo_seed';

export interface ShopListingOffer {
  shopName: string;
  price: number;
  url: string;
  matchedItemName?: string;
}

export interface MarketEvidence {
  isLive: boolean;
  sourceType: MarketSourceType;
  shopName: string | null;
  evidenceUrl: string | null;
  thumbnailUrl: string | null;
  fetchedAt: string | null;
  note?: string;
  shopMedianPrice?: number | null;
  shopMaxPrice?: number | null;
  shopListings?: ShopListingOffer[];
  buybackSource?: string | null;
  buybackEvidenceUrl?: string | null;
}

export interface LiveMarketSnapshotEntry {
  sourceType: 'rakuten_api' | 'yahoo_api' | 'manual_csv';
  shopMinPrice?: number | null;
  fleaMarketMedian?: number | null;
  buybackMaxPrice?: number | null;
  stockCount?: number;
  shopName: string | null;
  evidenceUrl: string | null;
  thumbnailUrl: string | null;
  fetchedAt: string;
  note?: string;
  shopMedianPrice?: number | null;
  shopMaxPrice?: number | null;
  shopListings?: ShopListingOffer[];
}

export interface LiveMarketSnapshot {
  updatedAt: string | null;
  cards: Record<string, LiveMarketSnapshotEntry>;
}

export interface LogicalCard {
  id: string;
  name: string;
  category: CardCategory;
  pokemonType?: PokemonType;
  hp?: number;
  regulationMark: RegulationMark;
  isAceSpec: boolean;
  isBasicEnergy: boolean;
  roleSummary: string;
  officialKeyword: string;
}

export interface ThreeAxisPrice {
  shopMinPrice: number | null;
  fleaMarketMedian: number | null;
  buybackMaxPrice: number | null;
  stockCount: number;
  change7dPct: number;
  change30dPct: number;
}

export interface GradedPriceEntry {
  shopMinPrice: number | null;
  fleaMarketMedian: number | null;
  buybackMaxPrice: number | null;
  change30dPct: number;
}

export interface PriceHistoryPoint {
  date: string;
  shopMin: number;
  fleaMedian: number;
  buybackMax: number;
}

export interface PhysicalCard {
  id: string;
  logicalCardId: string;
  setCode: string;
  setName: string;
  cardNumber: string;
  rarity: Rarity;
  releaseDate: string;
  updatedAt: string;
  priceDriver: PriceDriver;
  priceDriverNote: string;
  ungraded: ThreeAxisPrice;
  graded: Partial<Record<GradeType, GradedPriceEntry>>;
  priceHistory30d: PriceHistoryPoint[];
  marketEvidence?: MarketEvidence;
}

export type DeckTier = 'Tier 1' | 'Tier 2' | 'Tier 3';

export interface DeckCardEntry {
  logicalCardId: string;
  count: number;
}

export interface DeckArchetype {
  slug: string;
  name: string;
  tier: DeckTier;
  sharePct: number;
  winRatePct: number;
  eventSampleCount: number;
  summary: string;
  playstyleNotes: string;
  strengths: string[];
  weaknesses: string[];
  cards: DeckCardEntry[];
}

export interface TcgdexAbility {
  name: string;
  effect: string;
  type?: string;
}

export interface TcgdexAttack {
  name: string;
  cost?: string[];
  damage?: string | number;
  effect?: string;
}

export interface TcgdexCardmarketPrice {
  updated: string | null;
  unit: string;
  avg: number | null;
  low: number | null;
  trend: number | null;
  avg7: number | null;
  avg30: number | null;
}

export interface TcgdexCardSnapshotEntry {
  tcgdexId: string;
  name: string;
  setId: string;
  localId: string;
  hp: number | null;
  rarity: string | null;
  regulationMark: string | null;
  category: string | null;
  types: string[];
  abilities: TcgdexAbility[];
  attacks: TcgdexAttack[];
  cardmarket: TcgdexCardmarketPrice | null;
  fetchedAt: string;
}

export interface TcgdexSetSummary {
  id: string;
  name: string;
  releaseDate: string | null;
  cardCountTotal: number;
  cardCountOfficial: number;
}

export interface LiveTcgdexSnapshot {
  updatedAt: string | null;
  latestSets: TcgdexSetSummary[];
  cards: Record<string, TcgdexCardSnapshotEntry>;
}

export interface LimitlessTournamentSummary {
  id: string;
  name: string;
  date: string;
  players: number;
  winnerDeck: string | null;
  url: string;
}

export interface LimitlessDeckMetaEntry {
  deckId: string;
  deckName: string;
  count: number;
  sharePct: number;
  wins: number;
  top8: number;
  url: string;
}

export interface LiveLimitlessSnapshot {
  updatedAt: string | null;
  sampleTournaments: number;
  samplePlayers: number;
  tournaments: LimitlessTournamentSummary[];
  topDecks: LimitlessDeckMetaEntry[];
}

export type FeedSourceCategory = 'official' | 'deck' | 'shop' | 'news' | 'community' | 'global';

export interface FeedArticleItem {
  sourceId: string;
  sourceName: string;
  sourceCategory?: FeedSourceCategory;
  title: string;
  link: string;
  publishedAt: string;
  category?: string;
  summary?: string;
}

export interface FeedSourceStatus {
  sourceId: string;
  sourceName: string;
  sourceCategory: FeedSourceCategory;
  status: 'ok' | 'fallback' | 'empty' | 'error';
  itemCount: number;
  httpStatus?: number;
  note?: string;
}

export interface LiveFeedsSnapshot {
  updatedAt: string | null;
  sources?: FeedSourceStatus[];
  items: FeedArticleItem[];
}

export interface BookoffBuybackItem {
  title: string;
  rarity: string | null;
  cardNumber: string | null;
  setCode: string | null;
  setName: string | null;
  rawCode: string;
  buybackPrice: number;
}

export interface LiveBookoffSnapshot {
  updatedAt: string | null;
  source: string;
  sourceUrl: string;
  sourceUpdatedDate: string | null;
  totalPages: number;
  totalPokemonItems: number;
  items: BookoffBuybackItem[];
}
