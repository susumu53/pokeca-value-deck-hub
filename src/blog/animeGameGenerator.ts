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
} from '@/blog/affiliate';
import {
  AnimeVisualFeatureCard,
  OfficialVideoEmbedItem,
  PokecaHighlightCard,
  renderAnimeGoodsAffiliateBox,
  renderAnimeRankingCards,
  renderAnimeSpotlightCards,
  renderAnimeVisualFeatureCards,
  renderBroadcastScheduleTable,
  renderCommerceProductGallery,
  renderGamingGearAffiliateBox,
  renderMediaBuybackAffiliateBox,
  renderMediaEyecatchBanner,
  renderMediaHeroBanner,
  renderNetflixTable,
  renderNewsLinkList,
  renderNiconicoTable,
  renderOfficialVideoGallery,
  renderPokecaPhotoGallery,
  renderSectionVisualBanner,
  renderSteamDiscoveryCards,
  renderSteamSaleTable,
  renderTwitchGameTable,
  renderVodComparisonBox,
  renderYoutubeStandaloneSection,
} from '@/blog/animeGameTemplates';
import {
  buildMediaDisclaimerHtml,
  buildPrDisclosureHtml,
  escapeHtml,
} from '@/blog/compliance';
import { GeminiEnhanceOptions, generateEditorialCommentary } from '@/blog/geminiEnhancer';
import {
  renderKpiGrid,
  renderQuickSummaryBox,
  renderSectionHeading,
  renderTableOfContents,
} from '@/blog/htmlTemplates';
import {
  PublishHistory,
  selectNextAnimeForSpotlight,
} from '@/blog/publishHistory';
import { buildSlotDedupeKey } from '@/blog/scheduleRouter';
import { getSectionBannerUrl } from '@/blog/thumbnailStore';
import { AnimeGameArticleType, EditorialContext, GeneratedArticle } from '@/blog/types';
import { buildCompositeAnimeRanking } from '@/lib/animeRanking';
import { buildGameDiscoveryReport } from '@/lib/gameDiscovery';
import {
  extractCleanDisplayTitle,
  normalizeAnimeWorkKey,
} from '@/lib/mediaCommerceCore.mjs';
import { getLogicalCards, getPhysicalCards } from '@/lib/repository';
import {
  AnimeGameFeedsSnapshot,
  AnimeSourcesSnapshot,
  ContentDomain,
  GameStreamersSnapshot,
  MediaCommerceItem,
  MediaCommerceSnapshot,
  SteamStoreSnapshot,
  SyoboiBroadcastItem,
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

interface SpotlightAnimeProfile {
  workKey: string;
  displayTitle: string;
  badge: string;
  broadcastInfo: string;
  appealText: string;
  episodeCountHint: number;
  ratingHint: number | null;
  products: MediaCommerceItem[];
  youtubeVideos: OfficialVideoEmbedItem[];
  niconicoVideos: OfficialVideoEmbedItem[];
  scheduleItems: SyoboiBroadcastItem[];
}

function buildSpotlightAnimeProfiles(bundle: AnimeGameDataBundle): SpotlightAnimeProfile[] {
  const map = new Map<string, SpotlightAnimeProfile>();
  const galleries = bundle.mediaCommerce?.workGalleries ?? {};
  const fallbackAnimeItems = bundle.mediaCommerce?.animeItems ?? [];

  const ensureProfile = (rawTitle: string, badge = '注目アニメ'): SpotlightAnimeProfile | null => {
    if (!rawTitle || !/[\u3040-\u30ff\u3400-\u9fff]/.test(rawTitle)) return null;
    if (/特別編成|特番|放送休止|声優と夜あそび|関連特番/.test(rawTitle)) return null;
    const displayTitle = extractCleanDisplayTitle(rawTitle);
    const workKey = normalizeAnimeWorkKey(displayTitle);
    if (!displayTitle || displayTitle.length < 2 || displayTitle.length > 34 || !workKey) return null;
    const existing = map.get(workKey);
    if (existing) return existing;

    const matchedProducts: MediaCommerceItem[] = [...(galleries[workKey] ?? [])];
    if (matchedProducts.length === 0) {
      for (const item of fallbackAnimeItems) {
        const hay = normalizeAnimeWorkKey(item.title);
        if (workKey.length >= 3 && hay.includes(workKey)) {
          matchedProducts.push(item);
        }
      }
    }

    const created: SpotlightAnimeProfile = {
      workKey,
      displayTitle,
      badge,
      broadcastInfo: '放送・配信スケジュール随時更新',
      appealText: `いま注目を集めている『${displayTitle}』。作品の世界観や最新エピソード、公式動画や原作コミックから気軽に楽しめます。`,
      episodeCountHint: 0,
      ratingHint: null,
      products: matchedProducts,
      youtubeVideos: [],
      niconicoVideos: [],
      scheduleItems: [],
    };
    map.set(workKey, created);
    return created;
  };

  // Seed from Syoboi broadcasts
  for (const b of [...bundle.animeSources.syoboi.todayTomorrow, ...bundle.animeSources.syoboi.highlights7Days]) {
    const profile = ensureProfile(b.title, b.flagLabel || '放送中・注目');
    if (!profile) continue;
    profile.scheduleItems.push(b);
    const epCount = b.subTitle
      ? b.subTitle.split('/').filter((s) => s.trim().startsWith('#')).length
      : 0;
    if (epCount > profile.episodeCountHint) profile.episodeCountHint = epCount;
    if (profile.broadcastInfo === '放送・配信スケジュール随時更新') {
      const startLabel = /^\d{9,11}/.test(b.startAtIso)
        ? (() => {
            const d = new Date(Number(b.startAtIso.match(/^(\d{9,11})/)![1]) * 1000 + 9 * 3600 * 1000);
            return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
          })()
        : b.startAtIso.slice(5, 16).replace('T', ' ');
      profile.broadcastInfo = `${b.channelName} ／ ${startLabel} JST`;
    }
  }

  // Attach Niconico official so... videos
  for (const v of [...bundle.animeSources.niconico.byViews, ...bundle.animeSources.niconico.byComments]) {
    if (!/^so\d+$/.test(v.contentId)) continue;
    const profile = ensureProfile(v.title, 'ニコニコ配信人気');
    if (!profile) continue;
    if (!profile.niconicoVideos.some((ev) => ev.id === v.contentId)) {
      profile.niconicoVideos.push({
        platform: 'niconico',
        id: v.contentId,
        title: v.title,
      });
    }
  }

  // Attach YouTube official PV videos
  for (const entry of bundle.animeSources.youtubePvCache.entries) {
    if (!entry.matchedTitle) continue;
    const profile = ensureProfile(entry.matchedTitle, '公式PV公開中');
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

  // Enrich appeal copy based on available signals (non-ranking editorial prose)
  const profiles = Array.from(map.values()).map((p) => {
    const bits: string[] = [];
    if (p.episodeCountHint >= 2) {
      bits.push(`直近で計${p.episodeCountHint}話分の一挙放送・配信枠が組まれており、今から一気に追いかけやすいタイミングです。`);
    } else if (p.scheduleItems.length > 0) {
      bits.push(`${p.broadcastInfo} に放送枠あり。最新話チェックとあわせて原作コミックや円盤から世界観を深掘りできます。`);
    }
    if (p.youtubeVideos.length > 0) {
      bits.push(`公式YouTubeチャンネルで最新PV・切り抜き動画も公開中。まずは映像で雰囲気を確認してみてください。`);
    }
    if (p.niconicoVideos.length > 0) {
      bits.push(`ニコニコ動画の公式配信枠でも視聴・コメントが盛り上がっている注目作です。`);
    }
    if (p.ratingHint !== null) {
      bits.push(`海外ファンコミュニティ（Kitsu）でも平均 ${p.ratingHint.toFixed(1)} 点と安定した支持を得ています。`);
    }
    if (bits.length > 0) {
      p.appealText = bits.join(' ');
    }
    return p;
  });

  // Sort so works with real cover images + embedded videos come FIRST
  return profiles.sort((a, b) => {
    const scoreA =
      (a.products.length > 0 ? 50 + a.products.length * 10 : 0) +
      (a.youtubeVideos.length > 0 ? 30 : 0) +
      (a.niconicoVideos.length > 0 ? 30 : 0) +
      (a.scheduleItems.length > 0 ? 15 : 0);
    const scoreB =
      (b.products.length > 0 ? 50 + b.products.length * 10 : 0) +
      (b.youtubeVideos.length > 0 ? 30 : 0) +
      (b.niconicoVideos.length > 0 ? 30 : 0) +
      (b.scheduleItems.length > 0 ? 15 : 0);
    return scoreB - scoreA;
  });
}

function toVisualFeatureCards(profiles: SpotlightAnimeProfile[]): AnimeVisualFeatureCard[] {
  return profiles.map((p) => ({
    title: p.displayTitle,
    subtitle: p.broadcastInfo,
    appealText: p.appealText,
    badge: p.badge,
    imageUrl: p.products[0]?.imageUrl ?? null,
    priceYen: p.products[0]?.priceYen ?? null,
    yahooProductUrl: p.products[0]?.yahooUrl ?? null,
  }));
}

function pickFallbackOfficialYoutubeVideos(
  bundle: AnimeGameDataBundle,
  limit = 2,
  excludeIds: Set<string> = new Set(),
): OfficialVideoEmbedItem[] {
  const result: OfficialVideoEmbedItem[] = [];
  for (const e of bundle.animeSources.youtubePvCache.entries) {
    if (!e?.videoId || excludeIds.has(e.videoId)) continue;
    // Prefer PV/trailer/anime videos first
    result.push({
      platform: 'youtube',
      id: e.videoId,
      title: e.title,
      channelName: e.channelTitle,
    });
    if (result.length >= limit) break;
  }
  return result;
}

export async function generateAnimeGameArticle(params: {
  articleType: AnimeGameArticleType;
  asOfDateJst: string;
  affiliateConfig: AffiliateConfig;
  geminiOptions?: GeminiEnhanceOptions;
  bundle?: AnimeGameDataBundle;
  pokecaHighlightSummary?: string;
  eyecatchUrl?: string | null;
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

  const animeRanking = buildCompositeAnimeRanking(bundle.animeSources, bundle.feeds, asOfDateJst, 10);
  const spotlightProfiles = buildSpotlightAnimeProfiles(bundle);
  const imageByNormalizedTitle: Record<string, { imageUrl: string; yahooUrl?: string }> = {};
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
  }
  const gameDiscovery = buildGameDiscoveryReport(
    bundle.gameStreamers,
    bundle.steam,
    bundle.feeds,
    asOfDateJst,
  );

  let targetAnimeKey: string | undefined;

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

  if (articleType === 'anime-work-spotlight') {
    const emptyHistory: PublishHistory = params.history ?? { records: [] };
    const picked =
      selectNextAnimeForSpotlight(spotlightProfiles, emptyHistory, params.targetAnime) ?? {
        workKey: 'featured-anime',
        displayTitle: animeRanking.entries[0]?.displayTitle ?? '今期注目アニメ',
        badge: '注目アニメ',
        broadcastInfo: '放送・配信スケジュール随時更新',
        appealText: '公式動画とあわせてチェックしたい注目アニメ作品です。',
        episodeCountHint: 0,
        ratingHint: null,
        products: animeCommerce.slice(0, 3),
        youtubeVideos: [],
        niconicoVideos: [],
        scheduleItems: [],
      };
    targetAnimeKey = picked.workKey;
    accentHex = '#f43f5e';
    title = `【アニメ紹介】『${picked.displayTitle}』の見どころ・公式動画＆原作・関連グッズまとめ`;
    keywords = [picked.displayTitle, 'アニメ紹介', '公式PV', '原作コミック', 'Blu-ray'];
    heroTitle = `『${picked.displayTitle}』注目アニメ深掘り特集`;
    heroSubtitle = '順位ではなく1作品の魅力にフォーカス｜公式動画・放送枠・原作＆関連商品を一挙紹介';
    summaryPoints = [
      `今回紹介する作品は『${picked.displayTitle}』（${picked.broadcastInfo}）`,
      `関連商品・ビジュアル画像 ${picked.products.length > 0 ? picked.products.length : animeCommerce.slice(0, 3).length} 点＋公式動画埋め込み付き`,
      '他社ニュースサイトへのリンクを排除し、公式動画と購入導線を1記事に凝縮',
    ];
    const directVideos: OfficialVideoEmbedItem[] = [
      ...picked.youtubeVideos.slice(0, 1),
      ...picked.niconicoVideos.slice(0, 1),
    ];
    const videosToEmbed =
      directVideos.length > 0
        ? directVideos
        : pickFallbackOfficialYoutubeVideos(bundle, 2);
    const videoHeading =
      directVideos.length > 0
        ? `🎬 『${picked.displayTitle}』公式動画で世界観をチェック`
        : '🎬 あわせてチェックしたい公式アニメ最新PV（スタジオ公式チャンネル）';

    const spotlightGalleryItems =
      picked.products.length > 0
        ? [
            ...picked.products,
            ...animeCommerce.filter((a) => !picked.products.some((p) => p.imageUrl === a.imageUrl)),
          ].slice(0, 6)
        : animeCommerce.slice(0, 6);

    const otherWorks = spotlightProfiles
      .filter((p) => p.workKey !== picked.workKey)
      .slice(0, 3);

    tocItems = [
      { id: 'sec-profile', label: `『${picked.displayTitle}』作品紹介＆ビジュアル` },
      ...(videosToEmbed.length > 0 ? [{ id: 'sec-video', label: '公式動画・PVを視聴' }] : []),
      { id: 'sec-points', label: '今から楽しむ3つのポイント' },
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '原作コミック・Blu-ray・関連商品（PR）' }] : []),
      ...(otherWorks.length > 0 ? [{ id: 'sec-more', label: 'あわせて観たい注目アニメ3選' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・円盤・フィギュア宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: '特集作品', value: picked.displayTitle, accentColor: '#f43f5e' },
      { label: '公式動画', value: `${videosToEmbed.length}本埋込`, accentColor: '#6366f1' },
      { label: '関連商品画像', value: `${spotlightGalleryItems.length}枚`, accentColor: '#d97706' },
    ];
    sectionsHtml = [
      renderSectionHeading(`『${picked.displayTitle}』作品ビジュアル＆紹介`, picked.broadcastInfo, 'sec-profile'),
      renderAnimeVisualFeatureCards(toVisualFeatureCards([picked]), affiliateConfig),
      ...(videosToEmbed.length > 0
        ? [
            renderSectionHeading('公式動画・PVで雰囲気をチェック', 'YouTube / ニコニコ動画 公式プレーヤー埋め込み', 'sec-video'),
            renderOfficialVideoGallery(videosToEmbed, videoHeading),
          ]
        : []),
      renderSectionHeading('今から楽しむ3つのポイント', '当サイト独自の視聴・原作チェックガイド', 'sec-points'),
      `<div style="margin:10px 0 18px 0;padding:15px 18px;background:#fff1f2;border:1px solid #fecdd3;border-left:5px solid #f43f5e;border-radius:10px;font-size:13.5px;line-height:1.85;color:#1e293b;">
        <ol style="margin:0;padding-left:20px;">
          <li><strong>まずは映像でテンポ・作画を確認：</strong>上の公式動画（または放送枠）でキャラクターの掛け合いと空気感をチェックするのがおすすめです。</li>
          <li><strong>放送・配信タイミングで追従：</strong>${escapeHtml(picked.broadcastInfo)}${picked.episodeCountHint >= 2 ? `（直近で計${picked.episodeCountHint}話分の放送・配信枠あり）` : ''}。見逃さないようスケジュールを控えておくと安心です。</li>
          <li><strong>原作コミック・Blu-rayでさらに深掘り：</strong>気になったら映像では描かれない細かな描写や特典付きの限定版を下の商品ギャラリーから比較してみてください。</li>
        </ol>
      </div>`,
      ...(picked.scheduleItems.length > 0
        ? [renderBroadcastScheduleTable(picked.scheduleItems, 4, affiliateConfig)]
        : []),
      ...animeCommerceBlock(6, `『${picked.displayTitle}』関連＆人気アニメ商品（画像付き）`, `${picked.displayTitle} 原作 コミック`),
      ...(otherWorks.length > 0
        ? [
            renderSectionHeading('あわせてチェックしたい注目アニメ3選', 'ランキングではなく作品単位でピックアップ', 'sec-more'),
            renderAnimeVisualFeatureCards(toVisualFeatureCards(otherWorks), affiliateConfig),
          ]
        : []),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig, banners.buybackGuide)]
        : []),
      ...(hasActiveVod ? [renderVodComparisonBox(affiliateConfig)] : []),
    ];
    // Swap gallery items explicitly to prioritize this work's own products first
    if (hasGoodsAffiliate && spotlightGalleryItems.length > 0) {
      const idx = sectionsHtml.findIndex((s) => s.includes('data-affiliate-gallery="yahoo-commerce"'));
      if (idx >= 0) {
        sectionsHtml[idx] = renderCommerceProductGallery(
          spotlightGalleryItems,
          `『${picked.displayTitle}』の原作コミック・Blu-ray・関連商品`,
          affiliateConfig,
          '#f43f5e',
        );
      }
    }
    sourceNotes = [
      '情報整理: しょぼいカレンダー / ニコニコ動画API v2 / 公式YouTubeチャンネルRSS（独自編集・他社ニュースサイトへの外部リンク非掲載）',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-morning-digest') {
    const featuredWorks = spotlightProfiles.slice(0, 6);
    const pvVideos = pickFallbackOfficialYoutubeVideos(bundle, 2);
    title = `【${asOfDateJst}】注目アニメ作品特集＆公式PV動画｜画像付きで1作ずつ紹介`;
    keywords = ['アニメ紹介', '注目アニメ', '公式PV', '放送予定'];
    heroTitle = '注目アニメ作品特集＆公式PV動画';
    heroSubtitle = 'ランキング形式ではなく、今チェックしたいアニメを1作品ずつビジュアル・公式動画・原作付きで紹介';
    summaryPoints = [
      `注目アニメ ${featuredWorks.length} 作品を画像・紹介文・アフィリエイトリンク付きで1作ずつ掲載`,
      `スタジオ公式YouTubeチャンネルの最新PV動画 ${pvVideos.length} 本をそのまま記事内に埋め込み`,
      '他社ニュースサイトへの外部リンクは非掲載の完全独自特集',
    ];
    tocItems = [
      { id: 'sec-features', label: '今日チェックしたい注目アニメ1作ずつ紹介' },
      ...(pvVideos.length > 0 ? [{ id: 'sec-video', label: '公式アニメPV動画（埋め込み再生）' }] : []),
      { id: 'sec-broadcast', label: '今日・明日の国内TV放送スケジュール' },
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '原作コミック・関連グッズ（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・円盤・フィギュア宅配買取（PR）' }] : []),
      ...(hasActiveVod ? [{ id: 'sec-vod', label: '見逃し視聴におすすめのVOD比較（PR）' }] : []),
    ];
    kpis = [
      { label: '作品個別紹介', value: `${featuredWorks.length}作`, accentColor: '#6366f1' },
      { label: '公式PV埋込', value: `${pvVideos.length}本`, accentColor: '#f43f5e' },
      { label: '直近放送予定', value: `${bundle.animeSources.syoboi.todayTomorrow.length}枠`, accentColor: '#0f172a' },
    ];
    sectionsHtml = [
      renderSectionHeading('今日チェックしたい注目アニメ作品特集', '1作品ずつビジュアル＆見どころで紹介（ランキングなし）', 'sec-features'),
      renderAnimeVisualFeatureCards(toVisualFeatureCards(featuredWorks), affiliateConfig),
      ...(pvVideos.length > 0
        ? [
            renderSectionHeading('公式アニメPV・最新映像ピックアップ', '公式チャンネル埋め込みプレーヤー', 'sec-video'),
            renderOfficialVideoGallery(pvVideos, '🎬 いま観たい公式アニメ最新PV'),
          ]
        : []),
      renderSectionHeading('今日・明日の国内TV放送スケジュール', '出典: しょぼいカレンダー（放送データのみ整理）', 'sec-broadcast'),
      renderBroadcastScheduleTable(bundle.animeSources.syoboi.todayTomorrow, 12, affiliateConfig),
      ...animeCommerceBlock(6),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig, banners.buybackGuide)]
        : []),
      ...(hasActiveVod
        ? [
            renderSectionHeading('見逃し視聴におすすめのVODサービス', 'PR: 動画配信サービス', 'sec-vod'),
            renderVodComparisonBox(affiliateConfig),
          ]
        : []),
    ];
    sourceNotes = [
      'データ集計元: しょぼいカレンダー / ニコニコ動画API v2 / 公式YouTubeチャンネルRSS（独自編集・他社ニュースサイトへの外部リンク非掲載）',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-composite-ranking') {
    const topName = animeRanking.entries[0]?.displayTitle ?? '集計中';
    title = `【${asOfDateJst}】独自アニメ総合ランキングTOP10｜ベイズ平均×Zスコア統合`;
    keywords = ['アニメランキング', '今期アニメ', 'Netflix', 'ニコニコ動画'];
    heroTitle = '独自アニメ総合ランキング TOP10';
    heroSubtitle = '複数一次指標（Netflix週間Top 10・ニコニコ熱量・国内RSS・任意Annict）をZスコア標準化で統合';
    summaryPoints = [
      `総合1位は「${topName}」（スコア ${animeRanking.entries[0]?.compositeScore ?? '-'}）`,
      `有効ソース: ${animeRanking.activeSources.join(' / ') || '準備中'}`,
      animeRanking.fallbackNote ?? 'Annict視聴者数を含む全ソース統合で算出済み',
    ];
    tocItems = [
      { id: 'sec-ranking', label: '独自アニメ総合ランキングTOP10' },
      { id: 'sec-netflix', label: '参考: Netflix Tudum 週間Top 10（日本）' },
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '話題作の原作コミック・グッズ（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・円盤・フィギュア宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: '総合1位', value: topName, accentColor: '#f59e0b' },
      { label: '有効データ源', value: `${animeRanking.activeSources.length}系統`, accentColor: '#6366f1' },
      { label: '対象週(Netflix)', value: bundle.animeSources.netflix.latestWeek ?? '-', accentColor: '#b91c1c' },
    ];
    sectionsHtml = [
      animeRanking.fallbackNote
        ? `<div style="margin:0 0 12px 0;padding:9px 12px;background:#fefce8;border:1px solid #fde047;border-radius:6px;font-size:12px;color:#854d0e;">${escapeHtml(animeRanking.fallbackNote)}</div>`
        : '',
      renderSectionVisualBanner(banners.animeRanking, '独自アニメランキング集計ロジック', 'ANIME DATA ANALYTICS'),
      renderSectionHeading('独自アニメ総合ランキング TOP10', 'マルチソース標準化＋小標本バイアス対策', 'sec-ranking'),
      renderAnimeRankingCards(animeRanking.entries, affiliateConfig, { imageByNormalizedTitle }),
      renderOfficialVideoGallery(pickFallbackOfficialYoutubeVideos(bundle, 1), '🎬 今チェックしたい公式アニメ最新PV'),
      renderSectionHeading('参考: Netflix Tudum 週間Top 10', '公式TSV一次データより抜粋', 'sec-netflix'),
      renderNetflixTable(bundle.animeSources.netflix.japanTop10, `日本週間Top 10（${bundle.animeSources.netflix.latestWeek ?? '最新'}）`, affiliateConfig),
      ...(hasActiveVod ? [renderVodComparisonBox(affiliateConfig)] : []),
      ...animeCommerceBlock(6, '人気アニメの原作コミック・Blu-ray・フィギュア', topName === '集計中' ? '今期アニメ 原作コミック' : `${topName} 原作`),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      '統計手法: Kitsu評価に対するベイズ平均（m=50）および各ソース指標のZスコア動的重み統合',
      'データ出典: Netflix Tudum Top 10 TSV / ニコニコ動画スナップショット検索API v2 / Kitsu / 国内RSS（Annictはトークン設定時のみ）',
      imageAttrNote,
    ];
  } else if (articleType === 'anime-vod-broadcast-guide') {
    const activeVodCount = getActiveVodAffiliateOffers(affiliateConfig).length;
    title = hasActiveVod
      ? `【${asOfDateJst}】アニメ配信＆TV放送ガイド｜今期話題作と動画配信サービス`
      : `【${asOfDateJst}】アニメTV放送＆配信ランキングガイド｜直近放送枠とNetflix注目作`;
    keywords = hasActiveVod
      ? ['アニメ配信', 'VOD比較', 'アニメ放送予定', 'Netflix']
      : ['アニメ放送予定', '今期アニメ', 'Netflix', 'アニメ話題作'];
    heroTitle = hasActiveVod
      ? 'アニメ配信・放送ガイド & VOD比較'
      : 'アニメTV放送 & Netflix配信ヒットガイド';
    heroSubtitle = hasActiveVod
      ? 'TV放送予定とNetflixヒット動向、見逃し配信に強いサービスの選び方を整理'
      : 'しょぼいカレンダーの直近TV放送予定と、Netflix Tudum 週間Top 10の話題作をまとめて確認';
    summaryPoints = [
      `直近TV放送枠 ${bundle.animeSources.syoboi.todayTomorrow.length} 件を時間順に掲載`,
      `Netflix日本Top 10 (${bundle.animeSources.netflix.latestWeek ?? '最新'}) の注目作も確認可能`,
      hasActiveVod
        ? `提携中の動画配信サービス ${activeVodCount} 件を掲載`
        : '今週のランキング・放送日時・関連原作チェックを1記事に集約',
    ];
    tocItems = [
      ...(hasActiveVod ? [{ id: 'sec-vod', label: 'おすすめアニメVOD（PR）' }] : []),
      { id: 'sec-broadcast', label: '直近の国内TV放送スケジュール' },
      { id: 'sec-netflix', label: 'Netflix週間ランキング参考' },
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '原作コミック・関連グッズ検索（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・円盤・フィギュア宅配買取（PR）' }] : []),
    ];
    kpis = [
      ...(hasActiveVod
        ? [{ label: '掲載VOD数', value: `${activeVodCount}件`, accentColor: '#4338ca' }]
        : [{ label: '独自TOP1位', value: animeRanking.entries[0]?.displayTitle ?? '集計中', accentColor: '#4338ca' }]),
      { label: '放送予定件数', value: `${bundle.animeSources.syoboi.todayTomorrow.length}枠`, accentColor: '#0f172a' },
      { label: 'Netflix日本', value: `${bundle.animeSources.netflix.japanTop10.length}件`, accentColor: '#b91c1c' },
    ];
    sectionsHtml = [
      ...(hasActiveVod
        ? [
            renderSectionHeading('おすすめアニメVOD', 'PR: 動画配信サービス', 'sec-vod'),
            renderVodComparisonBox(affiliateConfig),
          ]
        : []),
      renderSectionVisualBanner(banners.animeRanking, 'アニメ放送・配信データガイド', 'TV & STREAMING GUIDE'),
      renderSectionHeading('注目アニメ作品ビジュアルガイド', '放送中の人気作を1作ずつチェック', 'sec-vod-picks'),
      renderAnimeVisualFeatureCards(toVisualFeatureCards(spotlightProfiles.slice(0, 4)), affiliateConfig),
      renderOfficialVideoGallery(pickFallbackOfficialYoutubeVideos(bundle, 2), '🎬 公式アニメPV・予告ピックアップ'),
      renderSectionHeading('直近の国内TV放送スケジュール', '出典: しょぼいカレンダー', 'sec-broadcast'),
      renderBroadcastScheduleTable(bundle.animeSources.syoboi.todayTomorrow, 15, affiliateConfig),
      renderSectionHeading('Netflix Tudum 週間Top 10', '配信で人気持続中のタイトル', 'sec-netflix'),
      renderNetflixTable(bundle.animeSources.netflix.japanTop10, '日本 週間Top 10', affiliateConfig),
      ...animeCommerceBlock(6, '放送中＆話題アニメの原作コミック・Blu-ray', '今期アニメ 原作コミック Blu-ray'),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      '放送予定出典: しょぼいカレンダー (cal.syoboi.jp)',
      '配信ランキング出典: Netflix Tudum Top 10 公式TSV',
      imageAttrNote,
    ];
  } else if (articleType === 'upcoming-anime-watchlist') {
    const highlights =
      bundle.animeSources.syoboi.highlights7Days.length > 0
        ? bundle.animeSources.syoboi.highlights7Days
        : bundle.animeSources.syoboi.todayTomorrow;
    title = `【${asOfDateJst}】新番組・最終回＆次期アニメ注目ウォッチまとめ`;
    keywords = ['新作アニメ', 'アニメ最終回', '次期アニメ', '番組表'];
    heroTitle = '新番組・最終回 & 次期アニメ注目リスト';
    heroSubtitle = '今後7日間の特別枠チェックと、新作発表・アニメ化ニュースをまとめて確認';
    summaryPoints = [
      `放送スケジュール注目枠 ${highlights.length} 件を整理`,
      `新作・映画・アニメ化ニュース ${bundle.feeds.animeItems.length} 件から主要トピックを抽出`,
      '録画・見逃し視聴の準備に役立つチェックリスト付き',
    ];
    tocItems = [
      { id: 'sec-schedule', label: '今後チェックしたいTV放送枠' },
      { id: 'sec-news', label: '新作・アニメ化・続編ニュース' },
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '原作・関連チェック（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・円盤宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: '注目放送枠', value: `${highlights.length}件`, accentColor: '#6366f1' },
      { label: '新作関連RSS', value: `${bundle.feeds.animeItems.length}件`, accentColor: '#0f172a' },
      { label: 'Kitsu海外注目', value: `${bundle.animeSources.kitsu.trending.length}作`, accentColor: '#059669' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.animeRanking, '新番組・次期アニメ注目ウォッチ', 'UPCOMING ANIME RADAR'),
      renderSectionHeading('今後チェックしたいTV放送枠', '新番組・最終回・注目エピソード（しょぼいカレンダー）', 'sec-schedule'),
      renderBroadcastScheduleTable(highlights, 15, affiliateConfig),
      renderSectionHeading('注目アニメ作品ピックアップ', '当サイト独自編集・関連商品チェック付き', 'sec-news'),
      renderAnimeSpotlightCards(highlights, affiliateConfig, 8),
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
    title = `【${asOfDateJst}】ニコニコ熱量×Netflix週間Top 10で読むアニメ最新トレンド`;
    keywords = ['ニコニコ動画', 'Netflix', 'アニメトレンド', 'コメント率'];
    heroTitle = 'ニコニコ熱量 × Netflix 配信ヒット分析';
    heroSubtitle = 'コアアニメ層のコメント盛り上がり度と、世界・日本で観られている週間Top 10を比較';
    summaryPoints = [
      `ニコニコ動画（アニメ・直近30日）再生上位 ${bundle.animeSources.niconico.byViews.length} 件を集計`,
      `Netflix 日本週間Top 10 / 世界非英語Top 10（${bundle.animeSources.netflix.latestWeek ?? '最新'}）を並列掲載`,
      'コメント率が高い＝実況・考察熱が高い作品の発見に有効',
    ];
    tocItems = [
      { id: 'sec-nico', label: 'ニコニコ動画 アニメ熱量ランキング' },
      { id: 'sec-netflix-jp', label: 'Netflix 日本 週間Top 10' },
      { id: 'sec-netflix-gl', label: 'Netflix 世界（非英語）Top 10' },
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '話題作の原作・関連グッズ（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・円盤・フィギュア宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: 'ニコニコ再生TOP', value: bundle.animeSources.niconico.byViews[0] ? `${bundle.animeSources.niconico.byViews[0].viewCounter.toLocaleString('ja-JP')}` : '-', subtext: '直近30日投稿', accentColor: '#0f172a' },
      { label: 'Netflix日本', value: `${bundle.animeSources.netflix.japanTop10.length}件`, accentColor: '#b91c1c' },
      { label: 'Netflix世界', value: `${bundle.animeSources.netflix.globalNonEnglishTop10.length}件`, accentColor: '#6366f1' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.animeRanking, 'ニコニコ熱量×Netflix分析', 'ANIME TREND ANALYSIS'),
      renderOfficialVideoGallery(
        [
          ...bundle.animeSources.niconico.byViews
            .filter((v) => /^so\d+$/.test(v.contentId))
            .slice(0, 2)
            .map((v) => ({ platform: 'niconico' as const, id: v.contentId, title: v.title })),
          ...pickFallbackOfficialYoutubeVideos(bundle, 1),
        ],
        '🎬 ニコニコ公式配信＆YouTube公式PVピックアップ',
      ),
      renderSectionHeading('ニコニコ動画 アニメ熱量ランキング', 'コメント数・コメント率に注目（API v2公式）', 'sec-nico'),
      renderNiconicoTable(bundle.animeSources.niconico.byComments, 'コメント数上位（直近30日）', affiliateConfig),
      renderNiconicoTable(bundle.animeSources.niconico.byViews, '再生数上位（直近30日）', affiliateConfig),
      renderSectionHeading('Netflix 週間Top 10（日本・世界）', '公式Tudum TSV一次データ', 'sec-netflix-jp'),
      renderNetflixTable(bundle.animeSources.netflix.japanTop10, '日本 週間Top 10', affiliateConfig),
      `<div id="sec-netflix-gl"></div>`,
      renderNetflixTable(bundle.animeSources.netflix.globalNonEnglishTop10, '世界（非英語）Top 10', affiliateConfig),
      ...(hasActiveVod ? [renderVodComparisonBox(affiliateConfig)] : []),
      ...animeCommerceBlock(6, 'トレンド上位アニメの原作コミック・Blu-ray・グッズ'),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('anime', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      '出典: ニコニコ動画スナップショット検索API v2 / Netflix Tudum Top 10 公式TSV',
      imageAttrNote,
    ];
  } else if (articleType === 'game-streamer-popular') {
    includesYoutubeStandalone = gameDiscovery.youtubeStandaloneHighlights.length > 0;
    const topGame = gameDiscovery.popularGames[0]?.title ?? '集計中';
    title = `【${asOfDateJst}】ゲーム配信で今人気のタイトルTOP10｜案件ノイズ除去×Steam実同接比較`;
    keywords = ['人気ゲーム', 'ゲーム配信', 'Steam同接', 'Twitch', 'YouTube'];
    heroTitle = '配信者話題発｜いま人気のゲーム TOP10';
    heroSubtitle = '配信チャンネル数・中央値で大手1人案件のスパイクを抑え、Steam実プレイ数と照合';
    summaryPoints = [
      `トップ注目は「${topGame}」（${gameDiscovery.popularGames[0]?.playVsWatchLabel ?? '話題上昇中'}）`,
      `Steam実測データ ${bundle.steam.appDetails.length} 作・週間TOP ${bundle.steam.mostPlayed.length} 作を連携`,
      'YouTube国内注目配信はAPI規約準拠で合算せず独立枠に表示',
    ];
    tocItems = [
      { id: 'sec-popular', label: '人気ゲームランキング（「見る専 vs 実プレイ」）' },
      { id: 'sec-twitch', label: 'Twitch 匿名ゲーム集計＆人気クリップ' },
      { id: 'sec-yt', label: 'YouTube 国内注目配信（独立表示枠）' },
      ...(hasGearAffiliate ? [{ id: 'sec-gear', label: '快適プレイ向け周辺機器＆ソフト（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: 'ゲームソフト・本体宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: '注目1位', value: topGame, accentColor: '#0284c7' },
      { label: 'Twitch連携', value: gameDiscovery.twitchActive ? '稼働中' : '未設定', accentColor: '#6d28d9' },
      { label: 'YouTube独立枠', value: `${gameDiscovery.youtubeStandaloneHighlights.length}本`, accentColor: '#dc2626' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.gameRadar, '配信人気×Steam実同接レーダー', 'STREAMER × STEAM RADAR'),
      renderSectionHeading('人気ゲームランキング（「見る専 vs 実プレイ」）', 'Steam公式画像・実同接・週間順位・メディア言及を掛け合わせ', 'sec-popular'),
      renderSteamDiscoveryCards(gameDiscovery.popularGames, affiliateConfig),
      renderSectionHeading('Twitch 匿名ゲーム集計', '個別配信者の生データは24時間超保持せずゲーム単位で匿名集計', 'sec-twitch'),
      renderTwitchGameTable(bundle.gameStreamers.twitch.topGames, bundle.gameStreamers.twitch.clips),
      `<div id="sec-yt"></div>`,
      renderYoutubeStandaloneSection(gameDiscovery.youtubeStandaloneHighlights),
      ...gameCommerceBlock(6),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('game', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      'ゲームデータ出典: Steam Web API (GetMostPlayedGames / GetNumberOfCurrentPlayers) / 4Gamer・GAME Watch・インサイド・電ファミ・AUTOMATON RSS',
      'Twitchデータ: 任意連携（TWITCH_CLIENT_ID/SECRET設定時に匿名集計）',
      imageAttrNote,
    ];
  } else if (articleType === 'game-hidden-gems-and-sales') {
    const gemCount = gameDiscovery.hiddenGemsAndInteresting.filter((g) => g.isHiddenGem).length;
    title = `【${asOfDateJst}】隠れた良ゲー＆配信話題のSteamセール特集｜好評率データ発掘`;
    keywords = ['隠れた良ゲー', 'Steamセール', 'インディーゲーム', '好評率'];
    heroTitle = '面白いゲーム発掘｜隠れた良ゲー & Steamセール';
    heroSubtitle = 'Steamレビュー時系列データ（appreviewhistogram）の好評率と配信継続性からハズレなしの1本を厳選';
    summaryPoints = [
      `レビュー500件以下×好評率85%以上の『隠れた良ゲー』候補 ${gemCount} 作を抽出`,
      `現在割引中のSteamセール注目作 ${gameDiscovery.saleHighlights.length} 本を価格表付きで掲載`,
      '1/100円単位のSteam公式API価格を日本円へ正確換算して表示',
    ];
    tocItems = [
      { id: 'sec-gems', label: '面白いゲーム・隠れた良ゲー発掘リスト' },
      { id: 'sec-sales', label: 'Steam日本ストア セールお買い得一覧' },
      ...(hasGearAffiliate ? [{ id: 'sec-gear', label: 'コントローラー・SSDなど快適環境（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: 'ゲームソフト・本体宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: '良ゲー候補', value: `${gameDiscovery.hiddenGemsAndInteresting.length}作`, accentColor: '#10b981' },
      { label: 'セール注目', value: `${gameDiscovery.saleHighlights.length}本`, accentColor: '#b91c1c' },
      { label: '最大割引', value: gameDiscovery.saleHighlights[0] ? `-${gameDiscovery.saleHighlights[0].discountPercent}%` : '-', accentColor: '#0f172a' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.gameRadar, '隠れた良ゲー＆セール発掘', 'HIDDEN GEMS & STEAM SALES'),
      renderSectionHeading('面白いゲーム・隠れた良ゲー発掘リスト', 'Steam公式画像 & appreviewhistogram の累計好評率・直近評価', 'sec-gems'),
      renderSteamDiscoveryCards(gameDiscovery.hiddenGemsAndInteresting, affiliateConfig),
      renderSectionHeading('Steam日本ストア セールお買い得一覧', '割引率降順・日本円換算価格（API実測・画像付き）', 'sec-sales'),
      renderSteamSaleTable(gameDiscovery.saleHighlights, affiliateConfig),
      ...gameCommerceBlock(6, 'セールと一緒に揃えたいコントローラー・SSD・ヘッドセット'),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('game', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      '出典: Steam公式Storefront API (featuredcategories / appdetails) および appreviewhistogram JSON',
      imageAttrNote,
    ];
  } else if (articleType === 'game-want-to-play-radar') {
    accentHex = '#0d9488';
    title = `【${asOfDateJst}】やってみたい新作ゲーム・無料体験版レーダー｜初報＆Steam注目作`;
    keywords = ['新作ゲーム', '無料体験版', 'Steam新作', '期待作'];
    heroTitle = 'やってみたいゲームレーダー｜新作 & 体験版';
    heroSubtitle = '配信者や国内ゲームメディアが注目し始めた新作・近日登場・体験版タイトルを先行キャッチ';
    summaryPoints = [
      `注目新作・体験版ピックアップ ${gameDiscovery.wantToPlayGames.length} タイトルを整理`,
      `国内主要ゲームメディア6系統から最新ニュース ${bundle.feeds.gameItems.length} 件を収集`,
      'Switch / PS5 / Steam 横断で次に遊ぶ候補を発見可能',
    ];
    tocItems = [
      { id: 'sec-want', label: 'やってみたい新作・無料体験版注目作' },
      { id: 'sec-news', label: '国内ゲームメディア最新初報' },
      ...(hasGearAffiliate ? [{ id: 'sec-gear', label: '新作向けSSD・周辺機器＆ソフト（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: 'ゲームソフト・本体宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: '注目新作', value: `${gameDiscovery.wantToPlayGames.length}作`, accentColor: '#0d9488' },
      { label: '新着リリース', value: `${bundle.steam.newReleases.length}本`, accentColor: '#0284c7' },
      { label: 'ゲームRSS', value: `${bundle.feeds.gameItems.length}件`, accentColor: '#0f172a' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.gameRadar, '新作・無料体験版レーダー', 'NEW RELEASES & DEMOS'),
      renderSectionHeading('やってみたい新作・無料体験版注目作', '体験版有無・近日登場・メディア言及数から算出', 'sec-want'),
      renderSteamDiscoveryCards(gameDiscovery.wantToPlayGames, affiliateConfig),
      renderSectionHeading('国内ゲームメディア最新初報', '4Gamer / GAME Watch / インサイド / 電ファミ / AUTOMATON', 'sec-news'),
      renderNewsLinkList(bundle.feeds.gameItems, 12),
      ...gameCommerceBlock(6, '大型新作を快適に遊ぶ準備グッズ＆注目パッケージソフト'),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('game', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      '出典: Steam公式Storefront API / 4Gamer.net / GAME Watch / インサイド / 電ファミニコゲーマー / AUTOMATON / Googleニュース',
      imageAttrNote,
    ];
  } else if (articleType === 'game-streamer-buzz-digest') {
    includesYoutubeStandalone = gameDiscovery.youtubeStandaloneHighlights.length > 0;
    title = `【${asOfDateJst}】週末に遊ぶ！ゲーム配信・実況トレンド＆セール総まとめ`;
    keywords = ['ゲーム実況', 'ニコニコ実況', 'YouTube配信', '週末ゲーム'];
    heroTitle = '週末向け｜配信者クリップ & 実況トレンドまとめ';
    heroSubtitle = 'Twitchクリップ・YouTube国内注目配信（独立枠）・ニコニコ実況動画・週末セールを一挙チェック';
    summaryPoints = [
      `YouTube国内注目配信 ${gameDiscovery.youtubeStandaloneHighlights.length} 本を独立枠で紹介`,
      `ニコニコ「実況プレイ動画」直近30日ランキング ${bundle.gameStreamers.niconicoGameVideos.byViews.length} 件を集計`,
      `週末の買い足し候補 Steamセール ${gameDiscovery.saleHighlights.length} 本を同時掲載`,
    ];
    tocItems = [
      { id: 'sec-yt', label: 'YouTube 国内注目配信（独立表示枠）' },
      { id: 'sec-nico-game', label: 'ニコニコ動画 実況プレイ動画トレンド' },
      { id: 'sec-sales', label: '週末お買い得 Steamセール' },
      { id: 'sec-news', label: '最新ゲームニュースピックアップ' },
      ...(hasGearAffiliate ? [{ id: 'sec-gear', label: 'おすすめ周辺機器・ソフト（PR）' }] : []),
    ];
    kpis = [
      { label: 'YT独立ピックアップ', value: `${gameDiscovery.youtubeStandaloneHighlights.length}本`, accentColor: '#dc2626' },
      { label: 'ニコニコ実況', value: `${bundle.gameStreamers.niconicoGameVideos.byViews.length}件`, accentColor: '#0f172a' },
      { label: 'Steamセール', value: `${gameDiscovery.saleHighlights.length}本`, accentColor: '#16a34a' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.gameRadar, '週末配信トレンド＆セール', 'STREAMER BUZZ DIGEST'),
      `<div id="sec-yt"></div>`,
      renderYoutubeStandaloneSection(gameDiscovery.youtubeStandaloneHighlights),
      renderSectionHeading('ニコニコ動画 実況プレイ動画トレンド', '直近30日投稿・再生数＆コメント数上位', 'sec-nico-game'),
      renderNiconicoTable(bundle.gameStreamers.niconicoGameVideos.byComments, '実況動画 コメント数上位', affiliateConfig),
      renderSectionHeading('週末お買い得 Steamセール', '日本ストアAPI実測・割引率順（画像付き）', 'sec-sales'),
      renderSteamSaleTable(gameDiscovery.saleHighlights, affiliateConfig),
      renderSectionHeading('最新ゲームニュースピックアップ', '主要メディア見出し・リンクまとめ', 'sec-news'),
      renderNewsLinkList(bundle.feeds.gameItems, 8),
      ...gameCommerceBlock(6, '週末の配信視聴・ゲームプレイにおすすめの周辺機器＆ソフト'),
      ...(hasActiveBuyback
        ? [renderMediaBuybackAffiliateBox('game', affiliateConfig, banners.buybackGuide)]
        : []),
    ];
    sourceNotes = [
      '出典: YouTube無料RSS (0ユニット・独立表示) / ニコニコ動画スナップショットAPI v2 / Steam公式API / ゲームRSS',
      imageAttrNote,
    ];
  } else {
    // weekly-anime-game-wrapup
    includesYoutubeStandalone = gameDiscovery.youtubeStandaloneHighlights.length > 0;
    accentHex = '#f59e0b';
    title = `【${asOfDateJst}】週次アニメ×ゲーム×ポケカ横断トレンド総まとめ`;
    keywords = ['週次まとめ', 'アニメランキング', '人気ゲーム', 'ポケカ'];
    heroTitle = '週次トレンド総まとめ｜アニメ × ゲーム × ポケカ';
    heroSubtitle = '今週の独自アニメTOP5・配信者起点ゲーム注目作・YouTube独立枠・ポケカ統合コーナーを一気に振り返り';
    summaryPoints = [
      `アニメ総合1位: 「${animeRanking.entries[0]?.displayTitle ?? '集計中'}」`,
      `ゲーム注目1位: 「${gameDiscovery.popularGames[0]?.title ?? '集計中'}」`,
      params.pokecaHighlightSummary ?? 'ポケカ（ゲーム統合枠）も毎週水・日にカテゴリ「ポケモン」で更新中',
    ];
    tocItems = [
      { id: 'sec-anime-top', label: '今週のアニメ独自TOP5' },
      { id: 'sec-game-top', label: '今週の配信人気ゲームTOP5' },
      { id: 'sec-yt', label: 'YouTube 国内注目配信（独立枠）' },
      { id: 'sec-pokeca', label: 'ポケモンカード注目相場＆カード写真' },
      ...(hasGoodsAffiliate ? [{ id: 'sec-anime-goods', label: '今週のおすすめアニメ・ゲーム商品（PR）' }] : []),
      ...(hasActiveBuyback ? [{ id: 'sec-buyback', label: '漫画・ゲーム・ポケカ宅配買取（PR）' }] : []),
    ];
    kpis = [
      { label: 'アニメTOP1', value: animeRanking.entries[0]?.displayTitle ?? '-', accentColor: '#6366f1' },
      { label: 'ゲームTOP1', value: gameDiscovery.popularGames[0]?.title ?? '-', accentColor: '#0284c7' },
      { label: 'セール注目', value: `${gameDiscovery.saleHighlights.length}本`, accentColor: '#f59e0b' },
    ];
    sectionsHtml = [
      renderSectionVisualBanner(banners.animeRanking, '週次アニメ独自ランキングTOP5', 'WEEKLY ANIME TOP 5'),
      renderSectionHeading('今週のアニメ独自TOP5', 'マルチソースZスコア統合', 'sec-anime-top'),
      renderAnimeRankingCards(animeRanking.entries.slice(0, 5), affiliateConfig),
      renderSectionVisualBanner(banners.gameRadar, '週次配信人気ゲームTOP5', 'WEEKLY GAME TOP 5'),
      renderSectionHeading('今週の配信人気ゲームTOP5', 'Steam公式画像 × 配信注目度', 'sec-game-top'),
      renderSteamDiscoveryCards(gameDiscovery.popularGames.slice(0, 5), affiliateConfig),
      `<div id="sec-yt"></div>`,
      renderYoutubeStandaloneSection(gameDiscovery.youtubeStandaloneHighlights.slice(0, 6)),
      renderSectionHeading('ポケモンカード（ゲーム統合コーナー）', '毎週 水・日の夜便で相場・デッキ構築・注目カードを自動公開', 'sec-pokeca'),
      `<div style="padding:14px 16px;background:#fffbeb;border:1px solid #fcd34d;border-left:4px solid #f59e0b;border-radius:8px;font-size:13px;line-height:1.7;color:#78350f;">${escapeHtml(params.pokecaHighlightSummary ?? 'ポケモンカード記事はカテゴリ「ポケモン」に統合し、週2回（水・日）で厳選更新しています。')}</div>`,
      renderPokecaPhotoGallery(pokecaCards, affiliateConfig),
      ...(hasGoodsAffiliate && (animeCommerce.length > 0 || gameCommerce.length > 0)
        ? [
            renderSectionHeading('今週の注目アニメ関連＆ゲーミング商品', 'PR: Yahoo!ショッピング実測＆Amazon', 'sec-anime-goods'),
            renderCommerceProductGallery(
              [...animeCommerce.slice(0, 3), ...gameCommerce.slice(0, 3)],
              'アニメ×ゲーム今週のおすすめピックアップ',
              affiliateConfig,
              '#f59e0b',
            ),
          ]
        : hasGoodsAffiliate
          ? [renderAnimeGoodsAffiliateBox('今期アニメ 原作コミック', affiliateConfig)]
          : []),
      ...(hasActiveBuyback
        ? [`<div id="sec-buyback"></div>`, renderMediaBuybackAffiliateBox('cross', affiliateConfig, banners.buybackGuide)]
        : []),
      ...(hasActiveVod ? [renderVodComparisonBox(affiliateConfig)] : []),
    ];
    sourceNotes = [
      '出典: Netflix Tudum TSV / しょぼいカレンダー / ニコニコ動画API v2 / Steam公式API / 国内外RSS / ポケカ統合データベース',
      imageAttrNote,
    ];
  }

  const context: EditorialContext = {
    articleType,
    asOfDateJst,
    headline: title,
    domain,
    metricsSummary: {
      animeCount: animeRanking.entries.length,
      gamePopularCount: gameDiscovery.popularGames.length,
      steamSalesCount: gameDiscovery.saleHighlights.length,
      youtubeStandaloneCount: gameDiscovery.youtubeStandaloneHighlights.length,
    },
    highlights: summaryPoints,
    riskFactors: ['各サービスの配信予定・価格・セール終了日時は変動する場合があります。最新情報は公式リンク先でご確認ください。'],
  };
  const commentary = await generateEditorialCommentary(context, geminiOptions);

  const eyecatchHtml =
    typeof params.eyecatchUrl === 'string' && params.eyecatchUrl.trim()
      ? renderMediaEyecatchBanner(
          params.eyecatchUrl.trim(),
          title,
          `${domain.toUpperCase()} // ${categoryName}`,
          accentHex,
        )
      : '';

  const htmlBody = [
    buildPrDisclosureHtml(),
    eyecatchHtml,
    renderMediaHeroBanner(
      `${domain.toUpperCase()} // ${categoryName}`,
      heroTitle,
      heroSubtitle,
      accentHex,
    ),
    renderQuickSummaryBox(summaryPoints),
    renderTableOfContents(tocItems),
    `<p style="font-size:15px;line-height:1.8;color:#1e293b;margin:0 0 14px 0;">${escapeHtml(commentary.leadParagraph)}</p>`,
    renderKpiGrid(kpis),
    ...sectionsHtml,
    `<div style="margin:18px 0;padding:12px 14px;background:#f8fafc;border-left:4px solid ${escapeHtml(accentHex)};border-radius:6px;font-size:13px;line-height:1.7;color:#334155;"><strong>編集メモ:</strong> ${escapeHtml(commentary.analystInsight)}<br/><span style="font-size:12px;color:#64748b;">※${escapeHtml(commentary.riskNote)}</span></div>`,
    buildMediaDisclaimerHtml({
      asOfDateJst,
      domain: domain === 'pokeca' ? 'cross' : domain,
      sourceNotes,
      generatedBy: commentary.generatedBy,
      includesYoutubeStandalone,
    }),
  ].join('');

  return {
    articleType,
    asOfDateJst,
    dedupeKey: buildSlotDedupeKey(asOfDateJst, slot, articleType, targetAnimeKey),
    title,
    categoryName,
    keywords,
    htmlBody,
    generatedBy: commentary.generatedBy,
    model: commentary.model,
    slot,
    domain,
    ...(targetAnimeKey ? { targetAnimeKey } : {}),
  };
}
