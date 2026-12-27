import {
  isNonGameYoutubeEntry,
} from '@/lib/gameStreamerSync';
import {
  matchGameTitleFromText,
} from '@/lib/gameTitleMatcher';
import {
  AnimeGameFeedItem,
  AnimeGameFeedsSnapshot,
  GameDiscoveryItem,
  GameDiscoveryResult,
  GameStreamersSnapshot,
  NiconicoVideoMetric,
  PlayVsWatchLabel,
  SteamStoreSnapshot,
} from '@/types/animeGame';

const EXCLUDED_STEAM_APP_IDS = new Set([
  431960, // Wallpaper Engine
  250820, // SteamVR
  993090, // Lossless Scaling
  388080, // Borderless Gaming
  1493710, // Proton Experimental
]);

const NON_GAME_TITLE_PATTERN =
  /wallpaper engine|lossless scaling|steamvr|soundpad|vroid studio|blender|rpg maker|soundtrack|サウンドトラック|スピードアップセット|upgrade pack|season pass|シーズンパス|starter pack|スターターパック|artbook|アートブック|\bDLC\b/i;

const NON_GAME_GENRES = new Set([
  'ユーティリティ',
  'Utilities',
  'アニメーション & モデリング',
  'Animation & Modeling',
  'デザイン & イラストレーション',
  'Design & Illustration',
  'ビデオ制作',
  'Video Production',
  'オーディオ制作',
  'Audio Production',
  'ソフトウェアトレーニング',
  'Software Training',
  'Web パブリッシング',
  'Web Publishing',
  '写真編集',
  'Photo Editing',
]);

function isNonGameSteamUtility(
  title: string,
  appId: number | null,
  genres: string[],
): boolean {
  if (appId !== null && EXCLUDED_STEAM_APP_IDS.has(appId)) return true;
  if (NON_GAME_TITLE_PATTERN.test(title)) return true;
  if (genres.length > 0 && genres.every((g) => NON_GAME_GENRES.has(g))) return true;
  return false;
}

function normalizeScoresTo100(items: GameDiscoveryItem[]): GameDiscoveryItem[] {
  if (items.length === 0) return items;
  const maxRaw = Math.max(...items.map((i) => i.score));
  if (!Number.isFinite(maxRaw) || maxRaw <= 96) {
    return items.map((i) => ({ ...i, score: Math.max(0, Math.round(i.score * 10) / 10) }));
  }
  const scale = 96 / maxRaw;
  return items.map((i) => ({
    ...i,
    score: Math.max(0, Math.min(100, Math.round(i.score * scale * 10) / 10)),
  }));
}

function normalizeGameKey(title: string): string {
  return title
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000【】\[\]「」『』()（）:：\-ー_!！?？.,/]+/g, '')
    .trim();
}

function countRssMentions(title: string, feeds: AnimeGameFeedsSnapshot): number {
  const key = normalizeGameKey(title);
  if (key.length < 3) return 0;
  let count = 0;
  for (const item of feeds.gameItems) {
    const hay = normalizeGameKey(`${item.title} ${item.summary ?? ''}`);
    if (hay.includes(key)) count += 1;
  }
  return count;
}

function resolvePlayVsWatchLabel(
  twitchChannels: number | null,
  steamPlayers: number | null,
  steamRank: number | null,
  steamJpTopSellerRank: number | null,
): PlayVsWatchLabel {
  const strongStream = (twitchChannels ?? 0) >= 8;
  const strongPlay = (steamPlayers ?? 0) >= 10000 || (steamRank !== null && steamRank <= 20);
  if (strongStream && strongPlay) return '配信＆プレイ両人気';
  if (strongStream && !strongPlay) return '見る専人気';
  if (steamJpTopSellerRank !== null && steamJpTopSellerRank <= 10) return '国内売上上位';
  if (strongPlay && !strongStream) return '実プレイ強';
  return '話題上昇中';
}

/**
 * Builds the 3-axis game discovery report strictly complying with YouTube API policies:
 * YouTube items remain strictly standalone in `youtubeStandaloneHighlights` and are
 * NEVER combined into any cross-owner or cross-platform numeric score.
 */
