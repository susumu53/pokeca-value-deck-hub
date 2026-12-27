import fs from 'node:fs';
import path from 'node:path';
import {
  AffiliateConfig,
  buildAffiliateAmazonUrl,
  getActiveVodAffiliateOffers,
  getMediaBuybackAffiliateOffers,
  hasAmazonAffiliate,
  hasRakutenAffiliate,
  hasYahooAffiliate,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';
import {
  AnimeVisualFeatureCard,
  BroadcastGuideCardInput,
  OfficialVideoEmbedItem,
  PokecaHighlightCard,
  renderAnimeGoodsAffiliateBox,
  renderAnimeNewsWeekendShowcase,
  renderAnimeRankingCards,
  renderAnimeRankingShowcase,
  renderAnimeSpotlightCards,
  renderAnimeSpotlightDeepDive,
  renderAnimeVisualFeatureCards,
  renderBroadcastGuideShowcase,
  renderBroadcastScheduleTable,
  renderCommerceProductGallery,
  renderGameRankingShowcase,
  renderGamingGearAffiliateBox,
  renderMediaBuybackAffiliateBox,
  renderMediaEyecatchBanner,
  renderMediaHeroBanner,
  renderNetflixTable,
  renderNewsLinkList,
  renderNiconicoTable,
  renderOfficialVideoGallery,
  renderPokecaPhotoGallery,
  renderRelatedArticlesBox,
  renderSectionVisualBanner,
  renderSpotlightFanRecommendations,
  renderSteamDiscoveryCards,
  renderSteamSaleTable,
  renderTwitchGameTable,
  renderVodComparisonBox,
  renderYoutubeStandaloneSection,
} from '@/blog/animeGameTemplates';
import {
  FaqItem,
  renderFaqMicrodataSection,
  wrapWithArticleMicrodata,
} from '@/blog/structuredData';
import {
  renderStrongestCharacterDeepDive,
  renderStrongestMatchupShowcase,
  renderStrongestRankingShowcase,
} from '@/blog/strongestAnimeTemplates';
import {
  renderBeautyCharacterDeepDive,
  renderBeautyRankingShowcase,
} from '@/blog/beautyAnimeTemplates';
import {
  BEAUTY_RANKING_THEMES,
  calculateBeautyTotalScore,
  loadBeautyCharacterRegistry,
  resolveBeautyScoreRank,
} from '@/data/beautyAnimeCharacters';
import {
  calculateStrongestTotalScore,
  getStrongestCharacterById,
  loadStrongestCharacterRegistry,
  resolveStrongestScoreRank,
  STRONGEST_RANKING_THEMES,
} from '@/data/strongestAnimeCharacters';
import {
  buildMediaDisclaimerHtml,
  buildPrDisclosureHtml,
  escapeHtml,
} from '@/blog/compliance';
import {
  buildRuleBasedCommentary,
  GeminiEnhanceOptions,
  generateAnimeNewsDigest,
  generateEditorialCommentary,
  generateSpotlightDeepDive,
} from '@/blog/geminiEnhancer';
import {
  renderKpiGrid,
  renderQuickSummaryBox,
  renderSectionHeading,
  renderTableOfContents,
} from '@/blog/htmlTemplates';
import {
  PublishHistory,
  readPublishHistory,
  selectNextAnimeForSpotlight,
  selectNextByArticleTypeKey,
} from '@/blog/publishHistory';
import { buildSlotDedupeKey } from '@/blog/scheduleRouter';
import { getSectionBannerUrl } from '@/blog/thumbnailStore';
import {
  AnimeGameArticleType,
  EditorialContext,
  EditorialFeaturedItemInput,
  GeneratedArticle,
} from '@/blog/types';
import {
  clusterAnimeNewsTopics,
  pickDistinctRecentOfficialPvs,
} from '@/lib/animeNewsDigest';
import {
  buildCompositeAnimeRanking,
  cleanRankingDisplayTitle,
  normalizeAnimeTitle,
} from '@/lib/animeRanking';
import {
  extractAnimeTitleFromVideoTitle,
  isFreeOfficialAnimePvCandidate,
  resolveNextAniListSeason,
  scoreAnimeYoutubePvEntry,
} from '@/lib/animeSync';
import {
  buildGameDiscoveryReport,
  filterCleanGameNewsItems,
  filterCleanNiconicoGameVideos,
} from '@/lib/gameDiscovery';
import {
  extractCleanDisplayTitle,
  isProductRelevantToWork,
  normalizeAnimeWorkKey,
} from '@/lib/mediaCommerceCore.mjs';
import { getLogicalCards, getPhysicalCards } from '@/lib/repository';
import {
  AnimeGameFeedsSnapshot,
  AnimeRankingEntry,
  AnimeSourcesSnapshot,
  AnimeWorkProfile,
  ContentDomain,
  GameDiscoveryItem,
  GameStreamersSnapshot,
  MediaCommerceItem,
  MediaCommerceSnapshot,
  NetflixTop10Entry,
  SteamStoreSnapshot,
  SyoboiBroadcastItem,
  YoutubeStreamerVideoItem,
} from '@/types/animeGame';

export interface SectionBannerUrls {
  animeRanking?: string | null;
  animeGoods?: string | null;
  gameRadar?: string | null;
  buybackGuide?: string | null;
}

export interface AnimeGameDataBundle {
  animeSources: AnimeSourcesSnapshot;
  feeds: AnimeGameFeedsSnapshot;
  gameStreamers: GameStreamersSnapshot;
  steam: SteamStoreSnapshot;
  mediaCommerce?: MediaCommerceSnapshot;
  pokecaHighlightCards?: PokecaHighlightCard[];
}

function readJsonOrFallback<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

export function loadEmptyAnimeGameBundle(fetchedAt = new Date().toISOString()): AnimeGameDataBundle {
  return {
    animeSources: {
      fetchedAt,
      annict: { status: 'skipped-no-token', works: [] },
      syoboi: { status: 'error', todayTomorrow: [], highlights7Days: [] },
      netflix: { status: 'error', japanTop10: [], globalNonEnglishTop10: [] },
      niconico: { status: 'error', byViews: [], byComments: [] },
      kitsu: { status: 'error', trending: [] },
      youtubePvCache: { status: 'skipped-no-key', entries: [] },
      workProfiles: {},
    },
    feeds: {
      fetchedAt,
      sourceCount: 0,
      statuses: [],
      animeItems: [],
      gameItems: [],
    },
    gameStreamers: {
      fetchedAt,
      twitch: {
        status: 'skipped-no-credentials',
        language: 'ja',
        topGames: [],
        clips: [],
        gameContinuityHistory: {},
      },
      youtubeStandalone: { status: 'error', enrichedWithApi: false, items: [] },
      niconicoGameVideos: { status: 'error', byViews: [], byComments: [] },
    },
    steam: {
      fetchedAt,
      status: 'error',
      specials: [],
      topSellers: [],
      newReleases: [],
      comingSoon: [],
      mostPlayed: [],
      appDetails: [],
    },
    mediaCommerce: {
      fetchedAt,
      status: 'skipped-no-appid',
      animeItems: [],
      gameItems: [],
    },
    pokecaHighlightCards: [],
  };
}

function loadLivePokecaHighlightCards(affiliateConfig: AffiliateConfig): PokecaHighlightCard[] {
  try {
    const logicalMap = new Map(getLogicalCards().map((c) => [c.id, c]));
    const cards = getPhysicalCards()
      .filter((c) => {
        const ev = c.marketEvidence;
        return (
          ev?.isLive &&
          ev.sourceType === 'yahoo_api' &&
          typeof ev.thumbnailUrl === 'string' &&
          /^https:\/\/item-shopping\.c\.yimg\.jp\//i.test(ev.thumbnailUrl) &&
          typeof c.ungraded.shopMinPrice === 'number' &&
          c.ungraded.shopMinPrice > 0
        );
      })
      .sort((a, b) => (b.ungraded.shopMinPrice ?? 0) - (a.ungraded.shopMinPrice ?? 0));

    const preferredIds = [
      'sv8a-217-umbreon-sar',
      'sv8-132-pikachu-sar',
      'sv2d-096-iono-sar',
    ];
    const picked: typeof cards = [];
    for (const id of preferredIds) {
      const match = cards.find((c) => c.id === id);
      if (match) picked.push(match);
    }
    for (const card of cards) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.id === card.id)) picked.push(card);
    }

    return picked.slice(0, 3).map((card) => {
      const logical = logicalMap.get(card.logicalCardId);
      const name = logical?.name ?? card.id;
      const setInfo = `${card.setCode} ${card.cardNumber}`;
      const yahooUrl =
        card.marketEvidence?.evidenceUrl ??
        `https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(`ポケモンカード ${name} ${setInfo}`)}`;
      return {
        name,
        setInfo,
        priceYen: card.ungraded.shopMinPrice ?? 0,
        imageUrl: card.marketEvidence!.thumbnailUrl!,
        yahooUrl,
        amazonUrl: buildAffiliateAmazonUrl(`ポケモンカード ${name} ${setInfo}`, affiliateConfig),
      };
    });
  } catch {
    return [];
  }
}

export function loadLiveAnimeGameBundle(
  rootDir: string = process.cwd(),
  affiliateConfig?: AffiliateConfig,
): AnimeGameDataBundle {
  const empty = loadEmptyAnimeGameBundle();
  const dataDir = path.join(rootDir, 'src', 'data');
  return {
    animeSources: readJsonOrFallback(
      path.join(dataDir, 'liveAnimeSourcesSnapshot.json'),
      empty.animeSources,
    ),
    feeds: readJsonOrFallback(
      path.join(dataDir, 'liveAnimeGameFeedsSnapshot.json'),
      empty.feeds,
    ),
    gameStreamers: readJsonOrFallback(
      path.join(dataDir, 'liveGameStreamersSnapshot.json'),
      empty.gameStreamers,
    ),
    steam: readJsonOrFallback(
      path.join(dataDir, 'liveSteamSnapshot.json'),
      empty.steam,
    ),
    mediaCommerce: readJsonOrFallback(
      path.join(dataDir, 'liveMediaCommerceSnapshot.json'),
      empty.mediaCommerce!,
    ),
    pokecaHighlightCards: affiliateConfig
      ? loadLivePokecaHighlightCards(affiliateConfig)
      : [],
  };
}

const CATEGORY_MAP: Record<AnimeGameArticleType, string> = {
  'anime-work-spotlight': 'アニメ話題・トレンド',
  'anime-strongest-character': '最強アニメキャラ考察',
  'anime-strongest-ranking': '最強アニメキャラ考察',
  'anime-strongest-matchup': '最強アニメキャラ考察',
  'anime-beauty-character': '美人アニメキャラ特集',
  'anime-beauty-ranking': '美人アニメキャラ特集',
  'anime-morning-digest': 'アニメ最新ニュース',
  'anime-composite-ranking': '今期アニメランキング',
  'anime-vod-broadcast-guide': 'アニメ配信・放送ガイド',
  'upcoming-anime-watchlist': 'アニメ最新ニュース',
  'anime-niconico-netflix-trend': 'アニメ話題・トレンド',
  'game-streamer-popular': '配信人気ゲーム',
  'game-hidden-gems-and-sales': '隠れた名作・面白いゲーム',
  'game-want-to-play-radar': 'やってみたい新作・体験版',
  'game-streamer-buzz-digest': '隠れた名作・面白いゲーム',
  'weekly-anime-game-wrapup': '週次トレンドまとめ',
};

function resolveDomain(articleType: AnimeGameArticleType): ContentDomain {
  if (articleType === 'weekly-anime-game-wrapup') return 'cross';
  if (articleType.startsWith('anime-') || articleType === 'upcoming-anime-watchlist') return 'anime';
  return 'game';
}

function resolveSlot(articleType: AnimeGameArticleType): 'morning' | 'evening' {
  const domain = resolveDomain(articleType);
  return domain === 'anime' || domain === 'cross' ? 'morning' : 'evening';
}

const NOISE_SYOBOI_PATTERN =
  /特別編成|特番|放送休止|声優と夜あそび|関連特番|X年後の関係者たち|WEBラジオ|生配信|大忘年会/i;

function isNoiseSyoboiItem(item: SyoboiBroadcastItem, excludeReruns = true): boolean {
  const hay = `${item.title ?? ''} ${item.subTitle ?? ''}`;
  if (NOISE_SYOBOI_PATTERN.test(hay)) return true;
  if (excludeReruns && item.flagLabel === '再放送') return true;
  return false;
}

const KNOWN_NETFLIX_ENGLISH_ANIME_PATTERN =
  /apothecary|evangelion|fool night|one piece|attack on titan|hero academia|dandadan|frieren|jujutsu|demon slayer|kimetsu|spy\s*x\s*family|chainsaw|sakamoto|solo leveling|blue box|oshi no ko|re:zero|conan|dragon ball|bleach|hunter x hunter|one punch|death note|naruto|anime|アニメ/i;

function filterVerifiedAnimeNetflixEntries(
  entries: NetflixTop10Entry[],
  rankingEntries: AnimeRankingEntry[],
): NetflixTop10Entry[] {
  const knownKeys = new Set<string>(
    rankingEntries.map((r) => normalizeAnimeTitle(r.displayTitle)).filter((k) => k.length >= 2),
  );
  return entries.filter((entry) => {
    const title = entry.showTitle ?? '';
    const norm = normalizeAnimeTitle(title);
    if (knownKeys.has(norm)) return true;
    if (/[\u3040-\u30ff\u3400-\u9fff]/.test(title)) return true;
    if (KNOWN_NETFLIX_ENGLISH_ANIME_PATTERN.test(title)) return true;
    if (norm.length >= 4) {
      for (const k of knownKeys) {
        if (k.length >= 4 && (k.includes(norm) || norm.includes(k))) return true;
      }
    }
    return false;
  });
}

function summarizeYoutubeStreamerTopics(items: YoutubeStreamerVideoItem[]): string | undefined {
  if (items.length === 0) return undefined;
  const counts = new Map<string, { title: string; count: number; channels: Set<string> }>();
  for (const item of items) {
    const game = item.matchedGame?.canonicalTitle;
    if (!game || /特集$/.test(game)) continue;
    const entry = counts.get(game) ?? { title: game, count: 0, channels: new Set() };
    entry.count += 1;
    entry.channels.add(item.channelName);
    counts.set(game, entry);
  }
  const top = Array.from(counts.values())
    .sort((a, b) => b.channels.size - a.channels.size || b.count - a.count)
    .slice(0, 2);
  if (top.length === 0) return undefined;
  const parts = top.map((t) =>
    t.channels.size >= 2
      ? `『${t.title}』（${t.channels.size}名の配信者がプレイ）`
      : `『${t.title}』`,
  );
  return `直近の国内配信では ${parts.join(' や ')} が注目を集めています。気になったタイトルは公式動画から雰囲気を覗いてみてください。`;
}

interface SpotlightAnimeProfile {
  workKey: string;
  displayTitle: string;
  badge: string;
  broadcastInfo: string;
  hasSchedule: boolean;
  appealText: string;
  jaSummary: string | null;
  genres: string[];
  episodeInfo: string | null;
  latestEpisodeTitle: string | null;
  wikipediaUsed: boolean;
  episodeCountHint: number;
  ratingHint: number | null;
  niconicoViewsHint: number | null;
  niconicoCommentRatioHint: number | null;
  products: MediaCommerceItem[];
  youtubeVideos: OfficialVideoEmbedItem[];
  niconicoVideos: OfficialVideoEmbedItem[];
  scheduleItems: SyoboiBroadcastItem[];
}

function formatAnimeEpisodeInfo(profile?: AnimeWorkProfile | null): string | null {
  if (!profile) return null;
  const subtypeLabel =
    profile.subtype === 'TV'
      ? 'TVアニメ'
      : profile.subtype === 'ONA'
        ? '配信アニメ'
        : profile.subtype === 'movie'
          ? '劇場版'
          : profile.subtype === 'OVA'
            ? 'OVA'
            : null;
  const epLabel =
    typeof profile.episodeCount === 'number' && profile.episodeCount > 0
      ? profile.status === 'current'
        ? `全${profile.episodeCount}話・放送中`
        : profile.status === 'finished'
          ? `全${profile.episodeCount}話`
          : `全${profile.episodeCount}話予定`
      : profile.status === 'current'
        ? '放送中'
        : profile.status === 'upcoming'
          ? '放送予定'
          : null;
  const parts = [subtypeLabel, epLabel].filter(Boolean);
  return parts.length > 0 ? parts.join('・') : null;
}

