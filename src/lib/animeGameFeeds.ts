import { AnimeGameFeedItem } from '@/types/animeGame';
import {
  ANIME_GAME_BOT_USER_AGENT,
  ANIME_GAME_FEED_SOURCES as SOURCES_CORE,
  classifyAndDedupeAnimeGameItems as classifyCore,
  parseAnimeGameFeedXml as parseCore,
} from '@/lib/animeGameFeedsCore.mjs';

export interface AnimeGameFeedSourceConfig {
  sourceId: string;
  sourceName: string;
  sourceCategory: 'anime' | 'game' | 'mixed';
  url: string;
  maxItems?: number;
  maxAgeDays?: number;
  includeKeywords?: string[];
  excludeKeywords?: string[];
  stripTitleSuffix?: RegExp;
}

export { ANIME_GAME_BOT_USER_AGENT };

export const ANIME_GAME_FEED_SOURCES = SOURCES_CORE as AnimeGameFeedSourceConfig[];

export function parseAnimeGameFeedXml(
  xml: string,
  sourceConfig: AnimeGameFeedSourceConfig,
  nowDate: Date = new Date(),
): AnimeGameFeedItem[] {
  return parseCore(xml, sourceConfig, nowDate) as AnimeGameFeedItem[];
}

export function classifyAndDedupeAnimeGameItems(items: AnimeGameFeedItem[]): {
  animeItems: AnimeGameFeedItem[];
  gameItems: AnimeGameFeedItem[];
} {
  return classifyCore(items) as {
    animeItems: AnimeGameFeedItem[];
    gameItems: AnimeGameFeedItem[];
  };
}