export function buildGameDiscoveryReport(
  streamers: GameStreamersSnapshot,
  steam: SteamStoreSnapshot,
  feeds: AnimeGameFeedsSnapshot,
  asOfDateJst: string,
): GameDiscoveryResult {
  const twitchActive =
    streamers.twitch.status === 'ok' && streamers.twitch.topGames.length > 0;

  const clipViewsByGameId = new Map<string, number>();
  for (const clip of streamers.twitch.clips) {
    clipViewsByGameId.set(
      clip.gameId,
      (clipViewsByGameId.get(clip.gameId) ?? 0) + clip.viewCount,
    );
  }

  const mostPlayedByAppId = new Map(steam.mostPlayed.map((m) => [m.appId, m]));
  const detailByAppId = new Map(steam.appDetails.map((d) => [d.appId, d]));
  const specialAppIds = new Set(steam.specials.map((s) => s.appId));
  const jpTopSellerRankByAppId = new Map<number, number>();
  let jpSellerRank = 1;
  for (const ts of steam.topSellers) {
    if (isNonGameSteamUtility(ts.name, ts.appId, [])) continue;
    if (!jpTopSellerRankByAppId.has(ts.appId)) {
      jpTopSellerRankByAppId.set(ts.appId, jpSellerRank);
      jpSellerRank += 1;
    }
  }
  const featuredByAppId = new Map(
    [...steam.specials, ...steam.topSellers, ...steam.newReleases, ...steam.comingSoon].map(
      (f) => [f.appId, f],
    ),
  );

  const itemsByKey = new Map<string, GameDiscoveryItem>();

  const ensureItem = (title: string, steamAppId: number | null = null): GameDiscoveryItem => {
    const key = normalizeGameKey(title);
    const existing = itemsByKey.get(key);
    if (existing) {
      if (steamAppId && !existing.steamAppId) existing.steamAppId = steamAppId;
      if (!existing.capsuleImage && (existing.steamAppId || steamAppId)) {
        const lookupId = existing.steamAppId ?? steamAppId!;
        const detail = detailByAppId.get(lookupId);
        const featured = featuredByAppId.get(lookupId);
        existing.capsuleImage =
          detail?.headerImage ??
          featured?.largeCapsuleImage ??
          featured?.smallCapsuleImage ??
          null;
      }
      if (!existing.shortDescription && (existing.steamAppId || steamAppId)) {
        const lookupId = existing.steamAppId ?? steamAppId!;
        const detail = detailByAppId.get(lookupId);
        if (detail?.shortDescription) {
          existing.shortDescription = detail.shortDescription;
        }
      }
      return existing;
    }
    const detail = steamAppId ? detailByAppId.get(steamAppId) : undefined;
    const featured = steamAppId ? featuredByAppId.get(steamAppId) : undefined;
    const chart = steamAppId ? mostPlayedByAppId.get(steamAppId) : undefined;
    const created: GameDiscoveryItem = {
      title: detail?.name || featured?.name || title,
      steamAppId: steamAppId ?? null,
      storeUrl: detail?.storeUrl ?? featured?.storeUrl ?? null,
      capsuleImage:
        detail?.headerImage ??
        featured?.largeCapsuleImage ??
        featured?.smallCapsuleImage ??
        null,
      score: 0,
      playVsWatchLabel: '話題上昇中',
      isHiddenGem: false,
      twitchChannels: null,
      twitchTotalViewers: null,
      twitchMedianViewers: null,
      twitchContinuityDays: null,
      twitchClipViews: null,
      steamRank: chart?.rank ?? null,
      steamJpTopSellerRank: steamAppId ? (jpTopSellerRankByAppId.get(steamAppId) ?? null) : null,
      steamCurrentPlayers: detail?.currentPlayers ?? null,
      steamPriceYen: detail?.priceYen ?? featured?.finalPriceYen ?? null,
      steamDiscountPercent: detail?.discountPercent ?? featured?.discountPercent ?? null,
      steamHasDemo: detail?.hasDemo ?? false,
      steamComingSoon: detail?.comingSoon ?? featured?.category === 'coming_soon',
      steamPositiveRatioPct: detail?.reviews?.positiveRatioPct ?? null,
      steamTotalReviews: detail?.reviews?.totalReviews ?? null,
      steamRecentUp: detail?.reviews?.recentUp ?? null,
      rssMentions: countRssMentions(title, feeds),
      genres: detail?.genres ?? [],
      shortDescription: detail?.shortDescription ?? null,
      notes: [],
    };
    itemsByKey.set(key, created);
    return created;
  };

  // Seed Twitch anonymous aggregates
  for (const tg of streamers.twitch.topGames) {
    const item = ensureItem(tg.gameName, null);
    item.twitchChannels = tg.channelCount;
    item.twitchTotalViewers = tg.totalViewers;
    item.twitchMedianViewers = tg.medianViewers;
    item.twitchContinuityDays = tg.continuityDays7d;
    item.twitchClipViews = clipViewsByGameId.get(tg.gameId) ?? 0;
    if (tg.channelCount === 1 && tg.maxSingleChannelShare >= 0.9) {
      item.notes.push('単一チャンネル集中（案件・特番の可能性を考慮し補正）');
    }
  }

  // Seed Steam details & featured titles (including Japan topSellers)
  for (const detail of steam.appDetails) {
    ensureItem(detail.name, detail.appId);
  }
  for (const feat of [
    ...steam.topSellers.slice(0, 12),
    ...steam.specials.slice(0, 10),
    ...steam.newReleases,
    ...steam.comingSoon,
  ]) {
    ensureItem(feat.name, feat.appId);
  }

  const allItems = Array.from(itemsByKey.values())
    .filter((item) => !isNonGameSteamUtility(item.title, item.steamAppId, item.genres))
    .map((item) => ({
      ...item,
      steamJpTopSellerRank:
        item.steamAppId !== null
          ? (jpTopSellerRankByAppId.get(item.steamAppId) ?? item.steamJpTopSellerRank ?? null)
          : (item.steamJpTopSellerRank ?? null),
      playVsWatchLabel: resolvePlayVsWatchLabel(
        item.twitchChannels,
        item.steamCurrentPlayers,
        item.steamRank,
        item.steamAppId !== null
          ? (jpTopSellerRankByAppId.get(item.steamAppId) ?? item.steamJpTopSellerRank ?? null)
          : (item.steamJpTopSellerRank ?? null),
      ),
      isHiddenGem:
        item.steamTotalReviews !== null &&
        item.steamTotalReviews >= 20 &&
        item.steamTotalReviews <= 500 &&
        (item.steamPositiveRatioPct ?? 0) >= 85,
    }));

  // Axis 1: Popular — Japan-first (Steam JP topSellers + specials + acclaim + Twitch multi-channel + RSS)
  // Excludes poorly rated titles (<65% positive) and damps overseas-only F2P without JP signals.
  // YouTube remains strictly isolated per YouTube API policy III.E.2 / III.E.4.h.
  const popularGames = normalizeScoresTo100(
    allItems
      .filter((item) => item.steamPositiveRatioPct === null || item.steamPositiveRatioPct >= 65)
      .map((item) => {
        const ch = item.twitchChannels ?? 0;
        const median = item.twitchMedianViewers ?? 0;
        const singlePenalty = ch === 1 ? 0.35 : 1.0;
        const twitchScore =
          ch > 0 ? (Math.log1p(ch) * 28 + Math.log1p(median) * 4) * singlePenalty : 0;
        const jpRank = item.steamJpTopSellerRank ?? null;
        const jpTopSellerScore = jpRank !== null ? Math.max(12, (16 - jpRank) * 4.2) : 0;
        const isJpSpecial = item.steamAppId !== null && specialAppIds.has(item.steamAppId);
        const jpSpecialBonus = isJpSpecial ? 18 : 0;
        const qualityBonus =
          item.steamPositiveRatioPct !== null && item.steamPositiveRatioPct >= 80
            ? (item.steamPositiveRatioPct - 75) * 0.8
            : 0;
        const rawGlobalSteam =
          (item.steamRank !== null ? Math.max(0, 25 - item.steamRank) * 0.7 : 0) +
          (item.steamCurrentPlayers !== null ? Math.log1p(item.steamCurrentPlayers) * 2.8 : 0);
        const hasJpSignal = jpRank !== null || isJpSpecial || item.rssMentions > 0 || ch > 0;
        const globalSteamScore = hasJpSignal ? rawGlobalSteam : rawGlobalSteam * 0.45;
        const rssScore = Math.min(24, item.rssMentions * 6);
        const score =
          Math.round(
            (twitchScore + jpTopSellerScore + jpSpecialBonus + qualityBonus + globalSteamScore + rssScore) *
              10,
          ) / 10;
        return { ...item, score };
      })
      .filter((i) => i.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10),
  );

  // Axis 2: Want to Play (New releases, coming soon, demo, RSS buzz, streaming adoption)
  const wantToPlayGames = normalizeScoresTo100(
    allItems
      .map((item) => {
        const isNew = steam.newReleases.some((n) => n.appId === item.steamAppId);
        const score =
          (item.steamHasDemo ? 35 : 0) +
          (item.steamComingSoon ? 28 : 0) +
          (isNew ? 24 : 0) +
          item.rssMentions * 12 +
          ((item.twitchChannels ?? 0) >= 3 ? 15 : 0) +
          (item.steamRecentUp !== null && item.steamRecentUp >= 50 ? 10 : 0);
        return { ...item, score: Math.round(score * 10) / 10 };
      })
      .filter((i) => i.score >= 20)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10),
  );

  // Axis 3: Interesting & Hidden Gems (Steam appreviewhistogram positive ratio + Twitch continuity/clips + discount)
  const hiddenGemsAndInteresting = normalizeScoresTo100(
    allItems
      .map((item) => {
        const ratingScore =
          item.steamPositiveRatioPct !== null ? Math.max(0, item.steamPositiveRatioPct - 50) * 1.5 : 0;
        const gemBonus = item.isHiddenGem ? 35 : 0;
        const continuityScore = (item.twitchContinuityDays ?? 0) * 5;
        const clipScore = item.twitchClipViews ? Math.log1p(item.twitchClipViews) * 2.5 : 0;
        const discountBonus = (item.steamDiscountPercent ?? 0) >= 30 ? 10 : 0;
        const score =
          Math.round((ratingScore + gemBonus + continuityScore + clipScore + discountBonus) * 10) / 10;
        return { ...item, score };
      })
      .filter((i) => i.steamPositiveRatioPct !== null || (i.twitchContinuityDays ?? 0) >= 2)
      .sort((a, b) => {
        if (a.isHiddenGem !== b.isHiddenGem) return a.isHiddenGem ? -1 : 1;
        return b.score - a.score;
      })
      .slice(0, 10),
  );

  const youtubeStandaloneHighlights = streamers.youtubeStandalone.items
    .map((item) => ({
      ...item,
      matchedGame: item.matchedGame ?? matchGameTitleFromText(item.title),
    }))
    .filter((item) => !isNonGameYoutubeEntry(item.title, item.url, item.matchedGame))
    .slice(0, 12);

  const saleHighlights = [...steam.specials]
    .filter((s) => !isNonGameSteamUtility(s.name, s.appId, []))
    .slice(0, 10);

  return {
    asOfDateJst,
    twitchActive,
    popularGames,
    wantToPlayGames,
    hiddenGemsAndInteresting,
    saleHighlights,
    // Strictly standalone per YouTube API policy — NEVER mixed into scores above
    youtubeStandaloneHighlights,
  };
}

