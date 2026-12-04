import { LOGICAL_CARDS } from '@/data/logicalCards';
import { PHYSICAL_CARDS } from '@/data/physicalCards';
import { DECK_ARCHETYPES } from '@/data/decks';
import liveSnapshotRaw from '@/data/liveMarketSnapshot.json';
import liveTcgdexRaw from '@/data/liveTcgdexSnapshot.json';
import liveLimitlessRaw from '@/data/liveLimitlessSnapshot.json';
import liveFeedsRaw from '@/data/liveFeedsSnapshot.json';
import liveBookoffRaw from '@/data/liveBookoffSnapshot.json';
import { matchBookoffItemForCard } from '@/lib/bookoffParser';
import { mergePhysicalCardWithSnapshot } from '@/lib/marketSync';
import {
  DeckArchetype,
  LiveBookoffSnapshot,
  LiveFeedsSnapshot,
  LiveLimitlessSnapshot,
  LiveMarketSnapshot,
  LiveTcgdexSnapshot,
  LogicalCard,
  PhysicalCard,
  TcgdexCardSnapshotEntry,
} from '@/types/domain';

/**
 * Data Repository Boundary
 * ----------------------
 * MVPでは src/data/ 配下のシードデータと各種ライブスナップショットJSON
 * （Yahoo!/楽天API、TCGdex API、Limitless TCG API、公式RSS）を統合して返却します。
 * 本番運用時に Cloudflare D1 / CardBase API 等へ完全移行する場合は、このファイル内の取得関数のみを差し替えてください。
 */

const liveSnapshot = liveSnapshotRaw as unknown as LiveMarketSnapshot;
const liveTcgdex = liveTcgdexRaw as unknown as LiveTcgdexSnapshot;
const liveLimitless = liveLimitlessRaw as unknown as LiveLimitlessSnapshot;
const liveFeeds = liveFeedsRaw as unknown as LiveFeedsSnapshot;
const liveBookoff = liveBookoffRaw as unknown as LiveBookoffSnapshot;
const logicalNameMap = new Map(LOGICAL_CARDS.map((card) => [card.id, card.name]));

function mergeCard(card: PhysicalCard): PhysicalCard {
  const bookoffMatch = matchBookoffItemForCard(
    card,
    liveBookoff.items ?? [],
    logicalNameMap.get(card.logicalCardId),
  );
  return mergePhysicalCardWithSnapshot(card, liveSnapshot.cards?.[card.id], bookoffMatch);
}

export function getLogicalCards(): LogicalCard[] {
  return LOGICAL_CARDS;
}

export function getLogicalCardById(id: string): LogicalCard | undefined {
  return LOGICAL_CARDS.find((card) => card.id === id);
}

export function getPhysicalCards(): PhysicalCard[] {
  return PHYSICAL_CARDS.map(mergeCard);
}

export function getPhysicalCardById(id: string): PhysicalCard | undefined {
  const found = PHYSICAL_CARDS.find((card) => card.id === id);
  if (!found) return undefined;
  return mergeCard(found);
}

export function getPhysicalCardsByLogicalId(logicalCardId: string): PhysicalCard[] {
  return PHYSICAL_CARDS.filter((card) => card.logicalCardId === logicalCardId).map(mergeCard);
}

export function getDecks(): DeckArchetype[] {
  return DECK_ARCHETYPES;
}

export function getDeckBySlug(slug: string): DeckArchetype | undefined {
  return DECK_ARCHETYPES.find((deck) => deck.slug === slug);
}

export function getLiveSnapshotUpdatedAt(): string | null {
  return liveSnapshot.updatedAt ?? null;
}

export function getTcgdexSnapshot(): LiveTcgdexSnapshot {
  return liveTcgdex;
}

export function getTcgdexCardByPhysicalId(
  physicalCardId: string,
): TcgdexCardSnapshotEntry | undefined {
  return liveTcgdex.cards?.[physicalCardId];
}

export function getLimitlessSnapshot(): LiveLimitlessSnapshot {
  return liveLimitless;
}

export function getFeedsSnapshot(): LiveFeedsSnapshot {
  return liveFeeds;
}

export function getBookoffSnapshot(): LiveBookoffSnapshot {
  return liveBookoff;
}

export interface LiveSyncSummary {
  liveMarketCardCount: number;
  liveThumbnailCount: number;
  tcgdexCardCount: number;
  tcgdexSetCount: number;
  limitlessTournamentCount: number;
  limitlessPlayerCount: number;
  feedArticleCount: number;
  bookoffBuybackCount: number;
  latestUpdatedAt: string | null;
}

export function getLiveSyncSummary(): LiveSyncSummary {
  const marketCards = Object.values(liveSnapshot.cards ?? {});
  const timestamps = [
    liveSnapshot.updatedAt,
    liveTcgdex.updatedAt,
    liveLimitless.updatedAt,
    liveFeeds.updatedAt,
    liveBookoff.updatedAt,
  ].filter((t): t is string => Boolean(t));

  timestamps.sort((a, b) => b.localeCompare(a));

  return {
    liveMarketCardCount: marketCards.length,
    liveThumbnailCount: marketCards.filter((c) => Boolean(c.thumbnailUrl)).length,
    tcgdexCardCount: Object.keys(liveTcgdex.cards ?? {}).length,
    tcgdexSetCount: liveTcgdex.latestSets?.length ?? 0,
    limitlessTournamentCount: liveLimitless.sampleTournaments ?? 0,
    limitlessPlayerCount: liveLimitless.samplePlayers ?? 0,
    feedArticleCount: liveFeeds.items?.length ?? 0,
    bookoffBuybackCount: liveBookoff.items?.length ?? 0,
    latestUpdatedAt: timestamps[0] ?? null,
  };
}
