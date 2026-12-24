import {
  AnimeGameFeedsSnapshot,
  AnimeRankingEntry,
  AnimeRankingResult,
  AnimeSourcesSnapshot,
} from '@/types/animeGame';

export function computeBayesianWeightedRank(
  score: number,
  votes: number,
  globalMean: number,
  minVotes = 50,
): number {
  const safeVotes = Math.max(0, votes);
  const denom = safeVotes + Math.max(0, minVotes);
  if (denom === 0) return globalMean;
  return (safeVotes / denom) * score + (minVotes / denom) * globalMean;
}

export function computeZScores(values: number[]): number[] {
  if (values.length === 0) return [];
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const std = Math.sqrt(variance);
  if (std === 0 || !Number.isFinite(std)) {
    return values.map(() => 0);
  }
  return values.map((v) => (v - mean) / std);
}

export function normalizeAnimeTitle(title: string): string {
  return title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/^(?:tv|劇場版|映画)?\s*アニメ\s*/i, '')
    .replace(/(?:第\s*\d+\s*期|season\s*\d+|\d+期|part\s*\d+)/gi, '')
    .replace(/[\s\u3000【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_~〜]/g, '')
    .trim();
}

const DEFAULT_WEIGHTS: Record<'annict' | 'netflix' | 'niconico' | 'rss', number> = {
  annict: 0.3,
  netflix: 0.25,
  niconico: 0.25,
  rss: 0.2,
};

interface CandidateAccumulator {
  normalizedTitle: string;
  displayTitle: string;
  watchersCount: number | null;
  netflixRank: number | null;
  netflixWeeks: number | null;
  niconicoViews: number | null;
  niconicoComments: number | null;
  rssMentions: number;
  officialSiteUrl: string | null;
  mediaText?: string;
  kitsuRating: number | null;
  kitsuUsers: number | null;
  sourceBadges: Set<string>;
}

function getOrCreate(
  map: Map<string, CandidateAccumulator>,
  rawTitle: string,
): CandidateAccumulator | null {
  const norm = normalizeAnimeTitle(rawTitle);
  if (!norm || norm.length < 2) return null;
  const existing = map.get(norm);
  if (existing) return existing;
  const created: CandidateAccumulator = {
    normalizedTitle: norm,
    displayTitle: rawTitle.trim(),
    watchersCount: null,
    netflixRank: null,
    netflixWeeks: null,
    niconicoViews: null,
    niconicoComments: null,
    rssMentions: 0,
    officialSiteUrl: null,
    kitsuRating: null,
    kitsuUsers: null,
    sourceBadges: new Set(),
  };
  map.set(norm, created);
  return created;
}

