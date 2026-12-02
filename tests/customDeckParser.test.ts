import { describe, expect, it } from 'vitest';
import { getLogicalCards } from '@/lib/repository';
import { parseCustomDeckText } from '@/lib/customDeckParser';

describe('parseCustomDeckText', () => {
  const logicalCards = getLogicalCards();

  it('parses multiple common formats (name count, count name, CSV) and reports unknown lines', () => {
    const input = `
      ドラパルトex 3
      4 なかよしポフィン
      きらめく結晶,1
      基本炎エネルギー x3
      存在しないテストカード 2
    `;

    const result = parseCustomDeckText(input, logicalCards);

    expect(result.entries).toEqual([
      { logicalCardId: 'dragapult-ex', count: 3 },
      { logicalCardId: 'buddy-buddy-poffin', count: 4 },
      { logicalCardId: 'sparkling-crystal', count: 1 },
      { logicalCardId: 'basic-fire-energy', count: 3 },
    ]);
    expect(result.totalParsedCount).toBe(11);
    expect(result.unrecognizedLines).toEqual(['存在しないテストカード 2']);
  });
});
