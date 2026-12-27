export type ContentDomain = 'pokeca' | 'anime' | 'game' | 'cross';

export interface AnimeGameFeedItem {
  sourceId: string;
  sourceName: string;
  sourceCategory: 'anime' | 'game' | 'mixed';
  title: string;
  link: string;
  publishedAt: string;
  category?: string;
  summary?: string;
}

export interface AnimeGameFeedSourceStatus {
  sourceId: string;
  sourceName: string;
  sourceCategory: 'anime' | 'game' | 'mixed';
  ok: boolean;
  itemCount: number;
  error?: string;
}

export interface AnimeGameFeedsSnapshot {
  fetchedAt: string;
  sourceCount: number;
  statuses: AnimeGameFeedSourceStatus[];
  animeItems: AnimeGameFeedItem[];
  gameItems: AnimeGameFeedItem[];
}

export interface AnimeWorkItem {
  id: number;
  title: string;
  titleKana?: string;
  seasonName?: string;
  seasonNameText?: string;
  mediaText?: string;
  watchersCount: number;
  episodesCount?: number | null;
  officialSiteUrl?: string | null;
}

export interface SyoboiBroadcastItem {
  title: string;
  subTitle?: string;
  channelName: string;
  startAtIso: string;
  endAtIso?: string;
  episodeNumber?: string;
  flagLabel?: string;
  url?: string;
}

export interface NetflixTop10Entry {
  scope: 'global' | 'japan';
  week: string;
  category: string;
  weeklyRank: number;
  showTitle: string;
  seasonTitle?: string;
  weeklyHoursViewed?: number | null;
  weeklyViews?: number | null;
  cumulativeWeeksInTop10: number;
}

export interface NiconicoVideoMetric {
  contentId: string;
  title: string;
  viewCounter: number;
  commentCounter: number;
  mylistCounter: number;
  commentRatioPct: number;
  startTime: string;
  url: string;
}

export interface AniListAnimeItem {
  id: number;
  nativeTitle: string;
  romajiTitle?: string;
  englishTitle?: string;
  averageScore: number | null;
  popularity: number;
  trending: number;
  episodes?: number | null;
  format?: string;
  status?: string;
  season?: string;
  seasonYear?: number | null;
  officialSiteUrl?: string | null;
  studioName?: string | null;
  trailerYoutubeId?: string | null;
}

export interface AnimeOfficialTrailer {
  videoId: string;
  title: string;
  channelName: string;
  verifiedAt: string;
}

export interface AnimeCharacterEntry {
  name: string;
  reading?: string;
  voiceActor?: string | null;
  role?: 'MAIN' | 'SUPPORTING';
  description?: string | null;
}

export interface AnimeThemeSongEntry {
  type: 'OP' | 'ED' | '挿入歌' | '主題歌';
  title: string;
  artist?: string | null;
}

export interface AnimeRelationEntry {
  relationType: string;
  title: string;
  format?: string;
  seasonYear?: number | null;
  episodes?: number | null;
}

export interface AnimeViewerTagEntry {
  label: string;
  agreementPct: number;
}

export interface AnimeNiconicoEpisodeReaction {
  contentId: string;
  episodeLabel: string;
  viewCounter: number;
  commentCounter: number;
  likeCounter: number;
  commentRatioPct: number;
  watchUrl: string;
}

export interface AnimeViewerReception {
  averageScore: number | null;
  scoredVotersCount: number;
  favouritesCount: number | null;
  popularityCount: number | null;
  tier90To100Pct: number | null;
  tier80sPct: number | null;
  tier70sPct: number | null;
  tier60OrBelowPct: number | null;
  activeViewersCount: number;
  completedCount: number;
  watchingCount: number;
  planningCount: number;
  droppedCount: number;
  completionOrContinuePct: number | null;
  dropRatePct: number | null;
  viewerTags: AnimeViewerTagEntry[];
  notableRankings: string[];
  niconicoTopEpisodes: AnimeNiconicoEpisodeReaction[];
}

