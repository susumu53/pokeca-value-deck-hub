import { TwitchClipSummary, TwitchGameAggregate, YoutubeStreamerVideoItem } from '@/types/animeGame';
import {
  aggregateTwitchStreamsAnonymously as aggregateCore,
  isNonGameYoutubeEntry as isNonGameCore,
  parseYoutubeChannelRssXml as parseRssCore,
  purgeExpiredYoutubeStreamerItems as purgeCore,
  sanitizeTwitchClips as sanitizeClipsCore,
} from '@/lib/gameStreamerSyncCore.mjs';

export function aggregateTwitchStreamsAnonymously(
  rawStreams: unknown[],
  prevContinuityHistory: Record<string, string[]> = {},
  dateJst?: string,
  limit = 25,
): { topGames: TwitchGameAggregate[]; gameContinuityHistory: Record<string, string[]> } {
  return aggregateCore(rawStreams, prevContinuityHistory, dateJst, limit) as {
    topGames: TwitchGameAggregate[];
    gameContinuityHistory: Record<string, string[]>;
  };
}

export function sanitizeTwitchClips(rawClips: unknown[], limit = 15): TwitchClipSummary[] {
  return sanitizeClipsCore(rawClips, limit) as TwitchClipSummary[];
}

export function parseYoutubeChannelRssXml(
  xml: string,
  meta: { channelId: string; displayName: string; fetchedAt: string; maxItems?: number },
): YoutubeStreamerVideoItem[] {
  return parseRssCore(xml, meta) as YoutubeStreamerVideoItem[];
}

export function isNonGameYoutubeEntry(
  title: string,
  url: string,
  matchedGame: unknown,
): boolean {
  return Boolean(isNonGameCore(title, url, matchedGame));
}

export function purgeExpiredYoutubeStreamerItems(
  items: YoutubeStreamerVideoItem[],
  nowMs: number = Date.now(),
  maxAgeDays = 30,
): YoutubeStreamerVideoItem[] {
  return purgeCore(items, nowMs, maxAgeDays) as YoutubeStreamerVideoItem[];
}
