import { FeedArticleItem, FeedSourceCategory } from '@/types/domain';
import {
  COMPLIANCE_BLOCK_PATTERNS,
  decodeXmlText,
  dedupeFeedItems as dedupeFeedItemsCore,
  FEED_SOURCES as FEED_SOURCES_CORE,
  parseFeedXml as parseFeedXmlCore,
} from '@/lib/feedParserCore.mjs';

export interface FeedSourceConfig {
  sourceId: string;
  sourceName: string;
  sourceCategory: FeedSourceCategory;
  url: string;
  fallbackUrl?: string;
  maxItems?: number;
  maxAgeDays?: number;
  includeKeywords?: string[];
  excludeKeywords?: string[];
  stripTitleSuffix?: RegExp;
}

export { COMPLIANCE_BLOCK_PATTERNS, decodeXmlText };

export const FEED_SOURCES: FeedSourceConfig[] = FEED_SOURCES_CORE as FeedSourceConfig[];

export function parseFeedXml(
  xml: string,
  sourceConfig: Pick<
    FeedSourceConfig,
    | 'sourceId'
    | 'sourceName'
    | 'sourceCategory'
    | 'maxItems'
    | 'maxAgeDays'
    | 'includeKeywords'
    | 'excludeKeywords'
    | 'stripTitleSuffix'
  >,
  nowDate: Date = new Date(),
): FeedArticleItem[] {
  return parseFeedXmlCore(xml, sourceConfig, nowDate) as FeedArticleItem[];
}

export function dedupeFeedItems(items: FeedArticleItem[]): FeedArticleItem[] {
  return dedupeFeedItemsCore(items) as FeedArticleItem[];
}
