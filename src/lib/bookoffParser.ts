import { BookoffBuybackItem, PhysicalCard } from '@/types/domain';
import {
  matchBookoffItemForCard as matchBookoffItemForCardCore,
  normalizeCardNumber,
  parseBookoffCode as parseBookoffCodeCore,
  parseBookoffTcgHtml as parseBookoffTcgHtmlCore,
} from '@/lib/bookoffParserCore.mjs';

export interface ParsedBookoffCode {
  cardNumber: string | null;
  setCode: string | null;
  setName: string | null;
}

export interface ParsedBookoffPage {
  updatedDate: string | null;
  maxPage: number;
  items: BookoffBuybackItem[];
}

export { normalizeCardNumber };

export function parseBookoffCode(rawCode: string): ParsedBookoffCode {
  return parseBookoffCodeCore(rawCode) as ParsedBookoffCode;
}

export function parseBookoffTcgHtml(html: string): ParsedBookoffPage {
  return parseBookoffTcgHtmlCore(html) as ParsedBookoffPage;
}

export function matchBookoffItemForCard(
  card: PhysicalCard,
  items: BookoffBuybackItem[],
  logicalName?: string,
): BookoffBuybackItem | null {
  return matchBookoffItemForCardCore(
    card,
    items,
    logicalName ?? '',
  ) as BookoffBuybackItem | null;
}
