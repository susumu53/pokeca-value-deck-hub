import {
  AnimeWorkItem,
  KitsuTrendingItem,
  NetflixTop10Entry,
  NiconicoVideoMetric,
  SyoboiBroadcastItem,
  YoutubePvCacheEntry,
} from '@/types/animeGame';
import {
  ANIME_BOT_USER_AGENT,
  extractAnimeTitleFromVideoTitle as extractAnimeTitleCore,
  fetchWithRetryBackoff as fetchRetryCore,
  filterNetflixJapanRows as filterJpCore,
  parseAnimeYoutubePvRss as parseAnimeYtRssCore,
  parseKitsuTrending as parseKitsuCore,
  parseNetflixTsv as parseNetflixCore,
  parseNiconicoSnapshot as parseNicoCore,
  parseSyoboiRssJson as parseSyoboiCore,
  purgeExpiredYoutubeCache as purgeYtCore,
  resolveCurrentAnnictSeason as resolveSeasonCore,
  runSerialWithDelay as runSerialCore,
  sanitizeAnnictWorks as sanitizeAnnictCore,
} from '@/lib/animeSyncCore.mjs';

export { ANIME_BOT_USER_AGENT };

export function runSerialWithDelay<T>(
  tasks: Array<() => Promise<T>>,
  minDelayMs = 1200,
  sleepImpl?: (ms: number) => Promise<void>,
): Promise<T[]> {
  return runSerialCore(tasks, minDelayMs, sleepImpl) as Promise<T[]>;
}

export function fetchWithRetryBackoff(
  url: string,
  options?: {
    fetchImpl?: typeof fetch;
    sleepImpl?: (ms: number) => Promise<void>;
    headers?: Record<string, string>;
    timeoutMs?: number;
    maxRetries?: number;
    baseDelayMs?: number;
  },
): Promise<Response> {
  return fetchRetryCore(url, options) as Promise<Response>;
}

export function sanitizeAnnictWorks(rawWorks: unknown[]): AnimeWorkItem[] {
  return sanitizeAnnictCore(rawWorks) as AnimeWorkItem[];
}

export function parseNetflixTsv(
  tsvText: string,
  maxEntries = 20,
): { latestWeek: string | null; entries: NetflixTop10Entry[] } {
  return parseNetflixCore(tsvText, maxEntries) as {
    latestWeek: string | null;
    entries: NetflixTop10Entry[];
  };
}

export function filterNetflixJapanRows(
  tsvText: string,
  maxEntries = 20,
): { latestWeek: string | null; entries: NetflixTop10Entry[] } {
  return filterJpCore(tsvText, maxEntries) as {
    latestWeek: string | null;
    entries: NetflixTop10Entry[];
  };
}

export function parseSyoboiRssJson(payload: unknown, maxItems = 40): SyoboiBroadcastItem[] {
  return parseSyoboiCore(payload, maxItems) as SyoboiBroadcastItem[];
}

export function parseNiconicoSnapshot(payload: unknown, maxItems = 15): NiconicoVideoMetric[] {
  return parseNicoCore(payload, maxItems) as NiconicoVideoMetric[];
}

export function parseKitsuTrending(payload: unknown, maxItems = 15): KitsuTrendingItem[] {
  return parseKitsuCore(payload, maxItems) as KitsuTrendingItem[];
}

export function purgeExpiredYoutubeCache<T extends Pick<YoutubePvCacheEntry, 'fetchedAt'>>(
  entries: T[],
  nowMs: number = Date.now(),
  maxAgeDays = 30,
): T[] {
  return purgeYtCore(entries, nowMs, maxAgeDays) as T[];
}

export function resolveCurrentAnnictSeason(now: Date = new Date()): string {
  return resolveSeasonCore(now) as string;
}

export function extractAnimeTitleFromVideoTitle(videoTitle: string): string | undefined {
  return extractAnimeTitleCore(videoTitle) as string | undefined;
}

export function parseAnimeYoutubePvRss(
  xmlText: string,
  fallbackChannelName = '公式チャンネル',
  fetchedAtIso: string = new Date().toISOString(),
  maxEntries = 8,
): YoutubePvCacheEntry[] {
  return parseAnimeYtRssCore(
    xmlText,
    fallbackChannelName,
    fetchedAtIso,
    maxEntries,
  ) as YoutubePvCacheEntry[];
}