function extractEpisodeSnippetFromNicoTitle(videoTitle: string): string | null {
  const match = videoTitle.match(/(第\s*\d+\s*話(?:[「『][^」』]{1,28}[」』])?)/);
  if (!match) return null;
  return match[1].replace(/\s+/g, '');
}

function lookupAnimeWorkProfile(
  rawTitle: string,
  workProfiles: Record<string, AnimeWorkProfile>,
): AnimeWorkProfile | null {
  const key = normalizeAnimeWorkKey(extractCleanDisplayTitle(rawTitle));
  if (key && workProfiles[key]) return workProfiles[key];
  const norm = normalizeAnimeTitle(rawTitle);
  if (norm && workProfiles[norm]) return workProfiles[norm];
  if (key && key.length >= 3) {
    for (const [k, v] of Object.entries(workProfiles)) {
      if (k.length >= 3 && (k === key || k.includes(key) || key.includes(k))) {
        return v;
      }
      const vNorm = normalizeAnimeTitle(v?.title ?? '');
      if (vNorm && norm && vNorm.length >= 3 && (vNorm === norm || vNorm.startsWith(norm) || norm.startsWith(vNorm))) {
        return v;
      }
    }
  }
  return null;
}

function buildSpotlightAnimeProfiles(bundle: AnimeGameDataBundle): SpotlightAnimeProfile[] {
  const map = new Map<string, SpotlightAnimeProfile>();
  const galleries = bundle.mediaCommerce?.workGalleries ?? {};
  const fallbackAnimeItems = bundle.mediaCommerce?.animeItems ?? [];
  const workProfiles = bundle.animeSources.workProfiles ?? {};

  const ensureProfile = (rawTitle: string, badge = '注目アニメ'): SpotlightAnimeProfile | null => {
    if (!rawTitle || !/[\u3040-\u30ff\u3400-\u9fff]/.test(rawTitle)) return null;
    if (NOISE_SYOBOI_PATTERN.test(rawTitle)) return null;
    const displayTitle = extractCleanDisplayTitle(rawTitle);
    const workKey = normalizeAnimeWorkKey(displayTitle);
    if (!displayTitle || displayTitle.length < 2 || displayTitle.length > 34 || !workKey) return null;
    const existing = map.get(workKey);
    if (existing) return existing;

    const matchedProducts: MediaCommerceItem[] = [...(galleries[workKey] ?? [])].filter((item) =>
      isProductRelevantToWork(item.title, displayTitle),
    );
    if (matchedProducts.length === 0) {
      for (const item of fallbackAnimeItems) {
        if (isProductRelevantToWork(item.title, displayTitle)) {
          matchedProducts.push(item);
        }
      }
    }

    const workMeta = lookupAnimeWorkProfile(displayTitle, workProfiles);
    const episodeInfo = formatAnimeEpisodeInfo(workMeta);
    const created: SpotlightAnimeProfile = {
      workKey,
      displayTitle,
      badge,
      broadcastInfo: '',
      hasSchedule: false,
      appealText: workMeta?.jaSummary?.trim() || `『${displayTitle}』の注目ポイントと最新動向をまとめて紹介。`,
      jaSummary: workMeta?.jaSummary?.trim() || null,
      genres: Array.isArray(workMeta?.genres) ? workMeta!.genres.slice(0, 4) : [],
      episodeInfo,
      latestEpisodeTitle: null,
      wikipediaUsed: Boolean(workMeta?.jaSummary),
      episodeCountHint: 0,
      ratingHint: workMeta?.averageRating ?? null,
      niconicoViewsHint: null,
      niconicoCommentRatioHint: null,
      products: matchedProducts,
      youtubeVideos: [],
      niconicoVideos: [],
      scheduleItems: [],
    };
    map.set(workKey, created);
    return created;
  };

  // Seed from Syoboi broadcasts (excluding variety/specials/reruns)
  for (const b of [
    ...bundle.animeSources.syoboi.todayTomorrow,
    ...bundle.animeSources.syoboi.highlights7Days,
  ]) {
    if (isNoiseSyoboiItem(b, true)) continue;
    const profile = ensureProfile(b.title, b.flagLabel || '放送中・注目');
    if (!profile) continue;
    profile.scheduleItems.push(b);
    profile.hasSchedule = true;
    const epCount = b.subTitle
      ? b.subTitle.split('/').filter((s) => s.trim().startsWith('#')).length
      : 0;
    if (epCount > profile.episodeCountHint) profile.episodeCountHint = epCount;
    if (!profile.latestEpisodeTitle && b.episodeNumber && b.subTitle && epCount < 2) {
      const cleanSub = b.subTitle.replace(/\s+/g, ' ').trim();
      profile.latestEpisodeTitle =
        cleanSub.length > 32 ? `#${b.episodeNumber}「${cleanSub.slice(0, 31)}…」` : `#${b.episodeNumber}「${cleanSub}」`;
    }
    if (!profile.broadcastInfo) {
      const startLabel = /^\d{9,11}/.test(b.startAtIso)
        ? (() => {
            const d = new Date(Number(b.startAtIso.match(/^(\d{9,11})/)![1]) * 1000 + 9 * 3600 * 1000);
            return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
          })()
        : b.startAtIso.slice(5, 16).replace('T', ' ');
      profile.broadcastInfo = `${b.channelName} ／ ${startLabel} JST`;
    }
  }

  // Use Niconico metrics ONLY as buzz hints (never embed so... videos as they expire to paid!)
  for (const v of [
    ...bundle.animeSources.niconico.byViews,
    ...bundle.animeSources.niconico.byComments,
  ]) {
    const profile = ensureProfile(v.title, '実況コメント人気');
    if (!profile) continue;
    profile.niconicoViewsHint = Math.max(profile.niconicoViewsHint ?? 0, v.viewCounter);
    profile.niconicoCommentRatioHint = Math.max(
      profile.niconicoCommentRatioHint ?? 0,
      v.commentRatioPct,
    );
    if (!profile.latestEpisodeTitle) {
      profile.latestEpisodeTitle = extractEpisodeSnippetFromNicoTitle(v.title);
    }
  }

  // Attach verified FREE official YouTube PV videos only (re-filtered at runtime)
  for (const entry of bundle.animeSources.youtubePvCache.entries) {
    if (!isFreeOfficialAnimePvCandidate(entry.title, entry.channelTitle)) continue;
    const reExtracted = extractAnimeTitleFromVideoTitle(entry.title);
    if (!reExtracted) continue;
    const profile = ensureProfile(reExtracted, '無料公式PVあり');
    if (!profile) continue;
    if (!profile.youtubeVideos.some((ev) => ev.id === entry.videoId)) {
      profile.youtubeVideos.push({
        platform: 'youtube',
        id: entry.videoId,
        title: entry.title,
        channelName: entry.channelTitle,
      });
    }
  }

  // Attach Kitsu trending Japanese titles
  for (const k of bundle.animeSources.kitsu.trending) {
    if (!k.japaneseTitle) continue;
    const profile = ensureProfile(k.japaneseTitle, '海外でも高評価');
    if (!profile) continue;
    if (k.averageRating) profile.ratingHint = k.averageRating;
  }

  // Enrich appeal copy and subtitle from REAL available facts only
  const profiles = Array.from(map.values()).map((p) => {
    const subtitleBits: string[] = [];
    if (p.hasSchedule && p.broadcastInfo) subtitleBits.push(p.broadcastInfo);
    else if (p.niconicoViewsHint !== null && p.niconicoViewsHint > 0) {
      subtitleBits.push(`ニコニコ再生 ${p.niconicoViewsHint.toLocaleString('ja-JP')}回`);
    }
    if (p.latestEpisodeTitle) subtitleBits.push(`話題回: ${p.latestEpisodeTitle}`);
    if (!p.hasSchedule && p.episodeInfo) subtitleBits.push(p.episodeInfo);
    p.broadcastInfo = subtitleBits.join(' ／ ');

    const bits: string[] = [];
    if (p.jaSummary) {
      bits.push(p.jaSummary);
    }
    if (p.episodeCountHint >= 2) {
      bits.push(`直近で計${p.episodeCountHint}話分の放送・配信枠が組まれています。`);
    } else if (p.hasSchedule && p.scheduleItems[0]) {
      bits.push(`${p.scheduleItems[0].channelName}にて放送枠あり。`);
    }
    if (p.youtubeVideos.length > 0) {
      bits.push('無料視聴できる公式YouTube映像も公開中です。');
    }
    if (p.niconicoCommentRatioHint !== null && p.niconicoCommentRatioHint >= 15) {
      bits.push(`実況コメント率は ${p.niconicoCommentRatioHint}% と盛り上がりを見せています。`);
    } else if (p.niconicoViewsHint !== null && p.niconicoViewsHint >= 100000) {
      bits.push(`配信の再生数は ${p.niconicoViewsHint.toLocaleString('ja-JP')} 回超え。`);
    }
    if (p.ratingHint !== null) {
      bits.push(`海外ファン評価は平均 ${p.ratingHint.toFixed(1)} 点。`);
    }
    if (bits.length > 0) {
      p.appealText = bits.join(' ');
    }
    return p;
  });

  // Sort so works with real cover images + free official YouTube PV + summary come FIRST
  return profiles.sort((a, b) => {
    const scoreA =
      (a.products.length > 0 ? 50 + a.products.length * 10 : 0) +
      (a.youtubeVideos.length > 0 ? 40 : 0) +
      (a.jaSummary ? 20 : 0) +
      (a.scheduleItems.length > 0 ? 15 : 0) +
      ((a.niconicoCommentRatioHint ?? 0) >= 15 ? 10 : 0);
    const scoreB =
      (b.products.length > 0 ? 50 + b.products.length * 10 : 0) +
      (b.youtubeVideos.length > 0 ? 40 : 0) +
      (b.jaSummary ? 20 : 0) +
      (b.scheduleItems.length > 0 ? 15 : 0) +
      ((b.niconicoCommentRatioHint ?? 0) >= 15 ? 10 : 0);
    return scoreB - scoreA;
  });
}

function toVisualFeatureCards(
  profiles: SpotlightAnimeProfile[],
  itemReviews?: Record<string, import('@/blog/types').EditorialItemReview>,
): AnimeVisualFeatureCard[] {
  return profiles.map((p) => ({
    key: p.workKey,
    title: p.displayTitle,
    subtitle: p.broadcastInfo,
    appealText: p.appealText,
    badge: p.badge,
    genres: p.genres,
    episodeInfo: p.episodeInfo,
    imageUrl: p.products[0]?.imageUrl ?? null,
    priceYen: p.products[0]?.priceYen ?? null,
    yahooProductUrl: p.products[0]?.yahooUrl ?? null,
    review: itemReviews?.[p.workKey] ?? itemReviews?.[p.displayTitle] ?? null,
  }));
}

function pickOfficialYoutubeVideos(
  bundle: AnimeGameDataBundle,
  targetWorkKeys: string[] = [],
  limit = 2,
  excludeIds: Set<string> = new Set(),
): OfficialVideoEmbedItem[] {
  const candidates = bundle.animeSources.youtubePvCache.entries
    .filter((e) => e?.videoId && !excludeIds.has(e.videoId))
    .filter((e) => isFreeOfficialAnimePvCandidate(e.title, e.channelTitle))
    .map((e) => {
      const reExtracted = extractAnimeTitleFromVideoTitle(e.title);
      const workKey = reExtracted ? normalizeAnimeWorkKey(reExtracted) : '';
      const isDirectMatch =
        workKey.length >= 2 &&
        targetWorkKeys.some(
          (tk) => tk.length >= 2 && (tk === workKey || tk.includes(workKey) || workKey.includes(tk)),
        );
      return {
        entry: e,
        isDirectMatch,
        score: scoreAnimeYoutubePvEntry({ ...e, matchedTitle: reExtracted }),
      };
    })
    .sort((a, b) => {
      if (a.isDirectMatch !== b.isDirectMatch) return a.isDirectMatch ? -1 : 1;
      return b.score - a.score;
    });

  const picked: OfficialVideoEmbedItem[] = [];
  const usedIds = new Set<string>();
  const directMatches = candidates.filter((c) => c.isDirectMatch);
  const pool =
    directMatches.length > 0
      ? directMatches
      : candidates.filter((c) => c.score >= 50);

  for (const c of pool) {
    if (usedIds.has(c.entry.videoId)) continue;
    usedIds.add(c.entry.videoId);
    picked.push({
      platform: 'youtube',
      id: c.entry.videoId,
      title: c.entry.title,
      channelName: c.entry.channelTitle,
    });
    if (picked.length >= limit) break;
  }
  return picked;
}

function buildAnimeRankingFeaturedInputs(
  entries: AnimeRankingEntry[],
  metaByNormalizedTitle: Record<
    string,
    { genres?: string[]; episodeInfo?: string; latestEpisode?: string; jaSummary?: string | null }
  > = {},
): EditorialFeaturedItemInput[] {
  return entries.slice(0, 20).map((entry) => {
    const meta = metaByNormalizedTitle[entry.normalizedTitle] ?? metaByNormalizedTitle[entry.displayTitle];
    const bits: string[] = [];
    if (entry.netflixRank !== null) {
      bits.push(
        `Netflix日本最高${entry.netflixRank}位${entry.netflixWeeks && entry.netflixWeeks >= 2 ? `（累計${entry.netflixWeeks}週）` : ''}`,
      );
    }
    if (entry.niconicoViews !== null) {
      bits.push(`ニコニコ再生${entry.niconicoViews.toLocaleString('ja-JP')}回`);
    }
    if (entry.niconicoComments !== null && entry.niconicoViews && entry.niconicoViews > 0) {
      const ratio = Math.round((entry.niconicoComments / entry.niconicoViews) * 1000) / 10;
      bits.push(`コメント率${ratio}%`);
    }
    if (entry.rssMentions > 0) bits.push(`メディア言及${entry.rssMentions}件`);
    if (entry.bayesianScore !== null) bits.push(`海外評価${entry.bayesianScore}点`);
    return {
      key: entry.normalizedTitle,
      title: entry.displayTitle,
      meta: bits.join(' / ') || '複数プラットフォームで話題',
      description: meta?.jaSummary ?? undefined,
      genres: meta?.genres,
      episodeInfo: meta?.episodeInfo,
      latestEpisode: meta?.latestEpisode,
      tags: entry.sourceBadges,
    };
  });
}

function buildSpotlightFeaturedInputs(
  profiles: SpotlightAnimeProfile[],
): EditorialFeaturedItemInput[] {
  return profiles.slice(0, 8).map((p) => {
    const bits: string[] = [];
    if (p.hasSchedule && p.scheduleItems[0]) {
      bits.push(p.broadcastInfo);
    }
    if (p.episodeCountHint >= 2) bits.push(`直近計${p.episodeCountHint}話の放送・配信枠`);
    if (p.niconicoCommentRatioHint !== null) {
      bits.push(`コメント率${p.niconicoCommentRatioHint}%`);
    }
    if (p.niconicoViewsHint !== null) {
      bits.push(`再生${p.niconicoViewsHint.toLocaleString('ja-JP')}回`);
    }
    if (p.ratingHint !== null) bits.push(`海外評価${p.ratingHint.toFixed(1)}点`);
    const tags: string[] = [];
    if (p.youtubeVideos.length > 0) tags.push('公式PV');
    if (p.episodeCountHint >= 2) tags.push('一挙');
    if (p.badge.includes('最終回')) tags.push('最終回');
    if (p.ratingHint !== null) tags.push('海外高評価');
    return {
      key: p.workKey,
      title: p.displayTitle,
      meta: bits.join(' / ') || (p.episodeInfo ?? '放送・配信で注目中'),
      description: p.jaSummary ?? undefined,
      genres: p.genres,
      episodeInfo: p.episodeInfo ?? undefined,
      latestEpisode: p.latestEpisodeTitle ?? undefined,
      broadcastInfo: p.hasSchedule ? p.broadcastInfo : undefined,
      tags,
    };
  });
}

