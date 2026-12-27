import { ContentDomain } from '@/types/animeGame';

export type PublishSlot = 'morning' | 'evening' | 'auto';

export type PokecaLegacyArticleType =
  | 'high-value-ranking'
  | 'spread-exit'
  | 'grading-spread'
  | 'catalyst-watchlist'
  | 'deck-cost-analysis'
  | 'card-valuation'
  | 'asset-history'
  | 'daily-market'
  | 'exit-strategy'
  | 'intel-digest'
  | 'deck-guide'
  | 'high-value-report';

export type AnimeGameArticleType =
  | 'anime-work-spotlight'
  | 'anime-strongest-character'
  | 'anime-strongest-ranking'
  | 'anime-strongest-matchup'
  | 'anime-beauty-character'
  | 'anime-beauty-ranking'
  | 'anime-morning-digest'
  | 'anime-composite-ranking'
  | 'anime-vod-broadcast-guide'
  | 'upcoming-anime-watchlist'
  | 'anime-niconico-netflix-trend'
  | 'game-streamer-popular'
  | 'game-hidden-gems-and-sales'
  | 'game-want-to-play-radar'
  | 'game-streamer-buzz-digest'
  | 'weekly-anime-game-wrapup';

export type PokecaWrapperArticleType =
  | 'game-pokeca-market'
  | 'game-pokeca-deck'
  | 'game-pokeca-spotlight';

export type BlogArticleType =
  | PokecaLegacyArticleType
  | AnimeGameArticleType
  | PokecaWrapperArticleType;

export interface ArticleComplianceResult {
  valid: boolean;
  errors: string[];
}

export interface GeneratedArticle {
  articleType: BlogArticleType;
  asOfDateJst: string;
  dedupeKey: string;
  title: string;
  categoryName: string;
  keywords: string[];
  htmlBody: string;
  generatedBy: 'gemini' | 'rule-based';
  model?: string;
  slot?: 'morning' | 'evening';
  domain?: ContentDomain;
  targetCardId?: string;
  targetHistoryId?: string;
  targetDeckSlug?: string;
  targetAnimeKey?: string;
  eyecatchUrl?: string | null;
  eyecatchSource?:
    | 'featured-anime'
    | 'featured-game'
    | 'custom'
    | 'fallback-illustration'
    | 'none';
  compliance: ArticleComplianceResult;
}

export interface EditorialItemReview {
  summary: string;
  whyHot: string;
  recommendedFor: string;
}

export interface EditorialFeaturedItemInput {
  key: string;
  title: string;
  meta: string;
  description?: string;
  genres?: string[];
  tags?: string[];
  episodeInfo?: string;
  latestEpisode?: string;
  broadcastInfo?: string;
}

export interface EditorialCommentary {
  leadParagraph: string;
  analystInsight: string;
  riskNote: string;
  itemReviews?: Record<string, EditorialItemReview>;
  spotlightPoints?: string[];
  generatedBy: 'gemini' | 'rule-based';
  model?: string;
}

export interface EditorialContext {
  articleType: BlogArticleType;
  asOfDateJst: string;
  headline: string;
  metricsSummary: Record<string, string | number | null>;
  highlights: string[];
  riskFactors: string[];
  domain?: ContentDomain;
  featuredItems?: EditorialFeaturedItemInput[];
  newsHeadlines?: string[];
  streamerTopics?: string[];
}

export interface SpotlightDeepPoint {
  heading: string;
  body: string;
}

export interface SpotlightViewerAnalysis {
  overallVerdict: string;
  praisedPoints: string[];
  divisiveOrCautionPoints: string[];
}

export interface SpotlightWorldKeyword {
  term: string;
  description: string;
}

export interface SpotlightSourceGuide {
  continuationHint: string;
  versionDifferences: string;
}

export interface SpotlightDeepDiveCommentary {
  leadParagraph: string;
  storyOverview: string;
  deepPoints: SpotlightDeepPoint[];
  characterFocus: string;
  watchingGuide: string;
  recommendedAudience: string;
  viewerReceptionAnalysis: SpotlightViewerAnalysis;
  worldKeywords: SpotlightWorldKeyword[];
  productionHighlights: string[];
  sourceGuide: SpotlightSourceGuide;
  episodeHighlights?: Record<string, string>;
  recommendationReasons?: Record<string, string>;
  characterBlurbs?: Record<string, string>;
  analystInsight: string;
  riskNote: string;
  generatedBy: 'gemini' | 'rule-based';
  model?: string;
}

export interface AnimeNewsDigestTopicCommentary {
  topicKey: string;
  headline: string;
  whatHappened: string;
  whyItMatters: string;
}

export interface AnimeNewsDigestCommentary {
  leadParagraph: string;
  topics: AnimeNewsDigestTopicCommentary[];
  pvNotes: Record<string, string>;
  nextSeasonNotes: Record<string, string>;
  analystInsight: string;
  riskNote: string;
  generatedBy: 'gemini' | 'rule-based';
  model?: string;
}
