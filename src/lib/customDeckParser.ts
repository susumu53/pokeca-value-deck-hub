import { DeckCardEntry, LogicalCard } from '@/types/domain';

export interface ParsedCustomDeckResult {
  entries: DeckCardEntry[];
  totalParsedCount: number;
  unrecognizedLines: string[];
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, '').toLowerCase();
}

export function parseCustomDeckText(
  rawText: string,
  logicalCards: LogicalCard[],
): ParsedCustomDeckResult {
  const byNormalizedName = new Map<string, LogicalCard>();
  for (const card of logicalCards) {
    byNormalizedName.set(normalizeName(card.name), card);
  }

  const aggregatedCounts = new Map<string, number>();
  const unrecognizedLines: string[] = [];

  const lines = rawText.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) {
      continue;
    }

    let namePart = '';
    let count = 1;

    // Pattern 1: "4 なかよしポフィン" or "4x なかよしポフィン"
    const prefixMatch = line.match(/^(\d+)\s*[x×*]?\s+(.+)$/i);
    // Pattern 2: "ドラパルトex 3" or "基本炎エネルギー x3" or "きらめく結晶,1"
    const suffixMatch = line.match(/^(.+?)\s*(?:,|\t|\s+)\s*[x×*]?\s*(\d+)\s*枚?$/i);

    if (prefixMatch) {
      count = Number(prefixMatch[1]);
      namePart = prefixMatch[2];
    } else if (suffixMatch) {
      namePart = suffixMatch[1];
      count = Number(suffixMatch[2]);
    } else {
      namePart = line;
    }

    const matched = byNormalizedName.get(normalizeName(namePart));
    if (!matched || !Number.isFinite(count) || count <= 0) {
      unrecognizedLines.push(line);
      continue;
    }

    aggregatedCounts.set(matched.id, (aggregatedCounts.get(matched.id) ?? 0) + count);
  }

  const entries: DeckCardEntry[] = Array.from(aggregatedCounts.entries()).map(
    ([logicalCardId, count]) => ({
      logicalCardId,
      count,
    }),
  );

  const totalParsedCount = entries.reduce((sum, e) => sum + e.count, 0);

  return {
    entries,
    totalParsedCount,
    unrecognizedLines,
  };
}