export interface AnimeOfficialVideoEntry {
  videoId: string;
  title: string;
  channelName?: string | null;
  seasonLabel?: string | null;
}

export interface AnimeGlossaryTermEntry {
  term: string;
  reading?: string;
  description: string;
}

export interface AnimeFanRecommendationEntry {
  title: string;
  votes: number;
  averageScore: number | null;
  seasonYear: number | null;
  format?: string | null;
}

export interface AnimeSpotlightDossier {
  storyPremise?: string | null;
  styleAndBackground?: string | null;
  sourceMaterialLabel?: string | null;
  studios: string[];
  mainStaff: string[];
  characters: AnimeCharacterEntry[];
  themeSongs: AnimeThemeSongEntry[];
  seriesRelations: AnimeRelationEntry[];
  officialSiteUrl?: string | null;
  netflixUrl?: string | null;
  durationMinutes?: number | null;
  viewerReception?: AnimeViewerReception | null;
  officialVideos?: AnimeOfficialVideoEntry[];
  glossaryTerms?: AnimeGlossaryTermEntry[];
  productionNotesRaw?: string | null;
  sourceBibliographySummary?: string | null;
  fanRecommendations?: AnimeFanRecommendationEntry[];
  fetchedAt: string;
}

export interface KitsuTrendingItem {
  id: string;
  canonicalTitle: string;
  japaneseTitle?: string;
  averageRating?: number | null;
  userCount?: number | null;
  subtype?: string;
  slug?: string;
}

export interface AniListNextSeasonItem {
  id: number;
  nativeTitle: string;
  popularity: number;
  favourites: number;
  format?: string;
  episodes?: number | null;
  sourceLabel?: string | null;
  genres: string[];
  startDateLabel?: string | null;
  studioName?: string | null;
  officialSiteUrl?: string | null;
  trailerYoutubeId?: string | null;
  verifiedTrailer?: AnimeOfficialTrailer | null;
  hasPrequel?: boolean;
}

export interface AnimeNewsTopicMediaEntry {
  keyword: string;
  matchedNativeTitle?: string | null;
  videoId?: string | null;
  videoTitle?: string | null;
  channelName?: string | null;
  officialSiteUrl?: string | null;
  netflixUrl?: string | null;
  fetchedAt: string;
}

export interface YoutubePvCacheEntry {
  videoId: string;
  title: string;
  channelTitle: string;
  viewCount?: number | null;
  publishedAt: string;
  fetchedAt: string;
  matchedTitle?: string;
  oembedVerified?: boolean;
}

export interface AnimeWorkProfile {
  workKey: string;
  title: string;
  jaSummary?: string | null;
  genres: string[];
  episodeCount?: number | null;
  status?: string | null; // 'current' | 'finished' | 'upcoming' | null
  startDate?: string | null;
  subtype?: string | null; // 'TV' | 'ONA' | 'movie' | ...
  averageRating?: number | null;
  wikipediaUrl?: string | null;
  youtubeVideoId?: string | null;
  officialTrailer?: AnimeOfficialTrailer | null;
  dossier?: AnimeSpotlightDossier | null;
  fetchedAt: string;
}

