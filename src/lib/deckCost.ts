import {
  ACTIVE_STANDARD_MARKS,
  CardCategory,
  DeckCardEntry,
  LogicalCard,
  PhysicalCard,
} from '@/types/domain';

export type CostCalculationMode = 'min_playable' | 'max_rarity';

export interface DeckCostLineItem {
  logicalCard: LogicalCard;
  selectedPhysical: PhysicalCard;
  requiredCount: number;
  ownedCount: number;
  missingCount: number;
  unitPrice: number;
  lineTotalCost: number;
  lineRemainingCost: number;
  lineSavedCost: number;
}

export interface DeckCostResult {
  mode: CostCalculationMode;
  totalCount: number;
  totalCost: number;
  remainingBudget: number;
  savedAmount: number;
  items: DeckCostLineItem[];
  categoryTotals: Record<CardCategory, number>;
  topBottleneckCards: DeckCostLineItem[];
}

function selectPhysicalVariant(
  candidates: PhysicalCard[],
  mode: CostCalculationMode,
): PhysicalCard {
  const priced = candidates.filter((c) => c.ungraded.shopMinPrice !== null);
  const pool = priced.length > 0 ? priced : candidates;

  return [...pool].sort((a, b) => {
    const priceA = a.ungraded.shopMinPrice ?? 0;
    const priceB = b.ungraded.shopMinPrice ?? 0;
    return mode === 'min_playable' ? priceA - priceB : priceB - priceA;
  })[0];
}

export function calculateDeckCost(
  entries: DeckCardEntry[],
  mode: CostCalculationMode,
  ownedCounts: Record<string, number>,
  logicalCards: LogicalCard[],
  physicalCards: PhysicalCard[],
): DeckCostResult {
  const logicalMap = new Map(logicalCards.map((c) => [c.id, c]));
  const physicalByLogical = new Map<string, PhysicalCard[]>();

  for (const physical of physicalCards) {
    const list = physicalByLogical.get(physical.logicalCardId) ?? [];
    list.push(physical);
    physicalByLogical.set(physical.logicalCardId, list);
  }

  const categoryTotals: Record<CardCategory, number> = {
    pokemon: 0,
    goods: 0,
    tool: 0,
    supporter: 0,
    stadium: 0,
    energy: 0,
  };

  const items: DeckCostLineItem[] = [];
  let totalCount = 0;
  let totalCost = 0;
  let remainingBudget = 0;
  let savedAmount = 0;

  for (const entry of entries) {
    const logical = logicalMap.get(entry.logicalCardId);
    if (!logical) continue;

    // Prioritize prints whose logical card is in active standard marks
    const variants = physicalByLogical.get(logical.id) ?? [];
    if (variants.length === 0) continue;

    const isStandardLegal = ACTIVE_STANDARD_MARKS.includes(logical.regulationMark);
    const selectedPhysical = selectPhysicalVariant(variants, mode);
    const unitPrice = isStandardLegal ? (selectedPhysical.ungraded.shopMinPrice ?? 0) : (selectedPhysical.ungraded.shopMinPrice ?? 0);

    const rawOwned = ownedCounts[logical.id] ?? 0;
    const sanitizedOwned = Number.isFinite(rawOwned) ? Math.max(0, Math.floor(rawOwned)) : 0;
    const ownedCount = Math.min(entry.count, sanitizedOwned);
    const missingCount = Math.max(0, entry.count - ownedCount);

    const lineTotalCost = unitPrice * entry.count;
    const lineRemainingCost = unitPrice * missingCount;
    const lineSavedCost = unitPrice * ownedCount;

    totalCount += entry.count;
    totalCost += lineTotalCost;
    remainingBudget += lineRemainingCost;
    savedAmount += lineSavedCost;
    categoryTotals[logical.category] += lineRemainingCost;

    items.push({
      logicalCard: logical,
      selectedPhysical,
      requiredCount: entry.count,
      ownedCount,
      missingCount,
      unitPrice,
      lineTotalCost,
      lineRemainingCost,
      lineSavedCost,
    });
  }

  const topBottleneckCards = [...items]
    .filter((item) => item.lineRemainingCost > 0)
    .sort((a, b) => b.lineRemainingCost - a.lineRemainingCost)
    .slice(0, 3);

  return {
    mode,
    totalCount,
    totalCost,
    remainingBudget,
    savedAmount,
    items,
    categoryTotals,
    topBottleneckCards,
  };
}
