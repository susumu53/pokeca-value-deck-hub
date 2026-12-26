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
    .replace(
      /([\u3040-\u30ff\u3400-\u9fff])\s*(?:ii|iii|iv)(?=$|[\s\u3000【】\[\]「」『』()（）!！?？.,。、・:：])/gi,
      '$1',
    )
    .replace(/\s*[~〜～][^~〜～]{16,}[~〜～]\s*/g, '')
    .replace(/[\s\u3000【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_~〜]/g, '')
    .trim();
}

export function cleanRankingDisplayTitle(rawTitle: string): string {
  const trimmed = rawTitle.trim();
  const match = trimmed.match(/^(.{6,}?)\s*[~〜～][^~〜～]{16,}[~〜～]\s*$/);
  if (match && match[1]) {
    return match[1].trim();
  }
  return trimmed;
}

const NETFLIX_ANIME_ALIAS_MAP: Readonly<Record<string, string>> = {
  theapothecarydiaries: '薬屋のひとりごと',
  evangelion111youarenotalone: 'ヱヴァンゲリヲン新劇場版：序',
  evangelion222youcannotadvance: 'ヱヴァンゲリヲン新劇場版：破',
  evangelion333youcannotredo: 'ヱヴァンゲリヲン新劇場版：Q',
  foolnight: 'フールナイト',
  onepiece: 'ONE PIECE',
  attackontitan: '進撃の巨人',
  myheroacademia: '僕のヒーローアカデミア',
  dandadan: 'ダンダダン',
  frierenbeyondjourneysend: '葬送のフリーレン',
  jujutsukaisen: '呪術廻戦',
  demonslayerkimetsunoyaiba: '鬼滅の刃',
  spyxfamily: 'SPY×FAMILY',
  chainsawman: 'チェンソーマン',
  sakamotodays: 'SAKAMOTO DAYS',
  sololeveling: '俺だけレベルアップな件',
  bluebox: 'アオのハコ',
  oshinoko: '【推しの子】',
  rezerostartinglifeinanotherworld: 'Re:ゼロから始める異世界生活',
  detectiveconan: '名探偵コナン',
  dragonballdaima: 'ドラゴンボールDAIMA',
  bleach: 'BLEACH',
  hunterxhunter: 'HUNTER×HUNTER',
  onepunchman: 'ワンパンマン',
  deathnote: 'デスノート',
  naruto: 'NARUTO',
};

const SPECIAL_PROGRAM_PATTERN = /特別編成|特番|放送休止|声優と夜あそび|関連特番/;
const JAPANESE_CHAR_PATTERN = /[\u3040-\u30ff\u3400-\u9fff]/;