export interface AnimeSourcesSnapshot {
  fetchedAt: string;
  annict: {
    status: 'ok' | 'skipped-no-token' | 'error';
    season?: string;
    works: AnimeWorkItem[];
    error?: string;
  };
  syoboi: {
    status: 'ok' | 'cached' | 'error';
    fetchedAt?: string;
    todayTomorrow: SyoboiBroadcastItem[];
    highlights7Days: SyoboiBroadcastItem[];
    error?: string;
  };
  netflix: {
    status: 'ok' | 'partial' | 'cached' | 'error';
    latestWeek?: string;
    japanTop10: NetflixTop10Entry[];
    globalNonEnglishTop10: NetflixTop10Entry[];
    error?: string;
  };
  niconico: {
    status: 'ok' | 'cached' | 'error';
    byViews: NiconicoVideoMetric[];
    byComments: NiconicoVideoMetric[];
    error?: string;
  };
  kitsu: {
    status: 'ok' | 'cached' | 'error';
    trending: KitsuTrendingItem[];
    error?: string;
  };
  anilist?: {
    status: 'ok' | 'skipped-disabled' | 'cached' | 'error';
    season?: string;
    seasonYear?: number;
    works: AniListAnimeItem[];
    nextSeason?: string;
    nextSeasonYear?: number;
    nextSeasonWorks?: AniListNextSeasonItem[];
    error?: string;
  };
  youtubePvCache: {
    status: 'ok' | 'skipped-no-key' | 'error';
    entries: YoutubePvCacheEntry[];
    error?: string;
  };
  workProfiles?: Record<string, AnimeWorkProfile>;
  newsTopicMedia?: Record<string, AnimeNewsTopicMediaEntry>;
}

export interface AnimeRankingEntry {
  rank: number;
  normalizedTitle: string;
  displayTitle: string;
  compositeScore: number;
  bayesianScore: number | null;
  watchersCount: number | null;
  netflixRank: number | null;
  netflixWeeks: number | null;
  niconicoViews: number | null;
  niconicoComments: number | null;
  rssMentions: number;
  anilistPopularity?: number | null;
  anilistScore?: number | null;
  anilistTrending?: number | null;
  syoboiChannels?: number;
  syoboiChannelSample?: string | null;
  youtubePvViews?: number | null;
  officialSiteUrl: string | null;
  mediaText?: string;
  sourceBadges: string[];
  breakdown: Record<string, number>;
}

export interface AnimeRankingResult {
  asOfDateJst: string;
  activeSources: Array<'annict' | 'netflix' | 'niconico' | 'anilist' | 'rss'>;
  appliedWeights: Record<string, number>;
  fallbackNote: string | null;
  entries: AnimeRankingEntry[];
}

export interface StreamerChannelConfig {
  channelId: string;
  displayName: string;
  platform: 'youtube';
  genreTag: string;
  enabled: boolean;
}

export interface TwitchGameAggregate {
  gameId: string;
  gameName: string;
  channelCount: number;
  totalViewers: number;
  medianViewers: number;
  maxSingleChannelShare: number;
  continuityDays7d: number;
}

export interface TwitchClipSummary {
  clipId: string;
  gameId: string;
  gameName: string;
  title: string;
  viewCount: number;
  url: string;
  embedUrl: string;
  createdAt: string;
}

export interface GameTitleMatch {
  canonicalTitle: string;
  matchedKeyword: string;
  steamAppId?: number;
  confidence: 'high' | 'medium';
}

export interface YoutubeStreamerVideoItem {
  videoId: string;
  channelId: string;
  channelName: string;
  title: string;
  publishedAt: string;
  fetchedAt: string;
  url: string;
  concurrentViewers?: number | null;
  viewCount?: number | null;
  matchedGame: GameTitleMatch | null;
}

export interface GameStreamersSnapshot {
  fetchedAt: string;
  twitch: {
    status: 'ok' | 'skipped-no-credentials' | 'cached' | 'error';
    language: string;
    topGames: TwitchGameAggregate[];
    clips: TwitchClipSummary[];
    gameContinuityHistory: Record<string, string[]>;
    error?: string;
  };
  youtubeStandalone: {
    status: 'ok' | 'partial' | 'cached' | 'error';
    enrichedWithApi: boolean;
    items: YoutubeStreamerVideoItem[];
    error?: string;
  };
  niconicoGameVideos: {
    status: 'ok' | 'cached' | 'error';
    byViews: NiconicoVideoMetric[];
    byComments: NiconicoVideoMetric[];
    error?: string;
  };
}

