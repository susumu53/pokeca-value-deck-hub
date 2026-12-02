import { LOGICAL_CARDS } from '@/data/logicalCards';
import { PHYSICAL_CARDS } from '@/data/physicalCards';
import { DECK_ARCHETYPES } from '@/data/decks';
import { DeckArchetype, LogicalCard, PhysicalCard } from '@/types/domain';

/**
 * Data Repository Boundary
 * ----------------------
 * MVPでは src/data/ 配下のシードデータ（DUMMY DATA）を返却します。
 * 本番運用時に Cloudflare D1 / CardBase API / 楽天・Yahoo API / 提携ショップCSV連携へ
 * 移行する場合は、このファイルの関数実装のみを差し替えてください。
 */

export function getLogicalCards(): LogicalCard[] {
  return LOGICAL_CARDS;
}

export function getLogicalCardById(id: string): LogicalCard | undefined {
  return LOGICAL_CARDS.find((card) => card.id === id);
}

export function getPhysicalCards(): PhysicalCard[] {
  return PHYSICAL_CARDS;
}

export function getPhysicalCardById(id: string): PhysicalCard | undefined {
  return PHYSICAL_CARDS.find((card) => card.id === id);
}

export function getPhysicalCardsByLogicalId(logicalCardId: string): PhysicalCard[] {
  return PHYSICAL_CARDS.filter((card) => card.logicalCardId === logicalCardId);
}

export function getDecks(): DeckArchetype[] {
  return DECK_ARCHETYPES;
}

export function getDeckBySlug(slug: string): DeckArchetype | undefined {
  return DECK_ARCHETYPES.find((deck) => deck.slug === slug);
}