const NON_GAME_NEWS_NOISE_PATTERN =
  /【コスプレ】|コスプレ|レイヤー|Kindle|電子書籍|マンガ|漫画|コミック|プライズ|ぬいぐるみ|マスコット|ドラえもん|仮面ライダー|戦隊|一番くじ|フィギュア|カプセルトイ|ガチャガチャ/i;

export function filterCleanGameNewsItems(
  items: AnimeGameFeedItem[],
  maxCount = 8,
): AnimeGameFeedItem[] {
  const seen = new Set<string>();
  const cleaned: AnimeGameFeedItem[] = [];
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || typeof item.title !== 'string') continue;
    if (NON_GAME_NEWS_NOISE_PATTERN.test(item.title)) continue;
    const key = normalizeGameKey(item.title).slice(0, 16);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    cleaned.push(item);
    if (cleaned.length >= maxCount) break;
  }
  return cleaned;
}

const NON_GAME_NICO_VIDEO_PATTERN =
  /替え歌|歌ってみた|総選挙|ラジオ|雑談|クリスマス特別企画/i;

export function filterCleanNiconicoGameVideos(
  items: NiconicoVideoMetric[],
  maxCount = 10,
): NiconicoVideoMetric[] {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item && typeof item.title === 'string' && !NON_GAME_NICO_VIDEO_PATTERN.test(item.title))
    .slice(0, maxCount);
}