export interface SteamFeaturedItem {
  appId: number;
  name: string;
  originalPriceYen: number;
  finalPriceYen: number;
  discountPercent: number;
  isFree: boolean;
  storeUrl: string;
  smallCapsuleImage?: string;
  largeCapsuleImage?: string;
  category: 'specials' | 'top_sellers' | 'new_releases' | 'coming_soon';
}

export interface SteamMostPlayedEntry {
  rank: number;
  appId: number;
  lastWeekRank: number | null;
  peakInGame: number;
}

export interface SteamReviewHistogramSummary {
  totalUp: number;
  totalDown: number;
  totalReviews: number;
  positiveRatioPct: number;
  recentUp: number;
  recentDown: number;
  recentPositiveRatioPct: number | null;
}

export interface SteamAppDetailSummary {
  appId: number;
  name: string;
  releaseDate: string;
  comingSoon: boolean;
  isFree: boolean;
  priceYen: number;
  discountPercent: number;
  hasDemo: boolean;
  genres: string[];
  metacriticScore: number | null;
  shortDescription: string;
  currentPlayers: number | null;
  reviews: SteamReviewHistogramSummary | null;
  headerImage?: string;
  storeUrl: string;
}

export interface SteamStoreSnapshot {
  fetchedAt: string;
  status: 'ok' | 'partial' | 'cached' | 'error';
  specials: SteamFeaturedItem[];
  topSellers: SteamFeaturedItem[];
  newReleases: SteamFeaturedItem[];
  comingSoon: SteamFeaturedItem[];
  mostPlayed: SteamMostPlayedEntry[];
  appDetails: SteamAppDetailSummary[];
  error?: string;
}

export type PlayVsWatchLabel =
  | '国内売上上位'
  | '見る専人気'
  | '実プレイ強'
  | '配信＆プレイ両人気'
  | '話題上昇中';

export interface GameDiscoveryItem {
  title: string;
  steamAppId: number | null;
  storeUrl: string | null;
  capsuleImage?: string | null;
  score: number;
  playVsWatchLabel: PlayVsWatchLabel;
  isHiddenGem: boolean;
  twitchChannels: number | null;
  twitchTotalViewers: number | null;
  twitchMedianViewers: number | null;
  twitchContinuityDays: number | null;
  twitchClipViews: number | null;
  steamRank: number | null;
  steamJpTopSellerRank?: number | null;
  steamCurrentPlayers: number | null;
  steamPriceYen: number | null;
  steamDiscountPercent: number | null;
  steamHasDemo: boolean;
  steamComingSoon: boolean;
  steamPositiveRatioPct: number | null;
  steamTotalReviews: number | null;
  steamRecentUp: number | null;
  rssMentions: number;
  genres: string[];
  shortDescription?: string | null;
  notes: string[];
}

export interface MediaCommerceItem {
  id: string;
  pillar: 'anime' | 'game';
  badge: string;
  query: string;
  title: string;
  priceYen: number;
  shopName: string;
  imageUrl: string;
  yahooUrl: string;
  amazonKeyword: string;
  workTitle?: string;
  workKey?: string;
}

export interface MediaCommerceSnapshot {
  fetchedAt: string;
  status: 'ok' | 'partial' | 'skipped-no-appid' | 'error';
  animeItems: MediaCommerceItem[];
  gameItems: MediaCommerceItem[];
  workGalleries?: Record<string, MediaCommerceItem[]>;
  error?: string;
}

export interface GameDiscoveryResult {
  asOfDateJst: string;
  twitchActive: boolean;
  popularGames: GameDiscoveryItem[];
  wantToPlayGames: GameDiscoveryItem[];
  hiddenGemsAndInteresting: GameDiscoveryItem[];
  saleHighlights: SteamFeaturedItem[];
  /** YouTube standalone items — NEVER aggregated into cross-owner or cross-platform scores */
  youtubeStandaloneHighlights: YoutubeStreamerVideoItem[];
}