function buildGameFeaturedInputs(items: GameDiscoveryItem[]): EditorialFeaturedItemInput[] {
  return items.slice(0, 10).map((g) => {
    const bits: string[] = [];
    if (g.steamJpTopSellerRank !== null && g.steamJpTopSellerRank !== undefined) {
      bits.push(`Steam日本売上${g.steamJpTopSellerRank}位`);
    }
    if (g.steamRank !== null) bits.push(`Steam週間${g.steamRank}位`);
    if (g.steamCurrentPlayers !== null) {
      bits.push(`同接${g.steamCurrentPlayers.toLocaleString('ja-JP')}人`);
    }
    if (g.steamPositiveRatioPct !== null) {
      bits.push(`好評率${g.steamPositiveRatioPct}% (${(g.steamTotalReviews ?? 0).toLocaleString('ja-JP')}件)`);
    }
    if (g.steamDiscountPercent && g.steamDiscountPercent > 0) {
      bits.push(`${g.steamDiscountPercent}%OFF (${g.steamPriceYen?.toLocaleString('ja-JP')}円)`);
    } else if (g.steamPriceYen === 0) {
      bits.push('基本プレイ無料');
    } else if (g.steamPriceYen !== null) {
      bits.push(`${g.steamPriceYen.toLocaleString('ja-JP')}円`);
    }
    const tags: string[] = [];
    if (g.isHiddenGem) tags.push('隠れた良ゲー');
    if (g.steamHasDemo) tags.push('無料体験版');
    if ((g.steamDiscountPercent ?? 0) > 0) tags.push('セール中');
    return {
      key: g.steamAppId ? String(g.steamAppId) : g.title,
      title: g.title,
      meta: bits.join(' / ') || g.playVsWatchLabel,
      description: g.shortDescription ?? undefined,
      genres: g.genres,
      tags,
    };
  });
}

