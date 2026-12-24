import {
  SteamAppDetailSummary,
  SteamFeaturedItem,
  SteamMostPlayedEntry,
  SteamReviewHistogramSummary,
} from '@/types/animeGame';
import {
  normalizeSteamPriceYen as normalizeCore,
  parseSteamAppDetail as parseDetailCore,
  parseSteamFeaturedCategories as parseFeaturedCore,
  parseSteamMostPlayed as parseMostPlayedCore,
  parseSteamReviewHistogram as parseHistogramCore,
} from '@/lib/steamParserCore.mjs';

export function normalizeSteamPriceYen(rawPrice: number | null | undefined): number {
  return normalizeCore(rawPrice) as number;
}

export function parseSteamFeaturedCategories(payload: unknown): {
  specials: SteamFeaturedItem[];
  topSellers: SteamFeaturedItem[];
  newReleases: SteamFeaturedItem[];
  comingSoon: SteamFeaturedItem[];
} {
  return parseFeaturedCore(payload) as {
    specials: SteamFeaturedItem[];
    topSellers: SteamFeaturedItem[];
    newReleases: SteamFeaturedItem[];
    comingSoon: SteamFeaturedItem[];
  };
}

export function parseSteamMostPlayed(payload: unknown, limit = 30): SteamMostPlayedEntry[] {
  return parseMostPlayedCore(payload, limit) as SteamMostPlayedEntry[];
}

export function parseSteamReviewHistogram(payload: unknown): SteamReviewHistogramSummary | null {
  return parseHistogramCore(payload) as SteamReviewHistogramSummary | null;
}

export function parseSteamAppDetail(
  appId: number,
  rawPayload: unknown,
  currentPlayers: number | null = null,
  reviews: SteamReviewHistogramSummary | null = null,
): SteamAppDetailSummary | null {
  return (parseDetailCore as (
    id: number,
    payload: unknown,
    ccu: number | null,
    rev: SteamReviewHistogramSummary | null,
  ) => SteamAppDetailSummary | null)(appId, rawPayload, currentPlayers, reviews);
}
