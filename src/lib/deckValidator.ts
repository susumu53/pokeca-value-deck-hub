import {
  ACTIVE_STANDARD_MARKS,
  DeckCardEntry,
  LogicalCard,
  PhysicalCard,
} from '@/types/domain';

export interface DeckValidationResult {
  valid: boolean;
  totalCount: number;
  aceSpecCount: number;
  errors: string[];
}

export function validateDeckRecipe(
  entries: DeckCardEntry[],
  logicalCards: LogicalCard[],
  physicalCards: PhysicalCard[],
): DeckValidationResult {
  const logicalMap = new Map(logicalCards.map((c) => [c.id, c]));
  const errors: string[] = [];

  let totalCount = 0;
  let aceSpecCount = 0;
  const countByName = new Map<string, { count: number; isBasicEnergy: boolean }>();

  for (const entry of entries) {
    if (entry.count <= 0) {
      errors.push(`カード「${entry.logicalCardId}」の枚数が不正です (${entry.count})`);
      continue;
    }
    totalCount += entry.count;

    const logical = logicalMap.get(entry.logicalCardId);
    if (!logical) {
      errors.push(`未知の論理カードIDです: ${entry.logicalCardId}`);
      continue;
    }

    if (!ACTIVE_STANDARD_MARKS.includes(logical.regulationMark)) {
      errors.push(
        `「${logical.name}」は現行スタンダードレギュレーション(${ACTIVE_STANDARD_MARKS.join('/')})対象外です (${logical.regulationMark})`,
      );
    }

    const hasPricedPhysical = physicalCards.some(
      (p) => p.logicalCardId === logical.id && p.ungraded.shopMinPrice !== null,
    );
    if (!hasPricedPhysical) {
      errors.push(`「${logical.name}」に価格登録済みの物理カードが存在しません`);
    }

    if (logical.isAceSpec) {
      aceSpecCount += entry.count;
    }

    const prev = countByName.get(logical.name) ?? { count: 0, isBasicEnergy: logical.isBasicEnergy };
    countByName.set(logical.name, {
      count: prev.count + entry.count,
      isBasicEnergy: prev.isBasicEnergy && logical.isBasicEnergy,
    });
  }

  for (const [name, info] of countByName.entries()) {
    if (!info.isBasicEnergy && info.count > 4) {
      errors.push(`基本エネルギー以外の同名カード「${name}」は4枚までです (現在 ${info.count}枚)`);
    }
  }

  if (aceSpecCount > 1) {
    errors.push(`ACE SPECカードはデッキに1枚までです (現在 ${aceSpecCount}枚)`);
  }

  if (totalCount !== 60) {
    errors.push(`スタンダードデッキはちょうど60枚である必要があります (現在 ${totalCount}枚)`);
  }

  return {
    valid: errors.length === 0,
    totalCount,
    aceSpecCount,
    errors,
  };
}
