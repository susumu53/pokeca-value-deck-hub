export interface CopyProbabilityStats {
  copies: number;
  opening7Pct: number;
  opening8Pct: number;
  atLeastOnePrizedPct: number;
  atLeastTwoPrizedPct: number;
  allPrizedPct: number;
  badgeText: string;
}

export interface DeckMulliganStats {
  basicPokemonCount: number;
  hasBasicOpening7Pct: number;
  mulliganPct: number;
}

function roundTo2(value: number): number {
  return Number((value * 100).toFixed(2));
}

export function combinations(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) {
    return 0;
  }
  const effectiveK = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= effectiveK; i++) {
    result = (result * (n - effectiveK + i)) / i;
  }
  return result;
}

export function probAtLeastOne(
  deckSize: number,
  copies: number,
  drawCount: number,
): number {
  if (copies <= 0 || drawCount <= 0 || deckSize <= 0) return 0;
  if (copies >= deckSize || drawCount >= deckSize) return 100;
  const totalWays = combinations(deckSize, drawCount);
  if (totalWays === 0) return 0;
  const zeroHits = combinations(deckSize - copies, drawCount);
  return roundTo2(Math.max(0, Math.min(1, 1 - zeroHits / totalWays)));
}

export function probAllInDraw(
  deckSize: number,
  copies: number,
  drawCount: number,
): number {
  if (copies <= 0 || drawCount < copies || deckSize < copies) return 0;
  const totalWays = combinations(deckSize, drawCount);
  if (totalWays === 0) return 0;
  const allHitWays = combinations(deckSize - copies, drawCount - copies);
  return roundTo2(Math.max(0, Math.min(1, allHitWays / totalWays)));
}

export function probAtLeastK(
  deckSize: number,
  copies: number,
  drawCount: number,
  minHits: number,
): number {
  if (minHits <= 0) return 100;
  if (copies < minHits || drawCount < minHits || deckSize < minHits) return 0;
  const totalWays = combinations(deckSize, drawCount);
  if (totalWays === 0) return 0;

  let probSum = 0;
  const maxHits = Math.min(copies, drawCount);
  for (let h = minHits; h <= maxHits; h++) {
    const ways =
      combinations(copies, h) * combinations(deckSize - copies, drawCount - h);
    probSum += ways / totalWays;
  }
  return roundTo2(Math.max(0, Math.min(1, probSum)));
}

/**
 * Exact inclusion-exclusion probability of drawing at least 1 copy of A AND at least 1 copy of B
 * in a single `drawCount`-card hand from disjoint card groups A and B.
 */
export function probBothInDraw(
  deckSize: number,
  copiesA: number,
  copiesB: number,
  drawCount: number,
): number {
  if (copiesA <= 0 || copiesB <= 0 || drawCount < 2 || deckSize < copiesA + copiesB) {
    return 0;
  }
  const totalWays = combinations(deckSize, drawCount);
  if (totalWays === 0) return 0;

  const missA = combinations(deckSize - copiesA, drawCount) / totalWays;
  const missB = combinations(deckSize - copiesB, drawCount) / totalWays;
  const missBoth = combinations(deckSize - copiesA - copiesB, drawCount) / totalWays;
  const probBoth = 1 - missA - missB + missBoth;
  return roundTo2(Math.max(0, Math.min(1, probBoth)));
}

export function buildCopyProbabilityStats(
  copies: number,
  deckSize: number = 60,
): CopyProbabilityStats {
  const clamped = Math.max(0, Math.min(deckSize, Math.floor(copies)));
  const opening7Pct = probAtLeastOne(deckSize, clamped, 7);
  const opening8Pct = probAtLeastOne(deckSize, clamped, 8);
  const atLeastOnePrizedPct = probAtLeastOne(deckSize, clamped, 6);
  const atLeastTwoPrizedPct = probAtLeastK(deckSize, clamped, 6, 2);
  const allPrizedPct = probAllInDraw(deckSize, clamped, 6);

  let badgeText = '';
  if (clamped === 1) {
    badgeText = `サイド落ち ${atLeastOnePrizedPct.toFixed(1)}%`;
  } else {
    badgeText = `初手8枚 ${opening8Pct.toFixed(1)}% / 全落ち ${allPrizedPct.toFixed(1)}%`;
  }

  return {
    copies: clamped,
    opening7Pct,
    opening8Pct,
    atLeastOnePrizedPct,
    atLeastTwoPrizedPct,
    allPrizedPct,
    badgeText,
  };
}

export function computeDeckMulliganStats(
  basicPokemonCount: number,
  deckSize: number = 60,
): DeckMulliganStats {
  const hasBasicOpening7Pct = probAtLeastOne(deckSize, basicPokemonCount, 7);
  const mulliganPct = Number((100 - hasBasicOpening7Pct).toFixed(2));
  return {
    basicPokemonCount,
    hasBasicOpening7Pct,
    mulliganPct,
  };
}