function extractAnimeSeriesTitle(rawTitle: string): string {
  const cleaned = rawTitle
    .replace(/【[^】]*】/g, '')
    .replace(
      /\s*(?:第\s*[\d一二三四五六七八九十百〇零]+\s*話|[\d一二三四五六七八九十百〇零]+話|#\d+|EP\.?\s*\d+)[\s\S]*$/i,
      '',
    )
    .replace(/\s*～[^～]{16,}～\s*/g, ' ')
    .replace(/\s*〜[^〜]{16,}〜\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || rawTitle.replace(/【[^】]*】/g, '').trim();
}

const DEFAULT_WEIGHTS: Record<'annict' | 'netflix' | 'niconico' | 'anilist' | 'rss', number> = {
  annict: 0.28,
  netflix: 0.22,
  niconico: 0.24,
  anilist: 0.14,
  rss: 0.12,
};

interface CandidateAccumulator {
  normalizedTitle: string;
  displayTitle: string;
  watchersCount: number | null;
  netflixRank: number | null;
  netflixWeeks: number | null;
  niconicoViews: number | null;
  niconicoComments: number | null;
  anilistPopularity: number | null;
  anilistScore: number | null;
  anilistTrending: number | null;
  anilistSeasonYear: number | null;
  syoboiChannels: number;
  syoboiChannelSample: string | null;
  youtubePvViews: number | null;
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
    displayTitle: cleanRankingDisplayTitle(rawTitle),
    watchersCount: null,
    netflixRank: null,
    netflixWeeks: null,
    niconicoViews: null,
    niconicoComments: null,
    anilistPopularity: null,
    anilistScore: null,
    anilistTrending: null,
    anilistSeasonYear: null,
    syoboiChannels: 0,
    syoboiChannelSample: null,
    youtubePvViews: null,
    rssMentions: 0,
    officialSiteUrl: null,
    kitsuRating: null,
    kitsuUsers: null,
    sourceBadges: new Set(),
  };
  map.set(norm, created);
  return created;
}

function extractTitleSearchKeys(acc: CandidateAccumulator): string[] {
  const keys = new Set<string>();
  if (acc.normalizedTitle.length >= 2) {
    keys.add(acc.normalizedTitle);
  }
  const primaryPrefix = acc.displayTitle.split(/[。～〜―\-\s]*(?:～|〜|―|サブタイトル)/)[0]?.split('。')[0];
  if (primaryPrefix) {
    const prefixNorm = normalizeAnimeTitle(primaryPrefix);
    if (prefixNorm.length >= 5) {
      keys.add(prefixNorm);
    }
  }
  return Array.from(keys);
}

function formatSyoboiChannelSample(channels: Set<string>): string | null {
  const list = Array.from(channels).filter(Boolean);
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]}・${list[1]}`;
  return `${list[0]}ほか${list.length}局`;
}

export function buildCompositeAnimeRanking(
  sources: AnimeSourcesSnapshot,
  feeds: AnimeGameFeedsSnapshot,
  asOfDateJst: string,
  limit = 10,
): AnimeRankingResult {
  const map = new Map<string, CandidateAccumulator>();
  const canonicalAliasMap = new Map<string, string>();
  const knownAnimeKeys = new Set<string>();
  const domesticAnimeKeys = new Set<string>();
  const syoboiChannelMap = new Map<string, Set<string>>();
  const asOfYear = Number(asOfDateJst.slice(0, 4)) || 2026;

  // 1) Annict works
  for (const work of sources.annict.works) {
    const acc = getOrCreate(map, work.title);
    if (!acc) continue;
    acc.watchersCount = Math.max(acc.watchersCount ?? 0, work.watchersCount);
    acc.officialSiteUrl = acc.officialSiteUrl ?? work.officialSiteUrl ?? null;
    acc.mediaText = acc.mediaText ?? work.mediaText;
    acc.sourceBadges.add('Annict');
    knownAnimeKeys.add(acc.normalizedTitle);
    domesticAnimeKeys.add(acc.normalizedTitle);
  }

  // 2) Kitsu trending + English canonical -> Japanese title alias map
  for (const k of sources.kitsu.trending) {
    const label = k.japaneseTitle || k.canonicalTitle;
    const acc = getOrCreate(map, label);
    if (!acc) continue;
    acc.kitsuRating = k.averageRating ?? acc.kitsuRating;
    acc.kitsuUsers = k.userCount ?? acc.kitsuUsers;
    acc.sourceBadges.add('Kitsu');
    knownAnimeKeys.add(acc.normalizedTitle);
    if (k.canonicalTitle) {
      const canonKey = normalizeAnimeTitle(k.canonicalTitle);
      if (canonKey && canonKey.length >= 2) {
        canonicalAliasMap.set(canonKey, label.trim());
        knownAnimeKeys.add(canonKey);
      }
    }
  }

  // 2.5) Register AniList English/Romaji -> Japanese native aliases before Netflix matching
  const anilistWorks = sources.anilist?.works ?? [];
  for (const w of anilistWorks) {
    if (!w?.nativeTitle || w.status === 'NOT_YET_RELEASED') continue;
    const nativeKey = normalizeAnimeTitle(w.nativeTitle);
    if (nativeKey && nativeKey.length >= 2) {
      knownAnimeKeys.add(nativeKey);
    }
    for (const alt of [w.englishTitle, w.romajiTitle]) {
      if (!alt) continue;
      const altKey = normalizeAnimeTitle(alt);
      if (altKey && altKey.length >= 2) {
        if (!canonicalAliasMap.has(altKey)) {
          canonicalAliasMap.set(altKey, w.nativeTitle.trim());
        }
        knownAnimeKeys.add(altKey);
      }
    }
  }

  // 3) Syoboi schedule titles as anime verification dictionary + domestic channel coverage
  for (const item of [...sources.syoboi.todayTomorrow, ...sources.syoboi.highlights7Days]) {
    if (!item.title || SPECIAL_PROGRAM_PATTERN.test(item.title) || item.flagLabel === '再放送') continue;
    const key = normalizeAnimeTitle(item.title);
    if (key && key.length >= 2) {
      knownAnimeKeys.add(key);
      domesticAnimeKeys.add(key);
      if (item.channelName) {
        const chSet = syoboiChannelMap.get(key) ?? new Set<string>();
        chSet.add(item.channelName.trim());
        syoboiChannelMap.set(key, chSet);
      }
    }
  }

  const allRssTexts = feeds.animeItems.map((item) =>
    normalizeAnimeTitle(`${item.title} ${item.summary ?? ''}`),
  );

  // 4) Match Niconico anime videos using cleaned series titles (merging episodes cleanly)
  const allNico = [...sources.niconico.byViews, ...sources.niconico.byComments];
  const seenNicoIds = new Set<string>();
  const allNicoNormTitles: string[] = [];
  for (const v of allNico) {
    if (seenNicoIds.has(v.contentId)) continue;
    seenNicoIds.add(v.contentId);
    const normVideoTitle = normalizeAnimeTitle(v.title);
    allNicoNormTitles.push(normVideoTitle);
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
    if (!matched && map.size < 60) {
      const seriesTitle = extractAnimeSeriesTitle(v.title);
      const acc = getOrCreate(map, seriesTitle);
      if (acc) {
        acc.niconicoViews = (acc.niconicoViews ?? 0) + v.viewCounter;
        acc.niconicoComments = (acc.niconicoComments ?? 0) + v.commentCounter;
        acc.sourceBadges.add('ニコニコ');
        knownAnimeKeys.add(acc.normalizedTitle);
        domesticAnimeKeys.add(acc.normalizedTitle);
      }
    }
  }

  // 5) Netflix Top 10: include ONLY anime-verified titles and localize known English titles
  const matchesKnownKey = (norm: string): boolean => {
    if (!norm || norm.length < 2) return false;
    if (map.has(norm) || knownAnimeKeys.has(norm)) return true;
    if (norm.length >= 4) {
      for (const k of knownAnimeKeys) {
        if (k.length >= 4 && (k.includes(norm) || norm.includes(k))) {
          return true;
        }
      }
    }
    return false;
  };

  for (const item of [...sources.netflix.japanTop10, ...sources.netflix.globalNonEnglishTop10]) {
    const rawNorm = normalizeAnimeTitle(item.showTitle);
    if (!rawNorm) continue;
    const mappedTitle =
      NETFLIX_ANIME_ALIAS_MAP[rawNorm] ?? canonicalAliasMap.get(rawNorm) ?? null;
    const isMatchedKnown = matchesKnownKey(rawNorm);
    const isInNico =
      rawNorm.length >= 3 && allNicoNormTitles.some((t) => t.includes(rawNorm));
    const isInRss = rawNorm.length >= 3 && allRssTexts.some((t) => t.includes(rawNorm));
    const looksJapaneseOrAnime =
      JAPANESE_CHAR_PATTERN.test(item.showTitle) || /\banime\b|アニメ/i.test(item.showTitle);

    if (!mappedTitle && !isMatchedKnown && !isInNico && !isInRss && !looksJapaneseOrAnime) {
      continue;
    }

    const displayTitle = mappedTitle ?? item.showTitle;
    const acc = getOrCreate(map, displayTitle);
    if (!acc) continue;
    if (mappedTitle) {
      acc.displayTitle = mappedTitle;
    }
    acc.netflixRank =
      acc.netflixRank === null
        ? item.weeklyRank
        : Math.min(acc.netflixRank, item.weeklyRank);
    acc.netflixWeeks = Math.max(acc.netflixWeeks ?? 0, item.cumulativeWeeksInTop10);
    acc.sourceBadges.add(item.scope === 'japan' ? 'Netflix日本' : 'Netflix世界');
    domesticAnimeKeys.add(acc.normalizedTitle);
  }

  // 6) AniList GraphQL batch works (merged after domestic sources so Japanese display titles win)
  for (const w of anilistWorks) {
    if (!w?.nativeTitle || w.status === 'NOT_YET_RELEASED') continue;
    const norm = normalizeAnimeTitle(w.nativeTitle);
    if (!norm || norm.length < 2) continue;
    const isMovie = /劇場版|映画/.test(w.nativeTitle);
    let existingAcc: CandidateAccumulator | undefined = map.get(norm);
    if (!existingAcc && norm.length >= 6) {
      for (const accCandidate of map.values()) {
        if (/劇場版|映画/.test(accCandidate.displayTitle) !== isMovie) continue;
        if (
          accCandidate.normalizedTitle.startsWith(norm) ||
          (accCandidate.normalizedTitle.length >= 6 && norm.startsWith(accCandidate.normalizedTitle))
        ) {
          existingAcc = accCandidate;
          break;
        }
      }
    }
    const isLegacy = Boolean(w.seasonYear && w.seasonYear < asOfYear - 1);
    const inDomestic = Boolean(existingAcc) || domesticAnimeKeys.has(norm);
    if (isLegacy && !inDomestic && (w.trending ?? 0) < 60) {
      continue;
    }
    const acc = existingAcc ?? getOrCreate(map, w.nativeTitle);
    if (!acc) continue;
    acc.anilistPopularity = Math.max(acc.anilistPopularity ?? 0, w.popularity);
    acc.anilistScore = w.averageScore ?? acc.anilistScore;
    acc.anilistTrending = Math.max(acc.anilistTrending ?? 0, w.trending ?? 0);
    if (w.seasonYear) {
      acc.anilistSeasonYear =
        acc.anilistSeasonYear === null
          ? w.seasonYear
          : Math.max(acc.anilistSeasonYear, w.seasonYear);
    }
    acc.officialSiteUrl = acc.officialSiteUrl ?? w.officialSiteUrl ?? null;
    acc.sourceBadges.add('AniList');
  }

  // Backfill Syoboi channels, workProfiles ratings, display-only YouTube PV views, and RSS mentions
  const workProfilesByNorm = new Map<string, { averageRating?: number | null }>();
  for (const profile of Object.values(sources.workProfiles ?? {})) {
    if (!profile?.title) continue;
    const pNorm = normalizeAnimeTitle(profile.title);
    if (pNorm) workProfilesByNorm.set(pNorm, profile);
  }

  // Standalone YouTube PV view counts (STRICTLY display-only per YouTube API Policy III.E.2 / III.E.4.h)
  const ytViewsByNorm = new Map<string, number>();
  for (const pv of sources.youtubePvCache?.entries ?? []) {
    if (typeof pv?.viewCount !== 'number' || pv.viewCount <= 0 || !pv.matchedTitle) continue;
    const pvNorm = normalizeAnimeTitle(pv.matchedTitle);
    if (!pvNorm) continue;
    ytViewsByNorm.set(pvNorm, Math.max(ytViewsByNorm.get(pvNorm) ?? 0, pv.viewCount));
  }

  for (const acc of map.values()) {
    const chSet = syoboiChannelMap.get(acc.normalizedTitle);
    if (chSet && chSet.size > 0) {
      acc.syoboiChannels = chSet.size;
      acc.syoboiChannelSample = formatSyoboiChannelSample(chSet);
      acc.sourceBadges.add('国内TV放送');
    }

    if (acc.kitsuRating === null) {
      const wp = workProfilesByNorm.get(acc.normalizedTitle);
      if (wp && typeof wp.averageRating === 'number' && Number.isFinite(wp.averageRating)) {
        acc.kitsuRating = wp.averageRating;
        acc.kitsuUsers = acc.kitsuUsers ?? 150;
      }
    }

    const ytMax = ytViewsByNorm.get(acc.normalizedTitle);
    if (ytMax) {
      acc.youtubePvViews = ytMax;
    }

    const searchKeys = extractTitleSearchKeys(acc);
    let mentions = 0;
    for (const hay of allRssTexts) {
      if (searchKeys.some((k) => hay.includes(k))) {
        mentions += 1;
      }
    }
    if (mentions > 0) {
      acc.rssMentions = mentions;
      acc.sourceBadges.add('国内RSS');
    }
  }

  const candidates = Array.from(map.values());
  const hasAnnict = candidates.some((c) => (c.watchersCount ?? 0) > 0);
  const hasNetflix = candidates.some((c) => c.netflixRank !== null);
  const hasNiconico = candidates.some((c) => (c.niconicoViews ?? 0) > 0);
  const hasAnilist = candidates.some((c) => (c.anilistPopularity ?? 0) > 0);
  const hasRss = candidates.some((c) => c.rssMentions > 0);

  const activeSources: Array<'annict' | 'netflix' | 'niconico' | 'anilist' | 'rss'> = [];
  if (hasAnnict) activeSources.push('annict');
  if (hasNetflix) activeSources.push('netflix');
  if (hasNiconico) activeSources.push('niconico');
  if (hasAnilist) activeSources.push('anilist');
  if (hasRss) activeSources.push('rss');

  const rawWeightSum = activeSources.reduce((acc, s) => acc + DEFAULT_WEIGHTS[s], 0);
  const appliedWeights: Record<string, number> = {};
  if (rawWeightSum > 0) {
    for (const s of activeSources) {
      appliedWeights[s] = DEFAULT_WEIGHTS[s] / rawWeightSum;
    }
  }

  // Transparent 0..100 pillar sub-scores (avoids zero-inflated Z-score bias on sparse pillars like Netflix)
  const maxRawAnnict = Math.max(
    0,
    ...candidates.map((c) => ((c.watchersCount ?? 0) > 0 ? Math.log1p(c.watchersCount ?? 0) : 0)),
  );
  const maxRawNico = Math.max(
    0,
    ...candidates.map((c) => {
      const views = c.niconicoViews ?? 0;
      const comments = c.niconicoComments ?? 0;
      return views > 0 ? Math.log1p(views) + Math.log1p(comments) * 0.45 : 0;
    }),
  );
  const computeRawAnilist = (c: CandidateAccumulator): number => {
    const rawPop = c.anilistPopularity ?? 0;
    if (rawPop <= 0 && (c.anilistTrending ?? 0) <= 0) return 0;
    const effPop =
      c.anilistSeasonYear && c.anilistSeasonYear < asOfYear ? Math.min(rawPop, 80000) : rawPop;
    return Math.log1p(effPop) * 0.55 + Math.log1p((c.anilistTrending ?? 0) * 100) * 0.45;
  };
  const maxRawAnilist = Math.max(0, ...candidates.map(computeRawAnilist));
  const maxRawRss = Math.max(
    0,
    ...candidates.map((c) => (c.rssMentions > 0 ? Math.log1p(c.rssMentions) : 0)),
  );

  // Bayesian score computed from Kitsu averageRating blended with AniList score when available
  const ratedCandidates = candidates.filter((c) => c.kitsuRating !== null);
  const globalMean =
    ratedCandidates.length > 0
      ? ratedCandidates.reduce((acc, c) => acc + (c.kitsuRating ?? 0), 0) / ratedCandidates.length
      : 72;

  const scored: AnimeRankingEntry[] = candidates.map((c) => {
    const annictSub =
      hasAnnict && (c.watchersCount ?? 0) > 0 && maxRawAnnict > 0
        ? Math.round((Math.log1p(c.watchersCount ?? 0) / maxRawAnnict) * 1000) / 10
        : 0;
    const netflixSub =
      hasNetflix && c.netflixRank !== null
        ? Math.min(
            100,
            Math.round(
              (Math.max(1, 11 - c.netflixRank) * 7.5 + Math.min(10, c.netflixWeeks ?? 1) * 2.5) *
                10,
            ) / 10,
          )
        : 0;
    const rawNico =
      (c.niconicoViews ?? 0) > 0
        ? Math.log1p(c.niconicoViews ?? 0) + Math.log1p(c.niconicoComments ?? 0) * 0.45
        : 0;
    const niconicoSub =
      hasNiconico && rawNico > 0 && maxRawNico > 0
        ? Math.round((rawNico / maxRawNico) * 1000) / 10
        : 0;
    const rawAnilist = computeRawAnilist(c);
    const anilistSub =
      hasAnilist && rawAnilist > 0 && maxRawAnilist > 0
        ? Math.round((rawAnilist / maxRawAnilist) * 1000) / 10
        : 0;
    const rssSub =
      hasRss && c.rssMentions > 0 && maxRawRss > 0
        ? Math.round((Math.log1p(c.rssMentions) / maxRawRss) * 1000) / 10
        : 0;

    const weightedBase =
      (appliedWeights.annict ?? 0) * annictSub +
      (appliedWeights.netflix ?? 0) * netflixSub +
      (appliedWeights.niconico ?? 0) * niconicoSub +
      (appliedWeights.anilist ?? 0) * anilistSub +
      (appliedWeights.rss ?? 0) * rssSub;

    const activePillarHits =
      (annictSub > 0 ? 1 : 0) +
      (netflixSub > 0 ? 1 : 0) +
      (niconicoSub > 0 ? 1 : 0) +
      (anilistSub > 0 ? 1 : 0) +
      (rssSub > 0 ? 1 : 0);
    const multiSourceBonus =
      activePillarHits >= 4 ? 14 : activePillarHits === 3 ? 11 : activePillarHits === 2 ? 7 : 0;

    const kitsuBayes =
      c.kitsuRating !== null
        ? Math.round(
            computeBayesianWeightedRank(c.kitsuRating, c.kitsuUsers ?? 150, globalMean, 50) * 10,
          ) / 10
        : null;
    const bayesianScore =
      kitsuBayes !== null && c.anilistScore !== null
        ? Math.round(((kitsuBayes + c.anilistScore) / 2) * 10) / 10
        : kitsuBayes ?? c.anilistScore ?? null;
    const qualityTieBreak =
      bayesianScore !== null ? Math.max(0, Math.round((bayesianScore - 70) * 0.25 * 10) / 10) : 0;

    const compositeScore = Math.max(
      0,
      Math.min(100, Math.round((weightedBase + multiSourceBonus + qualityTieBreak) * 10) / 10),
    );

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
      ...(c.anilistPopularity !== null ? { anilistPopularity: c.anilistPopularity } : {}),
      ...(c.anilistScore !== null ? { anilistScore: c.anilistScore } : {}),
      ...(c.anilistTrending !== null ? { anilistTrending: c.anilistTrending } : {}),
      ...(c.syoboiChannels > 0 ? { syoboiChannels: c.syoboiChannels } : {}),
      ...(c.syoboiChannelSample ? { syoboiChannelSample: c.syoboiChannelSample } : {}),
      ...(c.youtubePvViews !== null ? { youtubePvViews: c.youtubePvViews } : {}),
      officialSiteUrl: c.officialSiteUrl,
      ...(c.mediaText ? { mediaText: c.mediaText } : {}),
      sourceBadges: Array.from(c.sourceBadges),
      breakdown: {
        ...(hasAnnict ? { annictPts: annictSub } : {}),
        ...(hasNetflix ? { netflixPts: netflixSub } : {}),
        ...(hasNiconico ? { niconicoPts: niconicoSub } : {}),
        ...(hasAnilist ? { anilistPts: anilistSub } : {}),
        ...(hasRss ? { rssPts: rssSub } : {}),
      },
    };
  });

  scored.sort(
    (a, b) =>
      b.compositeScore - a.compositeScore ||
      (b.niconicoViews ?? 0) - (a.niconicoViews ?? 0) ||
      (b.anilistPopularity ?? 0) - (a.anilistPopularity ?? 0) ||
      b.rssMentions - a.rssMentions,
  );
  const topEntries = scored.slice(0, limit).map((item, i) => ({
    ...item,
    rank: i + 1,
  }));

  const fallbackNote = !hasAnnict
    ? 'Netflix・ニコニコ動画・AniList・Kitsu・国内アニメニュース・放送局データの公開指標を統合して集計しています（Annict視聴登録者数はトークン連携時に自動追加されます）。'
    : null;

  return {
    asOfDateJst,
    activeSources,
    appliedWeights,
    fallbackNote,
    entries: topEntries,
  };
}