export function buildCompositeAnimeRanking(
  sources: AnimeSourcesSnapshot,
  feeds: AnimeGameFeedsSnapshot,
  asOfDateJst: string,
  limit = 10,
): AnimeRankingResult {
  const map = new Map<string, CandidateAccumulator>();

  for (const work of sources.annict.works) {
    const acc = getOrCreate(map, work.title);
    if (!acc) continue;
    acc.watchersCount = Math.max(acc.watchersCount ?? 0, work.watchersCount);
    acc.officialSiteUrl = acc.officialSiteUrl ?? work.officialSiteUrl ?? null;
    acc.mediaText = acc.mediaText ?? work.mediaText;
    acc.sourceBadges.add('Annict');
  }

  for (const item of [...sources.netflix.japanTop10, ...sources.netflix.globalNonEnglishTop10]) {
    const acc = getOrCreate(map, item.showTitle);
    if (!acc) continue;
    acc.netflixRank =
      acc.netflixRank === null
        ? item.weeklyRank
        : Math.min(acc.netflixRank, item.weeklyRank);
    acc.netflixWeeks = Math.max(acc.netflixWeeks ?? 0, item.cumulativeWeeksInTop10);
    acc.sourceBadges.add(item.scope === 'japan' ? 'Netflix日本' : 'Netflix世界');
  }

  for (const k of sources.kitsu.trending) {
    const label = k.japaneseTitle || k.canonicalTitle;
    const acc = getOrCreate(map, label);
    if (!acc) continue;
    acc.kitsuRating = k.averageRating ?? acc.kitsuRating;
    acc.kitsuUsers = k.userCount ?? acc.kitsuUsers;
    acc.sourceBadges.add('Kitsu');
  }

  // Count RSS mentions against known candidates (or add headline entities from anime feeds)
  const allRssTexts = feeds.animeItems.map((item) =>
    normalizeAnimeTitle(`${item.title} ${item.summary ?? ''}`),
  );
  for (const acc of map.values()) {
    let mentions = 0;
    for (const hay of allRssTexts) {
      if (acc.normalizedTitle.length >= 2 && hay.includes(acc.normalizedTitle)) {
        mentions += 1;
      }
    }
    if (mentions > 0) {
      acc.rssMentions = mentions;
      acc.sourceBadges.add('国内RSS');
    }
  }

  // Match Niconico anime videos to known titles, or add top entries as standalone candidates
  const allNico = [...sources.niconico.byViews, ...sources.niconico.byComments];
  const seenNicoIds = new Set<string>();
  for (const v of allNico) {
    if (seenNicoIds.has(v.contentId)) continue;
    seenNicoIds.add(v.contentId);
    const normVideoTitle = normalizeAnimeTitle(v.title);
    let matched = false;
    for (const acc of map.values()) {
      if (acc.normalizedTitle.length >= 2 && normVideoTitle.includes(acc.normalizedTitle)) {
        acc.niconicoViews = (acc.niconicoViews ?? 0) + v.viewCounter;
        acc.niconicoComments = (acc.niconicoComments ?? 0) + v.commentCounter;
        acc.sourceBadges.add('ニコニコ');
        matched = true;
        break;
      }
    }
    if (!matched && map.size < 40) {
      const cleaned = v.title.replace(/【[^】]*】/g, '').trim();
      const shortTitle = cleaned.slice(0, 32).trim();
      const acc = getOrCreate(map, shortTitle);
      if (acc) {
        acc.niconicoViews = Math.max(acc.niconicoViews ?? 0, v.viewCounter);
        acc.niconicoComments = Math.max(acc.niconicoComments ?? 0, v.commentCounter);
        acc.sourceBadges.add('ニコニコ');
      }
    }
  }

  const candidates = Array.from(map.values());
  const hasAnnict = candidates.some((c) => (c.watchersCount ?? 0) > 0);
  const hasNetflix = candidates.some((c) => c.netflixRank !== null);
  const hasNiconico = candidates.some((c) => (c.niconicoViews ?? 0) > 0);
  const hasRss = candidates.some((c) => c.rssMentions > 0);

  const activeSources: Array<'annict' | 'netflix' | 'niconico' | 'rss'> = [];
  if (hasAnnict) activeSources.push('annict');
  if (hasNetflix) activeSources.push('netflix');
  if (hasNiconico) activeSources.push('niconico');
  if (hasRss) activeSources.push('rss');

  const rawWeightSum = activeSources.reduce((acc, s) => acc + DEFAULT_WEIGHTS[s], 0);
  const appliedWeights: Record<string, number> = {};
  if (rawWeightSum > 0) {
    for (const s of activeSources) {
      appliedWeights[s] = DEFAULT_WEIGHTS[s] / rawWeightSum;
    }
  }

  const annictZ = hasAnnict
    ? computeZScores(candidates.map((c) => Math.log1p(c.watchersCount ?? 0)))
    : candidates.map(() => 0);
  const netflixZ = hasNetflix
    ? computeZScores(
        candidates.map((c) =>
          c.netflixRank !== null
            ? Math.max(0, 12 - c.netflixRank) + Math.min(10, c.netflixWeeks ?? 1) * 0.6
            : 0,
        ),
      )
    : candidates.map(() => 0);
  const nicoZ = hasNiconico
    ? computeZScores(
        candidates.map((c) => {
          const views = c.niconicoViews ?? 0;
          const comments = c.niconicoComments ?? 0;
          return Math.log1p(views) + Math.log1p(comments) * 0.4;
        }),
      )
    : candidates.map(() => 0);
  const rssZ = hasRss
    ? computeZScores(candidates.map((c) => Math.log1p(c.rssMentions)))
    : candidates.map(() => 0);

  // Bayesian score computed from Kitsu averageRating (when available)
  const ratedCandidates = candidates.filter((c) => c.kitsuRating !== null);
  const globalMean =
    ratedCandidates.length > 0
      ? ratedCandidates.reduce((acc, c) => acc + (c.kitsuRating ?? 0), 0) / ratedCandidates.length
      : 72;

  const scored: AnimeRankingEntry[] = candidates.map((c, idx) => {
    const weightedZ =
      (appliedWeights.annict ?? 0) * annictZ[idx] +
      (appliedWeights.netflix ?? 0) * netflixZ[idx] +
      (appliedWeights.niconico ?? 0) * nicoZ[idx] +
      (appliedWeights.rss ?? 0) * rssZ[idx];
    const compositeScore = Math.max(
      0,
      Math.min(100, Math.round((50 + weightedZ * 15) * 10) / 10),
    );
    const bayesianScore =
      c.kitsuRating !== null
        ? Math.round(
            computeBayesianWeightedRank(c.kitsuRating, c.kitsuUsers ?? 0, globalMean, 50) * 10,
          ) / 10
        : null;

    return {
      rank: 0,
      normalizedTitle: c.normalizedTitle,
      displayTitle: c.displayTitle,
      compositeScore,
      bayesianScore,
      watchersCount: c.watchersCount,
      netflixRank: c.netflixRank,
      netflixWeeks: c.netflixWeeks,
      niconicoViews: c.niconicoViews,
      niconicoComments: c.niconicoComments,
      rssMentions: c.rssMentions,
      officialSiteUrl: c.officialSiteUrl,
      ...(c.mediaText ? { mediaText: c.mediaText } : {}),
      sourceBadges: Array.from(c.sourceBadges),
      breakdown: {
        ...(hasAnnict ? { annictZ: Math.round(annictZ[idx] * 100) / 100 } : {}),
        ...(hasNetflix ? { netflixZ: Math.round(netflixZ[idx] * 100) / 100 } : {}),
        ...(hasNiconico ? { niconicoZ: Math.round(nicoZ[idx] * 100) / 100 } : {}),
        ...(hasRss ? { rssZ: Math.round(rssZ[idx] * 100) / 100 } : {}),
      },
    };
  });

  scored.sort((a, b) => b.compositeScore - a.compositeScore || b.rssMentions - a.rssMentions);
  const topEntries = scored.slice(0, limit).map((item, i) => ({
    ...item,
    rank: i + 1,
  }));

  const fallbackNote = !hasAnnict
    ? 'ANNICT_ACCESS_TOKEN 未設定のため、Annict視聴者数を除いた利用可能ソースのみで重みを再正規化して算出しています。'
    : null;

  return {
    asOfDateJst,
    activeSources,
    appliedWeights,
    fallbackNote,
    entries: topEntries,
  };
}