export async function generateAnimeGameArticle(params: {
  articleType: AnimeGameArticleType;
  asOfDateJst: string;
  affiliateConfig: AffiliateConfig;
  geminiOptions?: GeminiEnhanceOptions;
  bundle?: AnimeGameDataBundle;
  pokecaHighlightSummary?: string;
  eyecatchUrl?: string | null;
  fallbackEyecatchUrl?: string | null;
  sectionBanners?: SectionBannerUrls;
  targetAnime?: string;
  history?: PublishHistory;
}): Promise<Omit<GeneratedArticle, 'compliance'>> {
  const { articleType, asOfDateJst, affiliateConfig, geminiOptions } = params;
  const bundle = params.bundle ?? loadLiveAnimeGameBundle(process.cwd(), affiliateConfig);
  const banners: SectionBannerUrls = params.sectionBanners ?? {
    animeRanking: getSectionBannerUrl('banner-anime-ranking'),
    animeGoods: getSectionBannerUrl('banner-anime-goods'),
    gameRadar: getSectionBannerUrl('banner-game-radar'),
    buybackGuide: getSectionBannerUrl('banner-buyback-guide'),
  };
  const animeCommerce = bundle.mediaCommerce?.animeItems ?? [];
  const gameCommerce = bundle.mediaCommerce?.gameItems ?? [];
  const pokecaCards = bundle.pokecaHighlightCards ?? [];
  const domain = resolveDomain(articleType);
  const slot = resolveSlot(articleType);
  const categoryName = CATEGORY_MAP[articleType];

  const rankingLimit = articleType === 'anime-composite-ranking' ? 20 : 10;
  const animeRanking = buildCompositeAnimeRanking(
    bundle.animeSources,
    bundle.feeds,
    asOfDateJst,
    rankingLimit,
  );
  const spotlightProfiles = buildSpotlightAnimeProfiles(bundle);
  const workProfilesDict = bundle.animeSources.workProfiles ?? {};
  const hasWorkProfiles = Object.keys(workProfilesDict).some((k) =>
    Boolean(workProfilesDict[k]?.jaSummary || workProfilesDict[k]?.genres?.length),
  );
  const imageByNormalizedTitle: Record<string, { imageUrl: string; yahooUrl?: string }> = {};
  const metaByNormalizedTitle: Record<
    string,
    { genres?: string[]; episodeInfo?: string; latestEpisode?: string; jaSummary?: string | null }
  > = {};
  for (const p of spotlightProfiles) {
    if (p.products[0]?.imageUrl) {
      imageByNormalizedTitle[p.workKey] = {
        imageUrl: p.products[0].imageUrl,
        yahooUrl: p.products[0].yahooUrl,
      };
      imageByNormalizedTitle[p.displayTitle.toLowerCase()] = {
        imageUrl: p.products[0].imageUrl,
        yahooUrl: p.products[0].yahooUrl,
      };
    }
    const metaObj = {
      genres: p.genres,
      episodeInfo: p.episodeInfo ?? undefined,
      latestEpisode: p.latestEpisodeTitle ?? undefined,
      jaSummary: p.jaSummary,
    };
    metaByNormalizedTitle[p.workKey] = metaObj;
    metaByNormalizedTitle[p.displayTitle] = metaObj;
  }
  const anilistByNorm = new Map(
    (bundle.animeSources.anilist?.works ?? []).map((w) => [normalizeAnimeTitle(w.nativeTitle), w]),
  );
  const formatAniListEpisodeInfo = (w: { format?: string; episodes?: number | null; status?: string }): string | undefined => {
    const fmt =
      w.format === 'TV'
        ? 'TVアニメ'
        : w.format === 'ONA'
          ? '配信アニメ'
          : w.format === 'MOVIE'
            ? '劇場版'
            : w.format === 'OVA'
              ? 'OVA'
              : null;
    const ep =
      typeof w.episodes === 'number' && w.episodes > 0
        ? w.status === 'RELEASING'
          ? `全${w.episodes}話・放送中`
          : `全${w.episodes}話`
        : w.status === 'RELEASING'
          ? '放送中'
          : null;
    const parts = [fmt, ep].filter(Boolean);
    return parts.length > 0 ? parts.join('・') : undefined;
  };
  for (const entry of animeRanking.entries) {
    const existingMeta = metaByNormalizedTitle[entry.normalizedTitle];
    const anilistHit = anilistByNorm.get(entry.normalizedTitle);
    if (!existingMeta) {
      const wm = lookupAnimeWorkProfile(entry.displayTitle, workProfilesDict);
      const epInfo = (wm ? formatAnimeEpisodeInfo(wm) : null) ?? (anilistHit ? formatAniListEpisodeInfo(anilistHit) : undefined);
      if (wm || epInfo) {
        metaByNormalizedTitle[entry.normalizedTitle] = {
          genres: wm?.genres ?? [],
          episodeInfo: epInfo,
          jaSummary: wm?.jaSummary ?? null,
        };
      }
    } else if (!existingMeta.episodeInfo && anilistHit) {
      existingMeta.episodeInfo = formatAniListEpisodeInfo(anilistHit);
    }
  }
  const gameDiscovery = buildGameDiscoveryReport(
    bundle.gameStreamers,
    bundle.steam,
    bundle.feeds,
    asOfDateJst,
  );

  let targetAnimeKey: string | undefined;
  let featuredEyecatch: {
    imageUrl: string;
    linkUrl?: string | null;
    fit: 'cover' | 'contain';
    isAffiliateLink: boolean;
    creditLabel: string;
    source: 'featured-anime' | 'featured-game';
  } | null = null;

  const makeAnimeProductEyecatch = (
    item?: { imageUrl?: string | null; yahooUrl?: string | null } | null,
  ): typeof featuredEyecatch => {
    const img = item?.imageUrl?.trim() ?? '';
    if (!/^https:\/\/item-shopping\.c\.yimg\.jp\//i.test(img)) return null;
    const rawLink = item?.yahooUrl?.trim() ?? '';
    const safeLink = rawLink ? wrapYahooAffiliateUrl(rawLink, affiliateConfig) : null;
    return {
      imageUrl: img,
      linkUrl: safeLink,
      fit: 'contain',
      isAffiliateLink: Boolean(safeLink),
      creditLabel: '[PR] 紹介作品アイテム（Yahoo!ショッピング）',
      source: 'featured-anime',
    };
  };

  const makeSteamGameEyecatch = (
    imageUrl?: string | null,
    storeUrl?: string | null,
  ): typeof featuredEyecatch => {
    const img = imageUrl?.trim() ?? '';
    if (!/^https:\/\/[a-z0-9.-]*steamstatic\.com\//i.test(img)) return null;
    return {
      imageUrl: img,
      linkUrl: storeUrl?.trim() || null,
      fit: 'cover',
      isAffiliateLink: false,
      creditLabel: '画像: Steam公式ストア',
      source: 'featured-game',
    };
  };

  const findFirstRankingAnimeEyecatch = (): typeof featuredEyecatch => {
    for (const entry of animeRanking.entries) {
      const matched =
        imageByNormalizedTitle[entry.normalizedTitle] ??
        imageByNormalizedTitle[entry.displayTitle.toLowerCase()];
      const ec = makeAnimeProductEyecatch(matched);
      if (ec) return ec;
    }
    return null;
  };

  let title = '';
  let keywords: string[] = [];
  let heroTitle = '';
  let heroSubtitle = '';
  let accentHex = domain === 'anime' ? '#6366f1' : domain === 'game' ? '#0284c7' : '#f59e0b';
  let summaryPoints: string[] = [];
  let tocItems: Array<{ id: string; label: string }> = [];
  let kpis: Array<{ label: string; value: string; subtext?: string; accentColor?: string }> = [];
  let sectionsHtml: string[] = [];
  let includesYoutubeStandalone = false;
  let sourceNotes: string[] = [];
  let faqItems: FaqItem[] = [];
  let isMinimalRankingLayout = false;

  const hasActiveVod = getActiveVodAffiliateOffers(affiliateConfig).length > 0;
  const hasGearAffiliate = hasAmazonAffiliate(affiliateConfig) || hasYahooAffiliate(affiliateConfig);
  const hasGoodsAffiliate = hasGearAffiliate || hasRakutenAffiliate(affiliateConfig);
  const hasActiveBuyback = getMediaBuybackAffiliateOffers(affiliateConfig, domain === 'pokeca' ? 'cross' : domain).length > 0;

  const animeCommerceBlock = (limit = 6, heading = '話題アニメの原作コミック・Blu-ray・関連グッズ', fallbackKw = '今期アニメ 原作コミック') => {
    if (!hasGoodsAffiliate) return [];
    return [
      renderSectionHeading('原作コミック・Blu-ray・フィギュア検索', 'PR: Yahoo!ショッピング実測＆Amazon', 'sec-anime-goods'),
      renderSectionVisualBanner(banners.animeGoods, '話題アニメの原作・円盤・フィギュア特集', 'ANIME SHOPPING GUIDE'),
      animeCommerce.length > 0
        ? renderCommerceProductGallery(animeCommerce.slice(0, limit), heading, affiliateConfig, '#6366f1')
        : renderAnimeGoodsAffiliateBox(fallbackKw, affiliateConfig),
    ];
  };

  const gameCommerceBlock = (limit = 6, heading = '配信・ゲームプレイにおすすめの周辺機器＆ソフト') => {
    if (!hasGearAffiliate) return [];
    return [
      renderSectionHeading('おすすめゲーミング周辺機器・注目ソフト', 'PR: Yahoo!ショッピング実測＆Amazon', 'sec-gear'),
      gameCommerce.length > 0
        ? renderCommerceProductGallery(gameCommerce.slice(0, limit), heading, affiliateConfig, '#0284c7')
        : renderGamingGearAffiliateBox(affiliateConfig),
    ];
  };

  const imageAttrNote =
    '画像出典: 独自制作インフォグラフィック / Yahoo!ショッピング商品検索API V3（公式ECサムネイル） / Steam Storefront API（公式ストアリンク付き）';
  const cleanTodayTomorrow = bundle.animeSources.syoboi.todayTomorrow.filter(
    (item) => !isNoiseSyoboiItem(item, true),
  );
  const cleanHighlights7Days = bundle.animeSources.syoboi.highlights7Days.filter(
    (item) => !isNoiseSyoboiItem(item, true),
  );
  const verifiedNetflixJp = filterVerifiedAnimeNetflixEntries(
    bundle.animeSources.netflix.japanTop10,
    animeRanking.entries,
  );
  const verifiedNetflixGlobal = filterVerifiedAnimeNetflixEntries(
    bundle.animeSources.netflix.globalNonEnglishTop10,
    animeRanking.entries,
  );
  const ytStreamerSummaryNote = summarizeYoutubeStreamerTopics(
    gameDiscovery.youtubeStandaloneHighlights,
  );
  const defaultRiskFactors = [
    '各サービスの配信予定・価格・セール終了日時は変動する場合があります。最新情報は公式リンク先でご確認ください。',
  ];
  const runMediaCommentary = async (paramsForAi: {
    headline: string;
    highlights: string[];
    featuredItems?: EditorialFeaturedItemInput[];
    newsHeadlines?: string[];
    streamerTopics?: string[];
    metricsSummary?: Record<string, string | number | null>;
  }) =>
    generateEditorialCommentary(
      {
        articleType,
        asOfDateJst,
        headline: paramsForAi.headline,
        domain,
        metricsSummary: paramsForAi.metricsSummary ?? {
          animeCount: animeRanking.entries.length,
          gamePopularCount: gameDiscovery.popularGames.length,
          steamSalesCount: gameDiscovery.saleHighlights.length,
          youtubeStandaloneCount: gameDiscovery.youtubeStandaloneHighlights.length,
        },
        highlights: paramsForAi.highlights,
        featuredItems: paramsForAi.featuredItems,
        newsHeadlines: paramsForAi.newsHeadlines,
        streamerTopics: paramsForAi.streamerTopics,
        riskFactors: defaultRiskFactors,
      },
      geminiOptions,
    );

  let commentary: Awaited<ReturnType<typeof generateEditorialCommentary>>;

  const anilistWorksAll = bundle.animeSources.anilist?.works ?? [];
  const resolveOfficialPvForWork = (
    displayTitle: string,
    normalizedTitle: string,
    usedPvIds: Set<string>,
  ): OfficialVideoEmbedItem | null => {
    let picked: OfficialVideoEmbedItem | null = null;
    const wp = lookupAnimeWorkProfile(displayTitle, workProfilesDict);
    if (wp?.officialTrailer?.videoId && !usedPvIds.has(wp.officialTrailer.videoId)) {
      picked = {
        platform: 'youtube',
        id: wp.officialTrailer.videoId,
        title: wp.officialTrailer.title,
        channelName: wp.officialTrailer.channelName,
      };
    }
    if (!picked && normalizedTitle.length >= 3) {
      const isMovie = /劇場版|映画/.test(displayTitle);
      const altWp = Object.values(workProfilesDict).find((cand) => {
        if (!cand?.officialTrailer?.videoId || usedPvIds.has(cand.officialTrailer.videoId)) return false;
        if (/劇場版|映画/.test(cand.title) !== isMovie) return false;
        const cNorm = normalizeAnimeTitle(cand.title);
        if (!cNorm || cNorm.length < 3) return false;
        return (
          cNorm === normalizedTitle ||
          (cNorm.length >= 4 && normalizedTitle.startsWith(cNorm)) ||
          (normalizedTitle.length >= 4 && cNorm.startsWith(normalizedTitle))
        );
      });
      if (altWp?.officialTrailer?.videoId) {
        picked = {
          platform: 'youtube',
          id: altWp.officialTrailer.videoId,
          title: altWp.officialTrailer.title,
          channelName: altWp.officialTrailer.channelName,
        };
      }
    }
    if (!picked) {
      const rssMatched = pickOfficialYoutubeVideos(bundle, [normalizedTitle], 1);
      const entryPrefix = displayTitle.slice(0, 4);
      if (
        rssMatched[0] &&
        !usedPvIds.has(rssMatched[0].id) &&
        entryPrefix.length >= 2 &&
        rssMatched[0].title.includes(entryPrefix)
      ) {
        picked = rssMatched[0];
      }
    }
    if (!picked) {
      const isMovie = /劇場版|映画/.test(displayTitle);
      const aliHit = anilistWorksAll.find((w) => {
        if (!w?.trailerYoutubeId || usedPvIds.has(w.trailerYoutubeId)) return false;
        if (/劇場版|映画/.test(w.nativeTitle) !== isMovie) return false;
        const wNorm = normalizeAnimeTitle(w.nativeTitle);
        if (!wNorm) return false;
        if (wNorm === normalizedTitle) return true;
        return (
          wNorm.length >= 6 &&
          normalizedTitle.length >= 6 &&
          (wNorm.startsWith(normalizedTitle) || normalizedTitle.startsWith(wNorm))
        );
      });
      if (aliHit?.trailerYoutubeId) {
        picked = {
          platform: 'youtube',
          id: aliHit.trailerYoutubeId,
          title: `${displayTitle} 公式PV`,
          channelName: '公式YouTube',
        };
      }
    }
    if (picked) {
      usedPvIds.add(picked.id);
    }
    return picked;
  };

  if (articleType === 'anime-work-spotlight') {
    isMinimalRankingLayout = true;
    const emptyHistory: PublishHistory = params.history ?? { records: [] };
    const picked =
      selectNextAnimeForSpotlight(spotlightProfiles, emptyHistory, params.targetAnime) ?? {
        workKey: 'featured-anime',
        displayTitle: animeRanking.entries[0]?.displayTitle ?? '今期注目アニメ',
        badge: '注目アニメ',
        broadcastInfo: '',
        hasSchedule: false,
        appealText: '無料で観られる公式PVとあわせてチェックしたい注目アニメ作品です。',
        jaSummary: null,
        genres: [],
        episodeInfo: null,
        latestEpisodeTitle: null,
        wikipediaUsed: false,
        episodeCountHint: 0,
        ratingHint: null,
        niconicoViewsHint: null,
        niconicoCommentRatioHint: null,
        products: [],
        youtubeVideos: [],
        niconicoVideos: [],
        scheduleItems: [],
      };
    targetAnimeKey = picked.workKey;
    featuredEyecatch = makeAnimeProductEyecatch(picked.products[0]);
    accentHex = '#f43f5e';
    const fullSpotlightTitle = `【アニメ紹介】『${picked.displayTitle}』の評判・感想・あらすじ＆どこで見れる？声優/見どころ徹底解説`;
    title =
      fullSpotlightTitle.length <= 110
        ? fullSpotlightTitle
        : `【アニメ紹介】『${picked.displayTitle}』の評判・あらすじ＆どこで見れる？徹底解説`;
    keywords = [picked.displayTitle, 'アニメ評価', '評判', 'あらすじ', '声優', '公式PV', 'どこで見れる'];
    heroTitle = `『${picked.displayTitle}』評価・評判＆徹底紹介`;
    heroSubtitle =
      picked.genres.length > 0
        ? `${picked.genres.slice(0, 3).join('・')}${picked.episodeInfo ? `｜${picked.episodeInfo}` : ''}｜視聴者スコア分布・完走率・好評点と注意点`
        : '1作品を深く掘り下げ｜一般視聴者の評価分布・盛り上がり回・好評点と注意点';

    const pickedNorm = normalizeAnimeTitle(picked.displayTitle);
    const pickedBaseNorm = normalizeAnimeTitle(cleanRankingDisplayTitle(picked.displayTitle));
    const pickedProfile = lookupAnimeWorkProfile(picked.displayTitle, workProfilesDict);
    const dossier = pickedProfile?.dossier ?? null;
    const rankingHit = animeRanking.entries.find(
      (e) =>
        e.normalizedTitle === pickedNorm ||
        (pickedNorm.length >= 4 && (e.normalizedTitle.includes(pickedNorm) || pickedNorm.includes(e.normalizedTitle))),
    );
    const annictHit = (bundle.animeSources.annict?.works ?? []).find((w) => {
      const wn = normalizeAnimeTitle(w.title);
      if (wn === pickedNorm) return true;
      const wb = normalizeAnimeTitle(cleanRankingDisplayTitle(w.title));
      return pickedBaseNorm.length >= 3 && wb.length >= 3 && wb === pickedBaseNorm;
    });
    const officialSiteUrl =
      dossier?.officialSiteUrl ??
      rankingHit?.officialSiteUrl ??
      annictHit?.officialSiteUrl ??
      picked.scheduleItems.find((s) => Boolean(s.url))?.url ??
      null;

    const usedPvIds = new Set<string>();
    const dossierVideos: OfficialVideoEmbedItem[] = (dossier?.officialVideos ?? []).map((v) => ({
      platform: 'youtube' as const,
      id: v.videoId,
      title: v.title,
      channelName: v.channelName ?? '公式YouTube',
    }));
    const fallbackPv =
      picked.youtubeVideos[0] ?? resolveOfficialPvForWork(picked.displayTitle, pickedNorm, usedPvIds);
    const videosToEmbed: OfficialVideoEmbedItem[] =
      dossierVideos.length > 0
        ? dossierVideos.slice(0, 3)
        : fallbackPv
          ? [fallbackPv]
          : [];
    const videoHeading =
      videosToEmbed.length >= 2
        ? `🎬 『${picked.displayTitle}』公式PV・シリーズ予告映像（${videosToEmbed.length}本・無料視聴OK）`
        : `🎬 『${picked.displayTitle}』公式PV・予告映像（無料視聴OK）`;

    const metricsBits: string[] = [];
    if (rankingHit) metricsBits.push(`当ブログ総合${rankingHit.rank}位`);
    if (rankingHit?.watchersCount) metricsBits.push(`Annict視聴 ${rankingHit.watchersCount.toLocaleString('ja-JP')}人`);
    if (rankingHit?.netflixRank) metricsBits.push(`Netflix日本 ${rankingHit.netflixRank}位`);
    const nicoViews = rankingHit?.niconicoViews ?? picked.niconicoViewsHint;
    const nicoRatio =
      rankingHit?.niconicoComments && rankingHit?.niconicoViews
        ? Math.round((rankingHit.niconicoComments / rankingHit.niconicoViews) * 1000) / 10
        : picked.niconicoCommentRatioHint;
    if (nicoViews) {
      metricsBits.push(`ニコニコ再生 ${nicoViews.toLocaleString('ja-JP')}回${nicoRatio ? `（コメ率${nicoRatio}%）` : ''}`);
    }
    const ratingScore = rankingHit?.bayesianScore ?? picked.ratingHint;
    if (ratingScore) metricsBits.push(`作品評価 ${ratingScore.toFixed(1)}点/100`);

    // Strictly isolated single-work deep dive (ZERO other-work inputs => zero cross-contamination!)
    const deepDive = await generateSpotlightDeepDive(
      {
        asOfDateJst,
        title: picked.displayTitle,
        genres: picked.genres,
        episodeInfo: picked.episodeInfo,
        broadcastInfo: picked.broadcastInfo || null,
        jaSummary: picked.jaSummary,
        dossier,
        metrics: {
          rankingRank: rankingHit?.rank ?? null,
          watchersCount: rankingHit?.watchersCount ?? annictHit?.watchersCount ?? null,
          netflixRank: rankingHit?.netflixRank ?? null,
          netflixWeeks: rankingHit?.netflixWeeks ?? null,
          niconicoViews: nicoViews ?? null,
          niconicoComments: rankingHit?.niconicoComments ?? null,
          niconicoCommentRatio: nicoRatio ?? null,
          anilistPopularity: rankingHit?.anilistPopularity ?? null,
          ratingScore: ratingScore ?? null,
        },
      },
      geminiOptions,
    );

    commentary = {
      leadParagraph: deepDive.leadParagraph,
      analystInsight: deepDive.analystInsight,
      riskNote: deepDive.riskNote,
      spotlightPoints: deepDive.deepPoints.map((p) => p.body),
      generatedBy: deepDive.generatedBy,
      model: deepDive.model,
    };

    // Strictly show products relevant to the featured anime (never pad with unrelated titles)
    const spotlightGalleryItems = picked.products.slice(0, 6);
    const pickedGenreSet = new Set(picked.genres);
    const otherWorks = spotlightProfiles
      .filter((p) => p.workKey !== picked.workKey)
      .map((p) => {
        const sharedGenres = p.genres.filter((g) => pickedGenreSet.has(g)).length;
        const relevanceScore =
          sharedGenres * 35 +
          (p.jaSummary ? 20 : 0) +
          (p.products.length > 0 ? 15 : 0) +
          ((p.niconicoCommentRatioHint ?? 0) >= 15 ? 10 : 0);
        return { profile: p, relevanceScore };
      })
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, 3)
      .map((x) => x.profile);

    // Other works use strictly rule-based reviews so Gemini focuses 100% on the spotlight work
    const otherWorksReviews = buildRuleBasedCommentary({
      articleType,
      asOfDateJst,
      headline: title,
      domain,
      metricsSummary: {},
      highlights: [],
      featuredItems: buildSpotlightFeaturedInputs(otherWorks),
      riskFactors: defaultRiskFactors,
    }).itemReviews;

    const spotlightCommerceSection = hasGoodsAffiliate
      ? spotlightGalleryItems.length > 0
        ? [
            renderSectionHeading(`『${picked.displayTitle}』原作・Blu-ray・関連商品`, 'PR: Yahoo!ショッピング実測＆Amazon', 'sec-anime-goods'),
            renderCommerceProductGallery(
              spotlightGalleryItems,
              `『${picked.displayTitle}』の原作・Blu-ray・関連商品`,
              affiliateConfig,
              '#f43f5e',
            ),
          ]
        : [
            renderSectionHeading(`『${picked.displayTitle}』原作・Blu-ray・関連商品`, 'PR: Amazon・Yahoo!ショッピング検索', 'sec-anime-goods'),
            renderAnimeGoodsAffiliateBox(`${picked.displayTitle} 原作 コミック`, affiliateConfig),
          ]
      : [];

    sectionsHtml = [
      renderAnimeSpotlightDeepDive(
        {
          displayTitle: picked.displayTitle,
          genres: picked.genres,
          episodeInfo: picked.episodeInfo,
          broadcastInfo: picked.broadcastInfo || null,
          coverImageUrl: picked.products[0]?.imageUrl ?? null,
          coverYahooUrl: picked.products[0]?.yahooUrl ?? null,
          officialSiteUrl,
          dossier,
          metricsSummaryText: metricsBits.length > 0 ? metricsBits.join(' ／ ') : null,
          annictWatchersCount: rankingHit?.watchersCount ?? annictHit?.watchersCount ?? null,
          deepDive,
          videosToEmbed,
          videoHeading,
          scheduleItems: picked.scheduleItems,
        },
        affiliateConfig,
      ),
      ...spotlightCommerceSection,
      ...((dossier?.fanRecommendations?.length ?? 0) > 0
        ? [
            renderSpotlightFanRecommendations(
              picked.displayTitle,
              dossier!.fanRecommendations!,
              deepDive.recommendationReasons,
              affiliateConfig,
            ),
          ]
        : otherWorks.length > 0
          ? [
              renderSectionHeading('あわせてチェックしたい同ジャンル注目アニメ3選', 'ジャンル・話題性をもとにしたピックアップ', 'sec-more'),
              renderAnimeVisualFeatureCards(
                toVisualFeatureCards(otherWorks, otherWorksReviews),
                affiliateConfig,
              ),
            ]
          : []),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig)]
        : []),
      ...(hasActiveVod ? [renderVodComparisonBox(affiliateConfig)] : []),
    ];
    const spotlightWhereParts: string[] = [];
    if (picked.scheduleItems.length > 0) {
      spotlightWhereParts.push(
        `直近の放送予定（${picked.scheduleItems[0].channelName} ほか${picked.scheduleItems.length}枠）`,
      );
    }
    if (officialSiteUrl) {
      spotlightWhereParts.push('公式サイトの配信案内');
    }
    spotlightWhereParts.push('Amazon Prime VideoやABEMA検索リンク');
    const rec = dossier?.viewerReception;
    const annictW = rankingHit?.watchersCount ?? annictHit?.watchersCount ?? null;
    const repParts: string[] = [];
    if (rec?.averageScore) {
      repParts.push(`AniList平均${rec.averageScore}点`);
    }
    if (annictW && annictW > 0) {
      repParts.push(`Annict視聴登録${annictW.toLocaleString('ja-JP')}人`);
    }
    if (rec?.completionOrContinuePct !== null && rec?.completionOrContinuePct !== undefined) {
      repParts.push(`視聴継続・完走傾向${rec.completionOrContinuePct}%`);
    }
    const specParts: string[] = [];
    if (picked.episodeInfo) specParts.push(picked.episodeInfo);
    if (dossier?.studios?.length) specParts.push(`制作：${dossier.studios.slice(0, 2).join('・')}`);
    if (dossier?.sourceMaterialLabel) specParts.push(dossier.sourceMaterialLabel);
    faqItems = [
      {
        question: `『${picked.displayTitle}』はどこで見れますか？`,
        answer: `${spotlightWhereParts.join('、')}から最新の配信・放送状況を確認できます。時期により配信サービスが変動するため、視聴前に各公式ページをご確認ください。`,
      },
      {
        question: `『${picked.displayTitle}』の一般視聴者の評判・評価は？`,
        answer:
          repParts.length > 0
            ? `${repParts.join('、')}と集計されています。本文では好評点と好みが分かれる点の両面をデータ付きで整理しています。`
            : '本文では公開統計やニコニコ公式配信の各話コメント反応をもとに、好評点と好みが分かれる点の両面を整理しています。',
      },
      {
        question: `『${picked.displayTitle}』の話数・原作・制作会社は？`,
        answer:
          specParts.length > 0
            ? `${specParts.join('／')}。詳しいキャスト・スタッフ・主題歌情報は記事内の作品カルテをご覧ください。`
            : '記事内の作品カルテおよび公式リンクから最新の話数・スタッフ・原作情報をご確認いただけます。',
      },
    ];

    sourceNotes = [
      '情報整理: AniList公開統計（スコア分布・完走率・投票タグ） / ニコニコ動画公式検索API v2（各話コメント反応） / Annict API（国内視聴登録集計） / Wikipedia（CC BY-SA 4.0） / Kitsu API / しょぼいカレンダー / 公式YouTube埋め込み（oEmbed検証済み）',
      '※外部レビューサイトのスクレイピング、個人感想文の無断転載、AIによる架空口コミ生成は行わず、匿名統計データと編集部による両面分析を区分表示しています。',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-strongest-character') {
    isMinimalRankingLayout = true;
    accentHex = '#6366f1';
    const strongestReg = loadStrongestCharacterRegistry();
    const hist: PublishHistory = params.history ?? readPublishHistory();
    const picked = selectNextByArticleTypeKey(
      strongestReg.characters.map((c) => ({ ...c, label: `${c.name} ${c.workTitle}` })),
      hist,
      'anime-strongest-character',
      params.targetAnime,
    );
    targetAnimeKey = picked.id;
    const workNorm = normalizeAnimeTitle(picked.workSearchKeyword);
    const matchedProduct =
      Object.entries(bundle.mediaCommerce?.workGalleries ?? {}).find(([k]) => {
        const kn = normalizeAnimeTitle(k);
        return kn && workNorm && (kn.includes(workNorm) || workNorm.includes(kn));
      })?.[1]?.[0] ??
      animeCommerce.find((p) => {
        const pn = normalizeAnimeTitle(p.title);
        return pn && workNorm && pn.includes(workNorm.slice(0, 4));
      });
    featuredEyecatch = matchedProduct
      ? makeAnimeProductEyecatch(matchedProduct)
      : findFirstRankingAnimeEyecatch();
    const matchedPv = resolveOfficialPvForWork(picked.workSearchKeyword, workNorm, new Set<string>());
    const relatedChars = strongestReg.characters.filter(
      (c) => c.id !== picked.id && c.dimensionLevel === picked.dimensionLevel,
    ).slice(0, 3);

    const ev = picked.powerEvaluation;
    const totalScore = calculateStrongestTotalScore(ev);
    const rankInfo = resolveStrongestScoreRank(totalScore);
    title = `【最強アニメキャラ採点】${picked.name}は${totalScore}点（${rankInfo.rank}）！5軸100点満点で徹底査定`;
    keywords = [picked.name, picked.workTitle, '最強アニメキャラ', '強さランキング', '採点', '能力'];
    heroTitle = `『${picked.name}』${totalScore}点／Rank ${rankInfo.rank}`;
    heroSubtitle = `規模${ev.scale.score}・異能${ev.hax.score}・防御${ev.defense.score}・技術${ev.combatIq.score}・普遍性${ev.consistency.score}｜『${picked.workTitle}』`;
    summaryPoints = [
      `総合スコア：${totalScore} / 100点（Rank ${rankInfo.rank}：${rankInfo.label}）`,
      `5軸内訳：規模${ev.scale.score} / 異能${ev.hax.score} / 防御${ev.defense.score} / 技術${ev.combatIq.score} / 普遍性${ev.consistency.score}`,
      `厳格査定の課題：${ev.deductionPoint}`,
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: [
        {
          key: picked.id,
          title: picked.name,
          meta: `${totalScore}点(${rankInfo.rank}) / ${picked.archetype}`,
          description: ev.judgeVerdict,
        },
      ],
    });
    sectionsHtml = [
      renderStrongestCharacterDeepDive(picked, affiliateConfig, {
        coverImageUrl: matchedProduct?.imageUrl ?? null,
        coverYahooUrl: matchedProduct?.yahooUrl ?? null,
        pv: matchedPv,
        relatedCharacters: relatedChars,
      }),
    ];
    faqItems = [
      {
        question: `${picked.name}の5軸100点満点スコアは何点ですか？`,
        answer: `合計${totalScore}点／100点満点（Rank ${rankInfo.rank}：${rankInfo.label}）です。内訳は規模${ev.scale.score}・異能${ev.hax.score}・防御${ev.defense.score}・技術${ev.combatIq.score}・普遍性${ev.consistency.score}です。`,
      },
      {
        question: `${picked.name}の厳格査定での減点ポイント・課題は何ですか？`,
        answer: ev.deductionPoint,
      },
      {
        question: `『${picked.workTitle}』はどこで見れますか？`,
        answer: '記事内のAmazon Prime Videoボタンや原作検索リンクから最新の配信・書籍状況をご確認いただけます。',
      },
    ];
    sourceNotes = [
      '参照データ: みんなのランキング（2026年7月/12月確認値） / Ranker（2025年10月更新） / HowStuffWorks（2025年9月） / 全ジャンル主人公最強議論スレまとめ / VS Battles Wiki（2024年改訂後Tier基準）',
      '※「最強」の順位は人気投票・描写規模・媒体（TVアニメ版／原作最終盤）によって変動する非公式考察コンテンツです。',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-strongest-ranking') {
    isMinimalRankingLayout = true;
    accentHex = '#f59e0b';
    const strongestReg = loadStrongestCharacterRegistry();
    const hist: PublishHistory = params.history ?? readPublishHistory();
    const pickedTheme = selectNextByArticleTypeKey(
      STRONGEST_RANKING_THEMES.map((t) => ({ ...t, label: `${t.titlePrefix} ${t.seoSubtitle}` })),
      hist,
      'anime-strongest-ranking',
      params.targetAnime,
    );
    targetAnimeKey = pickedTheme.id;
    const featuredChars = pickedTheme.featuredCharacterIds
      .map((id) => getStrongestCharacterById(id, strongestReg.characters))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    featuredEyecatch = findFirstRankingAnimeEyecatch();

    const fullRankingTitle = `${pickedTheme.titlePrefix}｜5軸100点採点＆${pickedTheme.seoSubtitle}`;
    title =
      fullRankingTitle.length <= 105
        ? fullRankingTitle
        : `${pickedTheme.titlePrefix}｜5軸100点満点徹底比較【2026年最新】`;
    keywords = ['最強アニメキャラ', 'アニメキャラランキング', '強さ議論', '転スラ', 'ワンパンマン', 'ドラゴンボール'];
    heroTitle = pickedTheme.heroTitle;
    heroSubtitle = pickedTheme.heroSubtitle;
    summaryPoints = [
      pickedTheme.leadAngle,
      `厳選${featuredChars.length}キャラを「強さの5次元・能力・弱点・視聴導線」付きで徹底比較`,
    ];
    commentary = {
      ...buildRuleBasedCommentary({
        articleType,
        asOfDateJst,
        headline: title,
        metricsSummary: { animeCount: featuredChars.length },
        highlights: summaryPoints,
        riskFactors: defaultRiskFactors,
        domain: 'anime',
      }),
      leadParagraph: pickedTheme.leadAngle,
    };
    sectionsHtml = [
      renderStrongestRankingShowcase(pickedTheme, featuredChars, affiliateConfig),
    ];
    faqItems = [
      {
        question: 'アニメ史上最強のキャラクターは結局誰ですか？',
        answer:
          '唯一の公式な答えはありません。日本の一般投票（2026年12月）はリムル＝テンペスト、海外Rankerはサイタマ、国内最強スレ最上位は高遠夜霧や鹿目まどか等、海外VSBWではTier 0〜メタ超越勢が頂点に位置付けられます。',
      },
      {
        question: 'なぜ人気投票と専門的な強さ議論で順位が大きく違うのですか？',
        answer:
          '人気投票では無敵感・汎用性・最新シーズンの露出が重視されるのに対し、専門議論ではギャグ補正を排し「世界観規模（Cosmology）」と「原作最終盤の描写」で厳密に比較するためです。',
      },
      {
        question: '5軸100点満点の採点基準は何ですか？',
        answer:
          '破壊・影響規模、異能・法則干渉、防御・耐性・生存力、速度・戦闘技術・対応力、実績の再現性・普遍性の5軸を各20点・計100点満点で独自査定し、解釈割れやアニメ未登場等の減点ポイントも明記しています。',
      },
      {
        question: 'ランキングの比較対象をどう見分ければよいですか？',
        answer:
          '①人気か宇宙論か、②TVアニメ範囲のみか原作最終盤込みか、③ギャグ補正やメタ能力を認めるか、の3点を確認すると各ランキングの意図が明確に分かります。',
      },
    ];
    sourceNotes = [
      '参照データ: みんなのランキング（2026年12月27日確認: 24,423人・92,790票） / Ranker（2025年10月更新: 14.6万人超参加） / HowStuffWorks（2025年9月） / 全ジャンル主人公最強議論スレ / VS Battles Wiki（2024年改訂Tiering System）',
      '※本記事は複数評価軸・考察コミュニティの公開情報をもとに編集部が構造化した比較考察です。',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-strongest-matchup') {
    isMinimalRankingLayout = true;
    accentHex = '#e11d48';
    const strongestReg = loadStrongestCharacterRegistry();
    const hist: PublishHistory = params.history ?? readPublishHistory();
    const pickedMatch = selectNextByArticleTypeKey(
      strongestReg.matchups.map((m) => ({ ...m, label: `${m.matchTitle} ${m.tagline}` })),
      hist,
      'anime-strongest-matchup',
      params.targetAnime,
    );
    targetAnimeKey = pickedMatch.id;
    const leftChar =
      getStrongestCharacterById(pickedMatch.leftId, strongestReg.characters) ??
      strongestReg.characters[0];
    const rightChar =
      getStrongestCharacterById(pickedMatch.rightId, strongestReg.characters) ??
      strongestReg.characters[1];
    const usedIds = new Set<string>();
    const leftPv = resolveOfficialPvForWork(
      leftChar.workSearchKeyword,
      normalizeAnimeTitle(leftChar.workSearchKeyword),
      usedIds,
    );
    const rightPv = resolveOfficialPvForWork(
      rightChar.workSearchKeyword,
      normalizeAnimeTitle(rightChar.workSearchKeyword),
      usedIds,
    );
    featuredEyecatch = findFirstRankingAnimeEyecatch();

    const leftScore = calculateStrongestTotalScore(leftChar.powerEvaluation);
    const rightScore = calculateStrongestTotalScore(rightChar.powerEvaluation);
    title = `【最強対決検証】${pickedMatch.matchTitle}（${leftScore}点 vs ${rightScore}点）どっちが強い？`;
    keywords = [leftChar.name, rightChar.name, '最強アニメキャラ', 'どっちが強い', '強さ議論'];
    heroTitle = `${leftChar.name} VS ${rightChar.name}`;
    heroSubtitle = pickedMatch.tagline;
    summaryPoints = [
      `5軸総合スコア：${leftChar.name} ${leftScore}点 vs ${rightChar.name} ${rightScore}点`,
      `国内最強スレ基準：${pickedMatch.verdictsByRule.jpStrictDebate}`,
      `海外VSBW基準：${pickedMatch.verdictsByRule.globalVsbwTier}`,
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: [
        { key: leftChar.id, title: leftChar.name, meta: leftChar.archetype, description: leftChar.overviewSummary },
        { key: rightChar.id, title: rightChar.name, meta: rightChar.archetype, description: rightChar.overviewSummary },
      ],
    });
    sectionsHtml = [
      renderStrongestMatchupShowcase(pickedMatch, leftChar, rightChar, affiliateConfig, {
        leftPv,
        rightPv,
      }),
    ];
    faqItems = [
      {
        question: `${leftChar.name}と${rightChar.name}は結局どちらが強いですか？`,
        answer: pickedMatch.conclusionSummary,
      },
      {
        question: '勝敗を分ける最大のポイントは何ですか？',
        answer: pickedMatch.keyBattlePoint,
      },
    ];
    sourceNotes = [
      '参照データ: みんなのランキング / Ranker / 全ジャンル主人公最強議論スレ / VS Battles Wiki（各評価軸の公開比較ルール）',
      '※クロスオーバー対決の結論は採用ルール・対象媒体（TVアニメ版／原作最終盤）によって変動する非公式考察です。',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-beauty-character') {
    isMinimalRankingLayout = true;
    accentHex = '#ec4899';
    const beautyReg = loadBeautyCharacterRegistry();
    const hist: PublishHistory = params.history ?? readPublishHistory();
    const picked = selectNextByArticleTypeKey(
      beautyReg.characters.map((c) => ({ ...c, label: `${c.name} ${c.workTitle}` })),
      hist,
      'anime-beauty-character',
      params.targetAnime,
    );
    targetAnimeKey = picked.id;
    const workNorm = normalizeAnimeTitle(picked.workSearchKeyword);
    const matchedProduct =
      Object.entries(bundle.mediaCommerce?.workGalleries ?? {}).find(([k]) => {
        const kn = normalizeAnimeTitle(k);
        return kn && workNorm && (kn.includes(workNorm) || workNorm.includes(kn));
      })?.[1]?.[0] ??
      animeCommerce.find((p) => {
        const pn = normalizeAnimeTitle(p.title);
        return pn && workNorm && pn.includes(workNorm.slice(0, 4));
      });
    featuredEyecatch = matchedProduct
      ? makeAnimeProductEyecatch(matchedProduct)
      : findFirstRankingAnimeEyecatch();
    const matchedPv = resolveOfficialPvForWork(picked.workSearchKeyword, workNorm, new Set<string>());
    const relatedChars = beautyReg.characters
      .filter((c) => c.id !== picked.id && c.beautyType === picked.beautyType)
      .slice(0, 3);

    const ev = picked.pageantEvaluation;
    const totalScore = calculateBeautyTotalScore(ev);
    const rankInfo = resolveBeautyScoreRank(totalScore);
    title = `【美人アニメキャラ採点】${picked.name}は${totalScore}点（${rankInfo.rank}）！ミス・ユニバース基準5軸で徹底批評`;
    keywords = [picked.name, picked.workTitle, '美人アニメキャラ', 'ミスユニバース基準', picked.beautyType, '採点'];
    heroTitle = `『${picked.name}』${totalScore}点／Rank ${rankInfo.rank}`;
    heroSubtitle = `知性${ev.intellect.score}・感性${ev.sensibility.score}・人間性${ev.humanity.score}・内面${ev.innerBeauty.score}・自信${ev.confidence.score}｜『${picked.workTitle}』`;
    summaryPoints = [
      `総合スコア：${totalScore} / 100点（Rank ${rankInfo.rank}：${rankInfo.label}）`,
      `5軸内訳：知性${ev.intellect.score} / 感性${ev.sensibility.score} / 人間性${ev.humanity.score} / 内面${ev.innerBeauty.score} / 自信${ev.confidence.score}`,
      `現実審査での課題：${ev.improvementPoint}`,
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: [
        {
          key: picked.id,
          title: picked.name,
          meta: `${totalScore}点(${rankInfo.rank}) / ${picked.beautyType}`,
          description: ev.judgeVerdict,
        },
      ],
    });
    sectionsHtml = [
      renderBeautyCharacterDeepDive(picked, affiliateConfig, {
        coverImageUrl: matchedProduct?.imageUrl ?? null,
        coverYahooUrl: matchedProduct?.yahooUrl ?? null,
        pv: matchedPv,
        relatedCharacters: relatedChars,
      }),
    ];
    faqItems = [
      {
        question: `${picked.name}のミス・ユニバース基準スコアは何点ですか？`,
        answer: `合計${totalScore}点／100点満点（Rank ${rankInfo.rank}：${rankInfo.label}）です。内訳は知性${ev.intellect.score}点・感性${ev.sensibility.score}点・人間性${ev.humanity.score}点・内面${ev.innerBeauty.score}点・自信${ev.confidence.score}点です。`,
      },
      {
        question: `${picked.name}を現実の審査基準で評価した際の課題は？`,
        answer: ev.improvementPoint,
      },
      {
        question: `『${picked.workTitle}』はどこで見れますか？`,
        answer: '記事内のAmazon Prime Videoボタンや原作・グッズ検索リンクから最新の配信・商品情報をご確認いただけます。',
      },
    ];
    sourceNotes = [
      '※本記事はミス・ユニバース・ジャパンが掲げる5大審査要素（知性・感性・人間性・内面・自信）を参考に、当ブログ編集部が各20点・計100点満点で独自採点した非公式批評です（公式団体とは一切関係ありません）。',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-beauty-ranking') {
    isMinimalRankingLayout = true;
    accentHex = '#ec4899';
    const beautyReg = loadBeautyCharacterRegistry();
    const hist: PublishHistory = params.history ?? readPublishHistory();
    const pickedTheme = selectNextByArticleTypeKey(
      BEAUTY_RANKING_THEMES.map((t) => ({ ...t, label: `${t.titlePrefix} ${t.seoSubtitle}` })),
      hist,
      'anime-beauty-ranking',
      params.targetAnime,
    );
    targetAnimeKey = pickedTheme.id;
    const featuredChars = pickedTheme.featuredCharacterIds
      .map((id) => beautyReg.characters.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .sort(
        (a, b) =>
          calculateBeautyTotalScore(b.pageantEvaluation) -
          calculateBeautyTotalScore(a.pageantEvaluation),
      );
    const topBeauty = featuredChars[0];
    const topBeautyScore = topBeauty ? calculateBeautyTotalScore(topBeauty.pageantEvaluation) : 0;
    featuredEyecatch = findFirstRankingAnimeEyecatch();

    title = `${pickedTheme.titlePrefix}｜ミス・ユニバース基準100点満点で徹底採点`;
    keywords = ['美人アニメキャラ', 'ミスユニバース基準', 'アニメヒロイン', 'おすすめアニメ', '採点'];
    heroTitle = pickedTheme.heroTitle;
    heroSubtitle = pickedTheme.heroSubtitle;
    summaryPoints = [
      pickedTheme.leadAngle,
      topBeauty
        ? `今回の最高得点は『${topBeauty.name}』（${topBeautyScore}点／100点満点）`
        : `厳選${featuredChars.length}キャラを5軸100点満点で採点`,
    ];
    commentary = {
      ...buildRuleBasedCommentary({
        articleType,
        asOfDateJst,
        headline: title,
        metricsSummary: { animeCount: featuredChars.length },
        highlights: summaryPoints,
        riskFactors: defaultRiskFactors,
        domain: 'anime',
      }),
      leadParagraph: pickedTheme.leadAngle,
    };
    sectionsHtml = [
      renderBeautyRankingShowcase(pickedTheme, featuredChars, affiliateConfig),
    ];
    faqItems = [
      {
        question: '今回の美人アニメキャラ採点の1位と得点は？',
        answer: topBeauty
          ? `1位は『${topBeauty.name}』（${topBeauty.workTitle}）の${topBeautyScore}点／100点満点です。5軸スコア比較表で全${featuredChars.length}名の内訳を一覧できます。`
          : '記事内の5軸スコア比較一覧表で各キャラクターの得点内訳を確認できます。',
      },
      {
        question: 'どのように100点満点で採点していますか？',
        answer:
          'ミス・ユニバース・ジャパンの5大審査要素（知性・感性・人間性・内面・自信）を参考に各20点・計100点満点で編集部が独自採点し、強みだけでなく現実基準での課題・減点ポイントも明記しています。',
      },
    ];
    sourceNotes = [
      '※本記事はミス・ユニバース・ジャパンの5大審査要素を参考に編集部が独自に100点満点で批評した非公式企画です（公式団体とは一切関係ありません）。',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-morning-digest') {
    isMinimalRankingLayout = true;
    const clusteredTopics = clusterAnimeNewsTopics(bundle.feeds.animeItems, 5);
    const recentPvs = pickDistinctRecentOfficialPvs(
      bundle.animeSources.youtubePvCache?.entries ?? [],
      5,
    );
    const nextMeta = resolveNextAniListSeason(new Date(`${asOfDateJst}T00:00:00+09:00`));
    const seasonJaLabelMap: Record<string, string> = {
      WINTER: '冬',
      SPRING: '春',
      SUMMER: '夏',
      FALL: '秋',
    };
    const nextSeasonLabelJa =
      bundle.animeSources.anilist?.nextSeason && bundle.animeSources.anilist?.nextSeasonYear
        ? `${bundle.animeSources.anilist.nextSeasonYear}年${seasonJaLabelMap[bundle.animeSources.anilist.nextSeason] ?? '次期'}`
        : nextMeta.labelJa;
    const nextSeasonWorks = (bundle.animeSources.anilist?.nextSeasonWorks ?? []).slice(0, 10);

    featuredEyecatch = findFirstRankingAnimeEyecatch();
    const leadTopicHint = clusteredTopics[0]?.searchKeyword;
    title = leadTopicHint
      ? `【アニメ最新ニュース】${leadTopicHint}ほか今週の大型発表＆${nextSeasonLabelJa}新作期待度TOP10・公式PV【${asOfDateJst}】`
      : `【アニメ最新ニュース】今週の大型発表＆${nextSeasonLabelJa}新作期待度TOP10・公式PV【${asOfDateJst}】`;
    keywords = ['アニメ最新ニュース', `${nextSeasonLabelJa}アニメ`, '新作アニメ', '公式PV'];
    heroTitle = `今週のアニメ最新ニュース＆${nextSeasonLabelJa}新作期待度TOP10`;
    heroSubtitle = '厳選5大ニュース独自要約・重複なしの最新公式PV・来期注目作の開始日＆公式サイトを1ページに凝縮';

    const digest = await generateAnimeNewsDigest(
      {
        asOfDateJst,
        nextSeasonLabelJa,
        clusteredTopics: clusteredTopics.map((t) => ({
          topicKey: t.topicKey,
          categoryBadge: t.categoryBadge,
          coverageCount: t.coverageCount,
          representativeHeadline: t.representativeHeadline,
          factualHeadlines: t.factualHeadlines,
        })),
        recentPvs: recentPvs.map((pv) => ({
          videoId: pv.videoId,
          title: pv.title,
          channelTitle: pv.channelTitle,
          matchedTitle: pv.matchedTitle,
          publishedAt: pv.publishedAt,
        })),
        nextSeasonWorks: nextSeasonWorks.map((w) => ({
          nativeTitle: w.nativeTitle,
          popularity: w.popularity,
          startDateLabel: w.startDateLabel,
          studioName: w.studioName,
          sourceLabel: w.sourceLabel,
          genres: w.genres,
          trailerTitle: w.verifiedTrailer?.title ?? null,
        })),
      },
      geminiOptions,
    );

    commentary = {
      leadParagraph: digest.leadParagraph,
      analystInsight: digest.analystInsight,
      riskNote: digest.riskNote,
      generatedBy: digest.generatedBy,
      model: digest.model,
    };

    sectionsHtml = [
      renderAnimeNewsWeekendShowcase(
        {
          asOfDateJst,
          nextSeasonLabelJa,
          clusteredTopics,
          recentPvs,
          nextSeasonWorks,
          newsTopicMedia: bundle.animeSources.newsTopicMedia ?? {},
          digest,
        },
        affiliateConfig,
      ),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig)]
        : []),
      ...(hasActiveVod
        ? [
            renderSectionHeading('見逃し・前作予習におすすめのVODサービス', 'PR: 動画配信サービス', 'sec-vod'),
            renderVodComparisonBox(affiliateConfig),
          ]
        : []),
    ];
    sourceNotes = [
      '情報整理: 国内アニメニュースRSS集計（重複統合・他社ニュースサイトへの外部リンク非掲載・独自要約） / 公式YouTubeチャンネルRSS（oEmbed検証済み） / AniList GraphQL API（来期新作期待度・開始日・公式PV）',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-composite-ranking') {
    isMinimalRankingLayout = true;
    const rankCount = animeRanking.entries.length;
    const topName = animeRanking.entries[0]?.displayTitle ?? '集計中';
    featuredEyecatch = findFirstRankingAnimeEyecatch();
    const pvByNormalizedTitle: Record<string, OfficialVideoEmbedItem> = {};
    const usedPvIds = new Set<string>();
    for (const entry of animeRanking.entries) {
      const picked = resolveOfficialPvForWork(
        entry.displayTitle,
        entry.normalizedTitle,
        usedPvIds,
      );
      if (picked) {
        pvByNormalizedTitle[entry.normalizedTitle] = picked;
      }
    }
    title = `今期アニメおすすめ人気ランキングTOP${rankCount}｜1位は『${topName}』評判・PV比較【${asOfDateJst}】`;
    keywords = ['アニメランキング', '今期アニメ', 'おすすめアニメ', 'Prime Video', 'Netflix', '公式PV'];
    heroTitle = `今期アニメ 総合人気ランキング TOP${rankCount}`;
    heroSubtitle = 'Annict・Netflix・ニコニコ・AniList・国内ニュースで多角集計｜全作Prime Videoリンク＆公式PV再生対応';
    const hasAnnictActive = animeRanking.activeSources.includes('annict');
    summaryPoints = [
      `1位は『${topName}』。Netflix日本週間Top 10（${bundle.animeSources.netflix.latestWeek ?? '最新週'}）・ニコニコ直近30日・${hasAnnictActive ? 'Annict・' : ''}AniList・Kitsu・国内アニメニュース・放送局データを統合集計`,
      `全${rankCount}作の集計根拠データ一覧・Amazon Prime Video確認リンクに加え、タップで開く公式YouTube動画（PV・予告編）を各作品に搭載`,
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: buildAnimeRankingFeaturedInputs(animeRanking.entries, metaByNormalizedTitle),
      newsHeadlines: bundle.feeds.animeItems.slice(0, 6).map((i) => i.title),
    });
    const compactAnimeFooterPr = hasActiveVod
      ? [renderVodComparisonBox(affiliateConfig)]
      : hasGoodsAffiliate
        ? [renderAnimeGoodsAffiliateBox(topName === '集計中' ? '今期アニメ 原作コミック' : `${topName} 原作`, affiliateConfig)]
        : [];
    sectionsHtml = [
      renderAnimeRankingShowcase(animeRanking.entries, affiliateConfig, {
        imageByNormalizedTitle,
        metaByNormalizedTitle,
        itemReviews: commentary.itemReviews,
        pvByNormalizedTitle,
        asOfDateJst,
        netflixWeek: bundle.animeSources.netflix.latestWeek,
        activeSources: animeRanking.activeSources,
        annictSeason: bundle.animeSources.annict.season,
      }),
      ...compactAnimeFooterPr,
    ];
    const pvCountInRanking = Object.keys(pvByNormalizedTitle).length;
    faqItems = [
      {
        question: '今期アニメ総合人気ランキングの1位はどの作品ですか？',
        answer: `${asOfDateJst}集計時点の1位は『${topName}』です。上位3作はあらすじ・注目理由・おすすめ層を深掘りし、4位〜${rankCount}位も一覧で比較できます。`,
      },
      {
        question: 'このランキングの集計根拠・データ元は何ですか？',
        answer: `Netflix日本週間Top 10・ニコニコ公式アニメ直近30日・${hasAnnictActive ? 'Annict・' : ''}AniList・Kitsu・国内アニメニュース6系統・しょぼいカレンダーを0〜100点に正規化して統合しています。`,
      },
      {
        question: '公式PVや配信先はどう確認できますか？',
        answer: `現在${pvCountInRanking}作品にタップ展開式の公式YouTube PVを埋め込んでおり、全${rankCount}作品のAmazon Prime Videoリンクから配信・詳細ページをすぐ確認できます。`,
      },
    ];
    sourceNotes = [
      `ランキング算出: Netflix日本週間Top 10（アニメ抜粋）・ニコニコ公式アニメ直近30日再生/コメント・${hasAnnictActive ? 'Annict視聴登録・' : ''}AniList人気度/評価・国内メディア記事言及数を0〜100点に正規化して統合（複数ソース同時支持作品を加点・しょぼいカレンダー放送局数＆Kitsu評価を併記）`,
      'データ出典: Netflix Tudum Top 10 TSV / ニコニコ動画スナップショット検索API v2 / AniList GraphQL API / Kitsu API / しょぼいカレンダー / 国内アニメメディアRSS（アニメ！アニメ！・コミックナタリー・GIGAZINE・Googleニュース）',
      ...(hasAnnictActive ? ['国内視聴者数出典: Annict API（画像URL除外済み）'] : []),
      imageAttrNote,
    ];
  } else if (articleType === 'anime-vod-broadcast-guide') {
    isMinimalRankingLayout = true;
    const activeVodCount = getActiveVodAffiliateOffers(affiliateConfig).length;
    const scheduleSlots = cleanTodayTomorrow.slice(0, 15);
    const annictWorksAll = bundle.animeSources.annict?.works ?? [];
    const groupedMap = new Map<string, BroadcastGuideCardInput>();
    const usedPvIds = new Set<string>();

    for (const slotItem of scheduleSlots) {
      const norm = normalizeAnimeTitle(slotItem.title);
      if (!norm) continue;
      const existing = groupedMap.get(norm);
      if (existing) {
        existing.slots.push(slotItem);
        if (!existing.officialSiteUrl && slotItem.url) {
          existing.officialSiteUrl = slotItem.url;
        }
        continue;
      }
      const wm = lookupAnimeWorkProfile(slotItem.title, workProfilesDict);
      const fallbackMeta = metaByNormalizedTitle[norm] ?? metaByNormalizedTitle[slotItem.title];
      const anilistHit = anilistWorksAll.find((w) => {
        const wNorm = normalizeAnimeTitle(w.nativeTitle);
        return wNorm === norm || (wNorm.length >= 6 && norm.length >= 6 && (wNorm.startsWith(norm) || norm.startsWith(wNorm)));
      });
      const annictHit = annictWorksAll.find((w) => normalizeAnimeTitle(w.title) === norm);
      const officialSiteUrl =
        slotItem.url ?? annictHit?.officialSiteUrl ?? anilistHit?.officialSiteUrl ?? null;
      const workKey = normalizeAnimeWorkKey(extractCleanDisplayTitle(slotItem.title));
      const matchedImg =
        imageByNormalizedTitle[workKey] ??
        imageByNormalizedTitle[norm] ??
        imageByNormalizedTitle[slotItem.title.toLowerCase()];
      const pv = resolveOfficialPvForWork(slotItem.title, norm, usedPvIds);

      groupedMap.set(norm, {
        normalizedTitle: norm,
        displayTitle: slotItem.title,
        slots: [slotItem],
        officialSiteUrl,
        genres: wm?.genres?.length ? wm.genres : (fallbackMeta?.genres ?? []),
        episodeInfo: (wm ? formatAnimeEpisodeInfo(wm) : null) ?? fallbackMeta?.episodeInfo ?? (anilistHit ? formatAniListEpisodeInfo(anilistHit) : undefined),
        jaSummary: wm?.jaSummary ?? fallbackMeta?.jaSummary ?? null,
        imageUrl: matchedImg?.imageUrl,
        yahooUrl: matchedImg?.yahooUrl,
        pv,
      });
    }

    const scheduleCards = Array.from(groupedMap.values());
    const firstWithImg = scheduleCards.find((c) => Boolean(c.imageUrl));
    featuredEyecatch = firstWithImg
      ? makeAnimeProductEyecatch({ imageUrl: firstWithImg.imageUrl, yahooUrl: firstWithImg.yahooUrl })
      : findFirstRankingAnimeEyecatch();

    title = hasActiveVod
      ? `今期アニメTV放送予定＆どこで見れる？配信ガイド｜ABEMA・公式リンク・PV付き【${asOfDateJst}】`
      : `今期アニメTV放送予定＆見逃し配信ガイド｜ABEMA・公式リンク・PV付き【${asOfDateJst}】`;
    keywords = hasActiveVod
      ? ['アニメ放送予定', 'アニメ配信', 'VOD比較', '公式PV']
      : ['アニメ放送予定', '今期アニメ', '見逃しチェック', '公式PV'];
    heroTitle = '今期アニメ TV放送・配信スケジュール（公式リンク＆PV付き）';
    heroSubtitle = '今日・明日の放送予定を一覧化｜各作品の公式サイト・Amazon Prime Video・タップ再生できる公式PVを完備';
    const pvAttachedCount = scheduleCards.filter((c) => Boolean(c.pv)).length;
    summaryPoints = [
      `再放送・特番を除いた直近の放送予定 ${scheduleSlots.length} 枠（全${scheduleCards.length}作品）を公式サイト直リンク＆Prime Videoリンク付きで掲載`,
      `どんなアニメか一目でわかるあらすじ＆タップ展開式の公式YouTube PVを ${pvAttachedCount}/${scheduleCards.length} 作品に搭載`,
      hasActiveVod ? `提携中の動画配信サービス ${activeVodCount} 件を比較掲載` : 'Netflix日本アニメTop 10もあわせて確認可能',
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: scheduleCards.slice(0, 12).map((c) => ({
        key: c.normalizedTitle,
        title: c.displayTitle,
        meta: c.slots.map((s) => `${s.channelName}${s.flagLabel ? `(${s.flagLabel})` : ''}`).join(' / '),
        description: c.jaSummary ?? undefined,
        genres: c.genres,
        episodeInfo: c.episodeInfo,
        tags: c.pv ? ['公式PV'] : [],
      })),
    });
    for (const card of scheduleCards) {
      card.review = commentary.itemReviews?.[card.normalizedTitle] ?? commentary.itemReviews?.[card.displayTitle] ?? null;
    }

    const compactGuideFooterPr = hasActiveBuyback
      ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig)]
      : hasGoodsAffiliate
        ? [renderAnimeGoodsAffiliateBox('今期アニメ 原作コミック Blu-ray', affiliateConfig)]
        : [];
    sectionsHtml = [
      ...(hasActiveVod
        ? [
            renderSectionHeading('おすすめアニメVOD', 'PR: 動画配信サービス', 'sec-vod'),
            renderVodComparisonBox(affiliateConfig),
          ]
        : []),
      renderBroadcastGuideShowcase(scheduleSlots, scheduleCards, affiliateConfig, {
        asOfDateJst,
      }),
      ...(verifiedNetflixJp.length > 0
        ? [
            renderSectionHeading('あわせてチェック：Netflix日本アニメTop 10', '実写・ドラマを除いたランクイン作', 'sec-netflix'),
            renderNetflixTable(verifiedNetflixJp, '日本 週間Top 10（アニメ）', affiliateConfig, { showRowAffiliates: false }),
          ]
        : []),
      ...compactGuideFooterPr,
    ];
    faqItems = [
      {
        question: '直近の国内TV・ABEMA放送予定は何本掲載していますか？',
        answer: `再放送・特番を除いた${scheduleSlots.length}枠（全${scheduleCards.length}作品）を掲載し、うち${pvAttachedCount}作品で公式YouTube PVをその場で再生できます。`,
      },
      {
        question: '見逃したアニメはどこで確認できますか？',
        answer: '各作品カードの公式サイト直リンク・ABEMA検索リンク・Amazon Prime Videoリンクから最新の配信状況をご確認ください。',
      },
    ];
    sourceNotes = [
      '放送予定・公式サイトリンク出典: しょぼいカレンダー (cal.syoboi.jp) / Annict API / AniList GraphQL API',
      '作品概要・PV参照: Wikipedia（CC BY-SA 4.0） / Kitsu API / AniList / 公式YouTube埋め込み（oEmbed検証済み）',
      '配信ランキング出典: Netflix Tudum Top 10 公式TSV',
      imageAttrNote,
    ];
  } else if (articleType === 'upcoming-anime-watchlist') {
    const highlights = cleanHighlights7Days.length > 0 ? cleanHighlights7Days : cleanTodayTomorrow;
    const spotlightFeatured = spotlightProfiles.slice(0, 6);
    featuredEyecatch = makeAnimeProductEyecatch(spotlightFeatured.find((w) => w.products[0])?.products[0]);
    title = `新作アニメ・最終回＆次期注目アニメ放送予定まとめ【${asOfDateJst}】`;
    keywords = ['新作アニメ', 'アニメ最終回', '次期アニメ', '番組表'];
    heroTitle = '新番組・最終回 & 次期アニメ注目リスト';
    heroSubtitle = '今後チェックしたい特別枠・最終回と、注目の話題作をまとめて確認';
    summaryPoints = [
      `再放送・バラエティを除いた注目放送枠 ${highlights.length} 件を整理`,
      `話題の新作・最終回ラインナップ ${spotlightFeatured.length} 作を見どころ付きでピックアップ`,
      '録画・見逃し視聴の準備に役立つ放送予定一覧付き',
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: buildSpotlightFeaturedInputs(spotlightFeatured),
      newsHeadlines: bundle.feeds.animeItems.slice(0, 6).map((i) => i.title),
    });
    tocItems = [
      { id: 'sec-schedule', label: '今後チェックしたいTV放送枠' },
      { id: 'sec-news', label: '注目アニメ作品ピックアップ' },
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '原作・関連チェック（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・円盤宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: '注目放送枠', value: `${highlights.length}件`, accentColor: '#6366f1' },
      { label: 'ピックアップ', value: `${spotlightFeatured.length}作`, accentColor: '#0f172a' },
      { label: '海外注目', value: `${bundle.animeSources.kitsu.trending.length}作`, accentColor: '#059669' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.animeRanking, '新番組・次期アニメ注目ウォッチ', 'UPCOMING ANIME RADAR'),
      renderSectionHeading('今後チェックしたいTV放送枠', '新番組・最終回・注目エピソード', 'sec-schedule'),
      renderBroadcastScheduleTable(highlights, 15, affiliateConfig, { showRowAffiliates: false }),
      renderSectionHeading('注目アニメ作品ピックアップ', '見どころ＆関連商品チェック付き', 'sec-news'),
      renderAnimeSpotlightCards(highlights, affiliateConfig, 8, metaByNormalizedTitle),
      ...(hasActiveVod ? [renderVodComparisonBox(affiliateConfig)] : []),
      ...animeCommerceBlock(6, '新作・アニメ化作品の原作コミック＆関連商品', '新作アニメ 原作コミック'),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      '放送予定出典: しょぼいカレンダー / ニュース出典: アニメ！アニメ！・コミックナタリー・Googleニュース',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-niconico-netflix-trend') {
    const pvVideos = pickOfficialYoutubeVideos(
      bundle,
      animeRanking.entries.slice(0, 5).map((e) => e.normalizedTitle),
      2,
    );
    featuredEyecatch = findFirstRankingAnimeEyecatch();
    title = `いま話題のアニメ最新トレンド｜実況コメント熱量×配信人気作【${asOfDateJst}】`;
    keywords = ['ニコニコ動画', 'Netflix', 'アニメトレンド', 'コメント率'];
    heroTitle = '実況コメント熱量 × 配信ヒット分析';
    heroSubtitle = 'コメント欄の盛り上がり度と、配信で長く愛されている注目アニメを比較';
    summaryPoints = [
      `直近30日で実況コメントが熱いアニメ動画 ${bundle.animeSources.niconico.byComments.length} 件を集計`,
      verifiedNetflixJp.length > 0 || verifiedNetflixGlobal.length > 0
        ? 'Netflix週間Top 10にランクイン中のアニメ作品のみを抽出して並列比較'
        : 'コメント率の高さから「いま観て盛り上がる作品」をひと目で把握可能',
      '有料回になりやすい動画の埋め込みを避け、無料公式YouTube PVのみを掲載',
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: buildAnimeRankingFeaturedInputs(animeRanking.entries.slice(0, 6), metaByNormalizedTitle),
    });
    tocItems = [
      ...(pvVideos.length > 0 ? [{ id: 'sec-video', label: '無料公式アニメPV' }] : []),
      { id: 'sec-nico', label: '実況コメント熱量ランキング' },
      ...(verifiedNetflixJp.length > 0 ? [{ id: 'sec-netflix-jp', label: 'Netflix日本Top 10（アニメ）' }] : []),
      ...(verifiedNetflixGlobal.length > 0 ? [{ id: 'sec-netflix-gl', label: 'Netflix世界（アニメ）' }] : []),
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '話題作の原作・関連グッズ（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・円盤・フィギュア宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: '最高再生数', value: bundle.animeSources.niconico.byViews[0] ? `${bundle.animeSources.niconico.byViews[0].viewCounter.toLocaleString('ja-JP')}` : '-', subtext: '直近30日集計', accentColor: '#0f172a' },
      { label: '最高コメ率', value: bundle.animeSources.niconico.byComments[0] ? `${bundle.animeSources.niconico.byComments[0].commentRatioPct}%` : '-', accentColor: '#b91c1c' },
      { label: '無料公式PV', value: `${pvVideos.length}本`, accentColor: '#6366f1' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.animeRanking, '実況コメント熱量×配信ヒット', 'ANIME TREND ANALYSIS'),
      ...(pvVideos.length > 0
        ? [
            `<div id="sec-video"></div>`,
            renderOfficialVideoGallery(pvVideos, '🎬 今チェックしたい無料公式アニメPV'),
          ]
        : []),
      renderSectionHeading('ニコニコ動画 アニメ熱量ランキング', 'コメント数・コメント率に注目（再生数は集計データとして掲載）', 'sec-nico'),
      renderNiconicoTable(bundle.animeSources.niconico.byComments, 'コメント数上位（直近30日）', affiliateConfig, { showRowAffiliates: false }),
      renderNiconicoTable(bundle.animeSources.niconico.byViews, '再生数上位（直近30日）', affiliateConfig, { showRowAffiliates: false }),
      ...(verifiedNetflixJp.length > 0
        ? [
            renderSectionHeading('Netflix 週間Top 10（アニメ抜粋）', '実写・ドラマを除いた注目アニメ作品', 'sec-netflix-jp'),
            renderNetflixTable(verifiedNetflixJp, '日本 週間Top 10（アニメ）', affiliateConfig, { showRowAffiliates: false }),
          ]
        : []),
      ...(verifiedNetflixGlobal.length > 0
        ? [
            `<div id="sec-netflix-gl"></div>`,
            renderNetflixTable(verifiedNetflixGlobal, '世界（非英語）Top 10（アニメ）', affiliateConfig, { showRowAffiliates: false }),
          ]
        : []),
      ...(hasActiveVod ? [renderVodComparisonBox(affiliateConfig)] : []),
      ...animeCommerceBlock(6, 'トレンド上位アニメの原作コミック・Blu-ray・グッズ'),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      '出典: ニコニコ動画スナップショット検索API v2 / Netflix Tudum Top 10 公式TSV',
      '※ニコニコ動画の過去話は有料化している場合があるため、記事内には無料視聴できる公式YouTube PVのみを埋め込んでいます。',
      imageAttrNote,
    ];
  } else if (articleType === 'game-streamer-popular') {
    isMinimalRankingLayout = true;
    includesYoutubeStandalone = gameDiscovery.youtubeStandaloneHighlights.length > 0;
    const topGame = gameDiscovery.popularGames[0]?.title ?? '集計中';
    const leadGameForEyecatch = gameDiscovery.popularGames.find((g) => Boolean(g.capsuleImage));
    featuredEyecatch = makeSteamGameEyecatch(
      leadGameForEyecatch?.capsuleImage,
      leadGameForEyecatch?.storeUrl,
    );
    title = `今売れてるおすすめ人気ゲームTOP10｜1位は『${topGame}』Steam売上＆高評価厳選【${asOfDateJst}】`;
    keywords = ['人気ゲーム', 'Steam売上', 'おすすめゲーム', 'ゲーム配信'];
    heroTitle = '今売れてる＆高評価のゲーム人気 TOP10';
    heroSubtitle = '国内Steam売上上位・セール話題作・高評価タイトルから厳選';
    summaryPoints = [
      `1位は『${topGame}』。国内Steam売上上位・高評価（好評率65%以上）・話題性で厳選`,
      '上位3作は遊びどころと今始める理由を深掘り、4〜10位は一目で比較できる一覧に整理',
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: buildGameFeaturedInputs(gameDiscovery.popularGames),
      streamerTopics: gameDiscovery.youtubeStandaloneHighlights
        .slice(0, 6)
        .map((v) => `${v.channelName}: ${v.title}`),
    });
    const compactGameFooterPr = hasActiveBuyback
      ? [renderMediaBuybackAffiliateBox('game', affiliateConfig)]
      : hasGearAffiliate
        ? [renderGamingGearAffiliateBox(affiliateConfig)]
        : [];
    sectionsHtml = [
      renderGameRankingShowcase(gameDiscovery.popularGames, affiliateConfig, {
        itemReviews: commentary.itemReviews,
      }),
      ...(gameDiscovery.twitchActive
        ? [
            renderSectionHeading('Twitch 配信盛り上がり集計', 'ゲームカテゴリ別の配信規模＆継続度', 'sec-twitch'),
            renderTwitchGameTable(bundle.gameStreamers.twitch.topGames, bundle.gameStreamers.twitch.clips),
          ]
        : []),
      `<div id="sec-yt"></div>`,
      renderYoutubeStandaloneSection(gameDiscovery.youtubeStandaloneHighlights, ytStreamerSummaryNote, {
        embedTopCount: 2,
        maxPerChannel: 1,
        maxItems: 6,
      }),
      ...compactGameFooterPr,
    ];
    faqItems = [
      {
        question: '今いちばん売れているおすすめ人気ゲームは何ですか？',
        answer: `${asOfDateJst}集計時点の1位は『${topGame}』です。上位3作は遊びどころと始める理由を詳しく紹介し、4位〜10位も一覧で比較できます。`,
      },
      {
        question: 'このゲームランキングの選出基準は？',
        answer: '国内Steamストア売上上位・セール話題性・レビュー好評率（65%以上）をもとに厳選しています。YouTube配信タイトルは規約準拠のため別枠で独立表示しています。',
      },
    ];
    sourceNotes = [
      'ゲームデータ出典: Steam日本ストア売上・セール情報 / Steamレビュー集計 / 4Gamer・GAME Watch・インサイド・電ファミ・AUTOMATON RSS',
      imageAttrNote,
    ];
  } else if (articleType === 'game-hidden-gems-and-sales') {
    isMinimalRankingLayout = true;
    const gemCount = gameDiscovery.hiddenGemsAndInteresting.filter((g) => g.isHiddenGem).length;
    const highRatedCount = gameDiscovery.hiddenGemsAndInteresting.filter(
      (g) => (g.steamPositiveRatioPct ?? 0) >= 80,
    ).length;
    const gemsTop = gameDiscovery.hiddenGemsAndInteresting.slice(0, 8);
    const topGemWithImg = gemsTop.find((g) => g.capsuleImage);
    const topSaleWithImg = gameDiscovery.saleHighlights.find(
      (s) => s.largeCapsuleImage || s.smallCapsuleImage,
    );
    featuredEyecatch =
      makeSteamGameEyecatch(topGemWithImg?.capsuleImage, topGemWithImg?.storeUrl) ??
      makeSteamGameEyecatch(
        topSaleWithImg?.largeCapsuleImage ?? topSaleWithImg?.smallCapsuleImage,
        topSaleWithImg?.storeUrl,
      );
    const maxDisc = gameDiscovery.saleHighlights[0]?.discountPercent ?? 0;
    title = `おすすめ神ゲー＆隠れた良ゲー特集｜Steam日本セール高評価タイトル厳選【${asOfDateJst}】`;
    keywords = ['隠れた良ゲー', 'Steamセール', 'インディーゲーム', '好評率'];
    heroTitle = '高評価＆隠れた良ゲー発掘｜Steamセール厳選';
    heroSubtitle = 'レビュー好評率と割引率から、いま本当にハズレのない注目タイトルだけを厳選';
    summaryPoints = [
      gemCount > 0
        ? `隠れた良ゲー候補 ${gemCount} 作をピックアップ`
        : `好評率80%以上の高評価ゲーム ${highRatedCount} 作を厳選`,
      `現在割引中のSteamセール注目作 ${gameDiscovery.saleHighlights.length} 本（最大-${maxDisc}%）`,
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: buildGameFeaturedInputs(gemsTop),
    });
    sectionsHtml = [
      `<div id="sec-gems" data-game-gems-showcase="1"></div>`,
      renderGameRankingShowcase(gemsTop, affiliateConfig, {
        itemReviews: commentary.itemReviews,
        sectionHeading: '💎 高評価＆隠れた良ゲー厳選ピックアップ',
        whyHotLabel: '💎 評価・おすすめポイント',
        subHeading: `4位〜${gemsTop.length}位 良ゲー＆注目作一覧`,
      }),
      `<div id="sec-sales" data-game-sales-showcase="1"></div>`,
      renderSectionHeading(
        `🔥 Steam日本ストア 大幅割引セール一覧${maxDisc > 0 ? `（最大-${maxDisc}%）` : ''}`,
        '割引率降順・日本円価格＆公式ストア直リンク',
        'sec-sales-heading',
      ),
      renderSteamSaleTable(gameDiscovery.saleHighlights, affiliateConfig),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('game', affiliateConfig)]
        : []),
    ];
    sourceNotes = [
      '出典: Steam公式Storefront API (featuredcategories / appdetails) およびレビュー集計データ',
      imageAttrNote,
    ];
  } else if (articleType === 'game-want-to-play-radar') {
    isMinimalRankingLayout = true;
    accentHex = '#0d9488';
    const wantTop = gameDiscovery.wantToPlayGames.slice(0, 8);
    const cleanGameNews = filterCleanGameNewsItems(bundle.feeds.gameItems, 8);
    const topWantWithImg = wantTop.find((g) => g.capsuleImage);
    const topNewWithImg = bundle.steam.newReleases.find(
      (s) => s.largeCapsuleImage || s.smallCapsuleImage,
    );
    featuredEyecatch =
      makeSteamGameEyecatch(topWantWithImg?.capsuleImage, topWantWithImg?.storeUrl) ??
      makeSteamGameEyecatch(
        topNewWithImg?.largeCapsuleImage ?? topNewWithImg?.smallCapsuleImage,
        topNewWithImg?.storeUrl,
      );
    title = `新作ゲーム＆無料体験版おすすめまとめ｜Steam注目作＆最新初報【${asOfDateJst}】`;
    keywords = ['新作ゲーム', '無料体験版', 'Steam新作', '期待作'];
    heroTitle = '新作ゲーム＆無料体験版レーダー';
    heroSubtitle = 'これから話題になる新作・近日登場・体験版ありタイトルとノイズ除去済み初報を厳選';
    summaryPoints = [
      `注目新作・体験版ピックアップ ${wantTop.length} タイトル`,
      `ノイズ除去済みの国内ゲーム初報 ${cleanGameNews.length} 件`,
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: buildGameFeaturedInputs(wantTop),
      newsHeadlines: cleanGameNews.slice(0, 6).map((i) => i.title),
    });
    sectionsHtml = [
      `<div id="sec-want" data-game-radar-showcase="1"></div>`,
      renderGameRankingShowcase(wantTop, affiliateConfig, {
        itemReviews: commentary.itemReviews,
        sectionHeading: '🕹️ いまチェックしたい新作＆無料体験版ピックアップ',
        whyHotLabel: '🕹️ 注目ポイント・体験版',
        subHeading: `4位〜${wantTop.length}位 新作・近日登場一覧`,
      }),
      ...(cleanGameNews.length > 0
        ? [
            `<div id="sec-news" data-game-news-clean="1"></div>`,
            renderSectionHeading(
              '📰 新作・体験版ゲームニュース厳選（ノイズ除去済み）',
              'コスプレ・書籍セール等を除外した純ゲーム情報のみ掲載',
              'sec-news-heading',
            ),
            renderNewsLinkList(cleanGameNews, 8),
          ]
        : []),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('game', affiliateConfig)]
        : []),
    ];
    sourceNotes = [
      '出典: Steam公式Storefront API / 4Gamer.net / GAME Watch / インサイド / 電ファミニコゲーマー / AUTOMATON / Googleニュース',
      imageAttrNote,
    ];
  } else if (articleType === 'game-streamer-buzz-digest') {
    isMinimalRankingLayout = true;
    includesYoutubeStandalone = gameDiscovery.youtubeStandaloneHighlights.length > 0;
    const cleanNicoGame = filterCleanNiconicoGameVideos(
      bundle.gameStreamers.niconicoGameVideos.byComments,
      8,
    );
    const buzzSaleWithImg = gameDiscovery.saleHighlights.find(
      (s) => s.largeCapsuleImage || s.smallCapsuleImage,
    );
    const buzzPopWithImg = gameDiscovery.popularGames.find((g) => g.capsuleImage);
    featuredEyecatch =
      makeSteamGameEyecatch(
        buzzSaleWithImg?.largeCapsuleImage ?? buzzSaleWithImg?.smallCapsuleImage,
        buzzSaleWithImg?.storeUrl,
      ) ??
      makeSteamGameEyecatch(buzzPopWithImg?.capsuleImage, buzzPopWithImg?.storeUrl);
    title = `週末に遊びたいおすすめゲーム配信・実況トレンド＆Steamセールまとめ【${asOfDateJst}】`;
    keywords = ['ゲーム実況', 'ニコニコ実況', 'YouTube配信', '週末ゲーム'];
    heroTitle = '週末向け｜配信動画 & 実況トレンド・セール厳選';
    heroSubtitle = '国内注目ゲーム配信（タップ再生対応）・ニコニコ実況上位・Steamセールを一挙チェック';
    summaryPoints = [
      `YouTube国内注目ゲーム配信（チャンネル重複調整・タップ再生対応）`,
      `ニコニコ「実況プレイ動画」直近30日コメント上位 ${cleanNicoGame.length} 件`,
      `週末お買い得Steamセール ${gameDiscovery.saleHighlights.length} 本`,
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: buildGameFeaturedInputs(gameDiscovery.popularGames.slice(0, 4)),
      streamerTopics: gameDiscovery.youtubeStandaloneHighlights
        .slice(0, 6)
        .map((v) => `${v.channelName}: ${v.title}`),
    });
    sectionsHtml = [
      `<div id="sec-yt"></div>`,
      renderYoutubeStandaloneSection(
        gameDiscovery.youtubeStandaloneHighlights,
        ytStreamerSummaryNote,
        { embedTopCount: 3, maxPerChannel: 2, maxItems: 8 },
      ),
      renderSectionHeading(
        '💬 ニコニコ動画 実況プレイ動画トレンド',
        '直近30日投稿・コメント数上位（雑談・歌系ノイズ除外済み）',
        'sec-nico-game',
      ),
      renderNiconicoTable(cleanNicoGame, '実況動画 コメント数上位', affiliateConfig, {
        showRowAffiliates: false,
      }),
      renderSectionHeading(
        '🔥 週末お買い得 Steam日本ストア セール注目作',
        '日本ストア割引率順（画像・公式リンク付き）',
        'sec-sales',
      ),
      renderSteamSaleTable(gameDiscovery.saleHighlights, affiliateConfig),
      ...(hasActiveBuyback
        ? [renderMediaBuybackAffiliateBox('game', affiliateConfig)]
        : []),
    ];
    sourceNotes = [
      '出典: YouTube無料RSS (独立表示) / ニコニコ動画スナップショットAPI v2 / Steam公式API',
      imageAttrNote,
    ];
  } else {
    // weekly-anime-game-wrapup
    isMinimalRankingLayout = true;
    includesYoutubeStandalone = gameDiscovery.youtubeStandaloneHighlights.length > 0;
    const wrapupGameWithImg = gameDiscovery.popularGames.find((g) => g.capsuleImage);
    featuredEyecatch =
      makeSteamGameEyecatch(wrapupGameWithImg?.capsuleImage, wrapupGameWithImg?.storeUrl) ??
      findFirstRankingAnimeEyecatch();
    accentHex = '#f59e0b';
    const wrapupAnimeTop = animeRanking.entries.slice(0, 5);
    const wrapupGameTop = gameDiscovery.popularGames.slice(0, 5);
    const pvByNormalizedTitle: Record<string, OfficialVideoEmbedItem> = {};
    const usedWrapupPvIds = new Set<string>();
    for (const entry of wrapupAnimeTop) {
      const picked = resolveOfficialPvForWork(
        entry.displayTitle,
        entry.normalizedTitle,
        usedWrapupPvIds,
      );
      if (picked) {
        pvByNormalizedTitle[entry.normalizedTitle] = picked;
      }
    }
    title = `今週のアニメ・ゲーム・ポケカ人気ランキング総まとめ【${asOfDateJst}】`;
    keywords = ['週次まとめ', 'アニメランキング', '人気ゲーム', 'ポケカ'];
    heroTitle = '週次トレンド総まとめ｜アニメ × ゲーム × ポケカ';
    heroSubtitle = '今週のアニメTOP5（公式PV付き）・人気ゲームTOP5・国内配信・ポケカ統合枠を一気に振り返り';
    summaryPoints = [
      `アニメ注目1位: 『${wrapupAnimeTop[0]?.displayTitle ?? '集計中'}』`,
      `ゲーム注目1位: 『${wrapupGameTop[0]?.title ?? '集計中'}』`,
      params.pokecaHighlightSummary ?? 'ポケカ（ゲーム統合枠）も毎週水・日にカテゴリ「ポケモン」で更新中',
    ];
    commentary = await runMediaCommentary({
      headline: title,
      highlights: summaryPoints,
      featuredItems: [
        ...buildAnimeRankingFeaturedInputs(wrapupAnimeTop.slice(0, 4), metaByNormalizedTitle),
        ...buildGameFeaturedInputs(wrapupGameTop.slice(0, 4)),
      ],
      streamerTopics: gameDiscovery.youtubeStandaloneHighlights
        .slice(0, 4)
        .map((v) => `${v.channelName}: ${v.title}`),
    });
    sectionsHtml = [
      `<div id="sec-anime-top" data-wrapup-anime="1"></div>`,
      renderSectionHeading(
        '🏆 今週のアニメ総合人気ランキングTOP5（公式PV＆Prime Video付き）',
        '複数ソース総合集計・タップ再生できる公式PV搭載',
        'sec-anime-top-heading',
      ),
      renderAnimeRankingShowcase(wrapupAnimeTop, affiliateConfig, {
        imageByNormalizedTitle,
        metaByNormalizedTitle,
        itemReviews: commentary.itemReviews,
        pvByNormalizedTitle,
        asOfDateJst,
        activeSources: animeRanking.activeSources,
      }),
      `<div id="sec-game-top" data-wrapup-game="1"></div>`,
      renderGameRankingShowcase(wrapupGameTop, affiliateConfig, {
        itemReviews: commentary.itemReviews,
        sectionHeading: '🎮 今週の人気ゲームTOP5（Steam売上・評価＆公式ストア）',
        subHeading: '4位〜5位 スピードチェック一覧',
      }),
      `<div id="sec-yt"></div>`,
      renderYoutubeStandaloneSection(
        gameDiscovery.youtubeStandaloneHighlights,
        ytStreamerSummaryNote,
        { embedTopCount: 2, maxPerChannel: 2, maxItems: 6 },
      ),
      renderSectionHeading(
        '🃏 ポケモンカード統合ハイライト',
        '毎週 水・日の夜便で相場・デッキ構築・注目カードを自動公開',
        'sec-pokeca',
      ),
      `<div style="padding:14px 16px;background:#fffbeb;border:1px solid #fcd34d;border-left:4px solid #f59e0b;border-radius:8px;font-size:13px;line-height:1.7;color:#78350f;">${escapeHtml(params.pokecaHighlightSummary ?? 'ポケモンカード記事はカテゴリ「ポケモン」に統合し、週2回（水・日）で厳選更新しています。')}</div>`,
      renderPokecaPhotoGallery(pokecaCards, affiliateConfig),
      ...(hasGoodsAffiliate && (animeCommerce.length > 0 || gameCommerce.length > 0)
        ? [
            renderCommerceProductGallery(
              [...animeCommerce.slice(0, 3), ...gameCommerce.slice(0, 3)],
              '今週のおすすめアニメ・ゲーム商品',
              affiliateConfig,
              '#f59e0b',
            ),
          ]
        : hasGoodsAffiliate
          ? [renderAnimeGoodsAffiliateBox('今期アニメ 原作コミック', affiliateConfig)]
          : []),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('cross', affiliateConfig)]
        : []),
      ...(hasActiveVod ? [renderVodComparisonBox(affiliateConfig)] : []),
    ];
    sourceNotes = [
      '出典: Annict / AniList / Netflix Tudum / ニコニコ動画API v2 / しょぼいカレンダー / Steam公式API / ポケカ統合データベース',
      imageAttrNote,
    ];
  }

  if (hasWorkProfiles && (domain === 'anime' || domain === 'cross')) {
    sourceNotes = [
      ...sourceNotes,
      '作品概要・ジャンル参照: Wikipedia（CC BY-SA 4.0） / Kitsu API',
    ];
  }

  const dedupeKey = buildSlotDedupeKey(asOfDateJst, slot, articleType, targetAnimeKey);
  const explicitEyecatch = params.eyecatchUrl;
  let resolvedEyecatchUrl: string | null = null;
  let eyecatchSource: NonNullable<GeneratedArticle['eyecatchSource']> = 'none';
  let headerBannerHtml = '';

  if (explicitEyecatch !== undefined) {
    if (typeof explicitEyecatch === 'string' && explicitEyecatch.trim().length > 0) {
      resolvedEyecatchUrl = explicitEyecatch.trim();
      eyecatchSource = 'custom';
      headerBannerHtml = renderMediaEyecatchBanner(
        resolvedEyecatchUrl,
        title,
        `${domain.toUpperCase()} // ${categoryName}`,
        accentHex,
        heroTitle,
        heroSubtitle,
      );
    } else {
      headerBannerHtml = renderMediaHeroBanner(
        `${domain.toUpperCase()} // ${categoryName}`,
        heroTitle,
        heroSubtitle,
        accentHex,
      );
    }
  } else if (featuredEyecatch) {
    resolvedEyecatchUrl = featuredEyecatch.imageUrl;
    eyecatchSource = featuredEyecatch.source;
    headerBannerHtml = renderMediaEyecatchBanner(
      featuredEyecatch.imageUrl,
      title,
      `${domain.toUpperCase()} // ${categoryName}`,
      accentHex,
      heroTitle,
      heroSubtitle,
      {
        fit: featuredEyecatch.fit,
        linkUrl: featuredEyecatch.linkUrl,
        isAffiliateLink: featuredEyecatch.isAffiliateLink,
        creditLabel: featuredEyecatch.creditLabel,
      },
    );
  } else if (
    typeof params.fallbackEyecatchUrl === 'string' &&
    params.fallbackEyecatchUrl.trim().length > 0
  ) {
    resolvedEyecatchUrl = params.fallbackEyecatchUrl.trim();
    eyecatchSource = 'fallback-illustration';
    headerBannerHtml = renderMediaEyecatchBanner(
      resolvedEyecatchUrl,
      title,
      `${domain.toUpperCase()} // ${categoryName}`,
      accentHex,
      heroTitle,
      heroSubtitle,
    );
  } else {
    headerBannerHtml = renderMediaHeroBanner(
      `${domain.toUpperCase()} // ${categoryName}`,
      heroTitle,
      heroSubtitle,
      accentHex,
    );
  }

  const historyForRelated = params.history ?? readPublishHistory();
  const relatedArticlesHtml = renderRelatedArticlesBox(historyForRelated.records, {
    articleType,
    categoryName,
    dedupeKey,
    domain,
  });

  const ogpFallbackUrl =
    isMinimalRankingLayout &&
    featuredEyecatch &&
    !explicitEyecatch &&
    typeof params.fallbackEyecatchUrl === 'string' &&
    /^https:\/\/livedoor\.blogimg\.jp\//i.test(params.fallbackEyecatchUrl.trim())
      ? params.fallbackEyecatchUrl.trim()
      : null;
  const ogpFallbackBlock = ogpFallbackUrl
    ? `<div data-livedoor-ogp-fallback="1" style="margin:14px 0 6px 0;text-align:center;"><img src="${escapeHtml(ogpFallbackUrl)}" alt="${escapeHtml(heroTitle)}" width="320" height="180" loading="lazy" style="display:inline-block;width:100%;max-width:320px;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1;" /></div>`
    : '';

  const faqBlock = renderFaqMicrodataSection(faqItems);
  const innerHtmlBody = [
    buildPrDisclosureHtml(domain),
    headerBannerHtml,
    `<p style="font-size:15px;line-height:1.85;color:#1e293b;margin:0 0 16px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    ...(isMinimalRankingLayout
      ? []
      : [
          renderQuickSummaryBox(summaryPoints),
          renderKpiGrid(kpis),
          renderTableOfContents(tocItems),
        ]),
    ...sectionsHtml,
    `<div style="margin:20px 0 18px 0;padding:14px 16px;background:#f8fafc;border-left:4px solid ${escapeHtml(accentHex)};border-radius:8px;font-size:13.5px;line-height:1.75;color:#1e293b;"><div style="font-weight:800;margin-bottom:4px;">✍️ 今週の編集部まとめ</div><div>${escapeHtml(commentary.analystInsight)}</div><div style="font-size:12px;color:#64748b;margin-top:6px;">※${escapeHtml(commentary.riskNote)}</div></div>`,
    faqBlock,
    ogpFallbackBlock,
    relatedArticlesHtml,
    buildMediaDisclaimerHtml({
      asOfDateJst,
      domain: domain === 'pokeca' ? 'cross' : domain,
      sourceNotes,
      generatedBy: commentary.generatedBy,
      includesYoutubeStandalone,
    }),
  ].join('');

  const htmlBody = wrapWithArticleMicrodata({
    headline: title,
    datePublished: asOfDateJst,
    dateModified: asOfDateJst,
    articleSection: categoryName,
    description: commentary.leadParagraph,
    imageUrl: resolvedEyecatchUrl,
    bodyHtml: innerHtmlBody,
  });

  return {
    articleType,
    asOfDateJst,
    dedupeKey,
    title,
    categoryName,
    keywords,
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
    slot,
    domain,
    eyecatchUrl: resolvedEyecatchUrl,
    eyecatchSource,
    ...(targetAnimeKey ? { targetAnimeKey } : {}),
  };
}
