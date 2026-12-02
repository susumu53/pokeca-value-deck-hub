import { LOGICAL_CARDS } from '@/data/logicalCards';
import { PHYSICAL_CARDS } from '@/data/physicalCards';
import { DECK_ARCHETYPES } from '@/data/decks';
import liveSnapshotRaw from '@/data/liveMarketSnapshot.json';
import { mergePhysicalCardWithSnapshot } from '@/lib/marketSync';
import {
  DeckArchetype,
  LiveMarketSnapshot,
  LogicalCard,
  PhysicalCard,
} from '@/types/domain';

/**
 * Data Repository Boundary
 * ----------------------
 * MVPでは src/data/ 配下のシードデータと liveMarketSnapshot.json（楽天API / CSV実測スナップショット）を
 * 自動マージして返却します。
 * 本番運用時に Cloudflare D1 / CardBase API 等へ移行する場合は、このファイル内の取得関数のみを差し替えてください。
 */

const liveSnapshot = liveSnapshotRaw as unknown as LiveMarketSnapshot;

export function getLogicalCards(): LogicalCard[] {
  return LOGICAL_CARDS;
}

export function getLogicalCardById(id: string): LogicalCard | undefined {
  return LOGICAL_CARDS.find((card) => card.id === id);
}

export function getPhysicalCards(): PhysicalCard[] {
  return PHYSICAL_CARDS.map((card) =>
    mergePhysicalCardWithSnapshot(card, liveSnapshot.cards?.[card.id]),
  );
}

export function getPhysicalCardById(id: string): PhysicalCard | undefined {
  const found = PHYSICAL_CARDS.find((card) => card.id === id);
  if (!found) return undefined;
  return mergePhysicalCardWithSnapshot(found, liveSnapshot.cards?.[found.id]);
}

export function getPhysicalCardsByLogicalId(logicalCardId: string): PhysicalCard[] {
  return PHYSICAL_CARDS.filter((card) => card.logicalCardId === logicalCardId).map((card) =>
    mergePhysicalCardWithSnapshot(card, liveSnapshot.cards?.[card.id]),
  );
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
