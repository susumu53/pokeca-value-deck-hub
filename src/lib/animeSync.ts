import {
  AniListAnimeItem,
  AniListNextSeasonItem,
  AnimeNiconicoEpisodeReaction,
  AnimeOfficialVideoEntry,
  AnimeSpotlightDossier,
  AnimeWorkItem,
  KitsuTrendingItem,
  NetflixTop10Entry,
  NiconicoVideoMetric,
  SyoboiBroadcastItem,
  YoutubePvCacheEntry,
} from '@/types/animeGame';
import {
  ANIME_BOT_USER_AGENT,
  cleanWikipediaSummary as cleanWikiCore,
  extractAnimeTitleFromVideoTitle as extractAnimeTitleCore,
  extractStoryPremiseFromWikiText as extractStoryPremiseCore,
  fetchWithRetryBackoff as fetchRetryCore,
  filterNetflixJapanRows as filterJpCore,
  isFreeOfficialAnimePvCandidate as isFreePvCore,
  mapKitsuCategoriesToJapanese as mapKitsuCatsCore,
  mergeSpotlightDossier as mergeSpotlightDossierCore,
  parseAniListBatchPayload as parseAniListBatchCore,
  parseAniListDeepDossierPayload as parseAniListDeepDossierCore,
  parseAniListNewsTopicMediaMatch as parseAniListNewsTopicMediaMatchCore,
  parseAniListNextSeasonPayload as parseAniListNextSeasonCore,
  parseAnimeYoutubePvRss as parseAnimeYtRssCore,
  parseKitsuTrending as parseKitsuCore,
  parseKitsuWorkSearch as parseKitsuWorkSearchCore,
  parseMediaWikiExtractPayload as parseMediaWikiExtractCore,
  parseNetflixTsv as parseNetflixCore,
  parseNiconicoSnapshot as parseNicoCore,
  parseNiconicoWorkReaction as parseNicoWorkReactionCore,
  parseSyoboiRssJson as parseSyoboiCore,
  parseWikipediaSpotlightSections as parseWikiSpotlightCore,
  parseWikipediaSummaryPayload as parseWikiSummaryCore,
  purgeExpiredYoutubeCache as purgeYtCore,
  resolveCurrentAniListSeason as resolveAniListSeasonCore,
  resolveCurrentAnnictSeason as resolveSeasonCore,
  resolveNextAniListSeason as resolveNextAniListSeasonCore,
  runSerialWithDelay as runSerialCore,
  sanitizeAnnictWorks as sanitizeAnnictCore,
  scoreAnimeYoutubePvEntry as scorePvCore,
  selectSpotlightDossierTargets as selectSpotlightDossierTargetsCore,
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
    method?: string;
    body?: string;
    headers?: Record<string, string>;
    timeoutMs?: number;
    maxRetries?: number;
    baseDelayMs?: number;
  },
): Promise<Response> {
  return fetchRetryCore(
    url,
    options as Parameters<typeof fetchRetryCore>[1],
  ) as Promise<Response>;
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

export function parseNiconicoWorkReaction(
  payload: unknown,
  targetTitle: string,
  maxItems = 3,
): AnimeNiconicoEpisodeReaction[] {
  return parseNicoWorkReactionCore(
    payload,
    targetTitle,
    maxItems,
  ) as AnimeNiconicoEpisodeReaction[];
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

export function isFreeOfficialAnimePvCandidate(
  videoTitle: string,
  channelTitle = '',
): boolean {
  return isFreePvCore(videoTitle, channelTitle) as boolean;
}

export function scoreAnimeYoutubePvEntry(entry: Partial<YoutubePvCacheEntry>): number {
  return scorePvCore(entry) as number;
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

export function mapKitsuCategoriesToJapanese(categories: unknown[], maxCount = 4): string[] {
  return mapKitsuCatsCore(categories, maxCount) as string[];
}

export function cleanWikipediaSummary(extract: string, maxChars = 150): string | null {
  return cleanWikiCore(extract, maxChars) as string | null;
}

export function parseWikipediaSummaryPayload(
  payload: unknown,
): { jaSummary: string; wikipediaUrl: string | null } | null {
  return parseWikiSummaryCore(payload) as { jaSummary: string; wikipediaUrl: string | null } | null;
}

export function extractStoryPremiseFromWikiText(
  fullExtract: string,
  maxChars = 180,
): string | null {
  return extractStoryPremiseCore(fullExtract, maxChars) as string | null;
}

export function parseMediaWikiExtractPayload(
  payload: unknown,
): { jaSummary: string; wikipediaUrl: string | null } | null {
  return parseMediaWikiExtractCore(payload) as {
    jaSummary: string;
    wikipediaUrl: string | null;
  } | null;
}

export function parseKitsuWorkSearch(
  payload: unknown,
  targetTitle = '',
): {
  title: string;
  genres: string[];
  episodeCount: number | null;
  status: string | null;
  startDate: string | null;
  subtype: string | null;
  averageRating: number | null;
  youtubeVideoId?: string | null;
} | null {
  return parseKitsuWorkSearchCore(payload, targetTitle) as {
    title: string;
    genres: string[];
    episodeCount: number | null;
    status: string | null;
    startDate: string | null;
    subtype: string | null;
    averageRating: number | null;
    youtubeVideoId?: string | null;
  } | null;
}

export function resolveCurrentAniListSeason(
  now: Date = new Date(),
): { season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL'; seasonYear: number } {
  return resolveAniListSeasonCore(now) as {
    season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';
    seasonYear: number;
  };
}

export function parseAniListBatchPayload(
  payload: unknown,
  maxItems = 95,
): AniListAnimeItem[] {
  return parseAniListBatchCore(payload, maxItems) as AniListAnimeItem[];
}

export function resolveNextAniListSeason(
  now: Date = new Date(),
): {
  season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';
  seasonYear: number;
  labelJa: string;
} {
  return resolveNextAniListSeasonCore(now) as {
    season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';
    seasonYear: number;
    labelJa: string;
  };
}

export function parseAniListNextSeasonPayload(
  payload: unknown,
  maxItems = 15,
): AniListNextSeasonItem[] {
  return parseAniListNextSeasonCore(payload, maxItems) as AniListNextSeasonItem[];
}

export function parseAniListNewsTopicMediaMatch(
  payload: unknown,
  searchKeyword: string,
): {
  matchedNativeTitle: string;
  trailerYoutubeId: string | null;
  officialSiteUrl: string | null;
  netflixUrl: string | null;
} | null {
  return parseAniListNewsTopicMediaMatchCore(payload, searchKeyword) as {
    matchedNativeTitle: string;
    trailerYoutubeId: string | null;
    officialSiteUrl: string | null;
    netflixUrl: string | null;
  } | null;
}

export function parseWikipediaSpotlightSections(
  mainExtract: string,
  animeSubExtract = '',
): {
  storyPremise: string | null;
  styleAndBackground: string | null;
  characters: Array<{
    name: string;
    reading?: string;
    voiceActor: string | null;
    description: string | null;
  }>;
  themeSongs: Array<{ type: 'OP' | 'ED' | '挿入歌' | '主題歌'; title: string; artist: string }>;
  glossaryTerms: Array<{ term: string; reading?: string; description: string }>;
  productionNotesRaw: string | null;
  sourceBibliographySummary: string | null;
} {
  return parseWikiSpotlightCore(mainExtract, animeSubExtract) as {
    storyPremise: string | null;
    styleAndBackground: string | null;
    characters: Array<{
      name: string;
      reading?: string;
      voiceActor: string | null;
      description: string | null;
    }>;
    themeSongs: Array<{ type: 'OP' | 'ED' | '挿入歌' | '主題歌'; title: string; artist: string }>;
    glossaryTerms: Array<{ term: string; reading?: string; description: string }>;
    productionNotesRaw: string | null;
    sourceBibliographySummary: string | null;
  };
}

export function parseAniListDeepDossierPayload(
  payload: unknown,
):
  | (Omit<
      AnimeSpotlightDossier,
      | 'storyPremise'
      | 'styleAndBackground'
      | 'themeSongs'
      | 'officialVideos'
      | 'glossaryTerms'
      | 'productionNotesRaw'
      | 'sourceBibliographySummary'
      | 'fetchedAt'
    > & {
      candidateTrailers?: Array<{ videoId: string; seasonLabel: string | null }>;
    })
  | null {
  return parseAniListDeepDossierCore(payload) as
    | (Omit<
        AnimeSpotlightDossier,
        | 'storyPremise'
        | 'styleAndBackground'
        | 'themeSongs'
        | 'officialVideos'
        | 'glossaryTerms'
        | 'productionNotesRaw'
        | 'sourceBibliographySummary'
        | 'fetchedAt'
      > & {
        candidateTrailers?: Array<{ videoId: string; seasonLabel: string | null }>;
      })
    | null;
}

export function mergeSpotlightDossier(
  wikiParsed: ReturnType<typeof parseWikipediaSpotlightSections> | null,
  anilistParsed: ReturnType<typeof parseAniListDeepDossierPayload> | null,
  fetchedAtIso: string,
  niconicoTopEpisodes: AnimeNiconicoEpisodeReaction[] = [],
  officialVideos: AnimeOfficialVideoEntry[] = [],
): AnimeSpotlightDossier {
  return mergeSpotlightDossierCore(
    wikiParsed,
    anilistParsed,
    fetchedAtIso,
    niconicoTopEpisodes,
    officialVideos,
  ) as AnimeSpotlightDossier;
}

export function selectSpotlightDossierTargets<
  T extends { title: string; dossier?: Partial<AnimeSpotlightDossier> | null },
>(
  profiles: T[],
  options?: {
    publishedSpotlightKeys?: Set<string>;
    annictKeys?: Set<string>;
    anilistKeys?: Set<string>;
    niconicoTitles?: string[];
    nowMs?: number;
    ttlMs?: number;
    forceRefresh?: boolean;
    maxBatch?: number;
    maxPoolSize?: number;
  },
): { selected: T[]; freshCount: number; totalProfiles: number } {
  return selectSpotlightDossierTargetsCore(profiles, options) as {
    selected: T[];
    freshCount: number;
    totalProfiles: number;
  };
}
