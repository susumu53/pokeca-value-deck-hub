import { describe, expect, it } from 'vitest';
import {
  buildGameDiscoveryReport,
  filterCleanGameNewsItems,
  filterCleanNiconicoGameVideos,
} from '@/lib/gameDiscovery';
import { isNonGameYoutubeEntry } from '@/lib/gameStreamerSync';
import { matchGameTitleFromText } from '@/lib/gameTitleMatcher';
import {
  AnimeGameFeedsSnapshot,
  GameStreamersSnapshot,
  SteamStoreSnapshot,
} from '@/types/animeGame';

describe('gameDiscovery 3-axis engine', () => {
  it('penalizes 1-channel sponsored spikes, identifies hidden gems, and isolates YouTube standalone items', () => {
    const streamers: GameStreamersSnapshot = {
      fetchedAt: '2026-12-24T00:00:00Z',
      twitch: {
        status: 'ok',
        language: 'ja',
        topGames: [
          {
            gameId: '1',
            gameName: 'Multi Stream Hit',
            channelCount: 25,
            totalViewers: 30000,
            medianViewers: 1200,
            maxSingleChannelShare: 0.15,
            continuityDays7d: 6,
          },
          {
            gameId: '2',
            gameName: 'Single Sponsor Spike',
            channelCount: 1,
            totalViewers: 50000,
            medianViewers: 50000,
            maxSingleChannelShare: 1.0,
            continuityDays7d: 1,
          },
        ],
        clips: [
          {
            clipId: 'c1',
            gameId: '1',
            gameName: 'Multi Stream Hit',
            title: '神プレイ',
            viewCount: 80000,
            url: 'https://clips.twitch.tv/c1',
            embedUrl: 'https://clips.twitch.tv/embed?clip=c1',
            createdAt: '2026-12-23T00:00:00Z',
          },
        ],
        gameContinuityHistory: {},
      },
      youtubeStandalone: {
        status: 'ok',
        enrichedWithApi: false,
        items: [
          {
            videoId: 'ytOnly12345',
            channelId: 'UCtest',
            channelName: 'テスト配信者',
            title: 'YouTubeOnlyGame を遊んでみた',
            publishedAt: '2026-12-24T00:00:00Z',
            fetchedAt: '2026-12-24T00:00:00Z',
            url: 'https://www.youtube.com/watch?v=ytOnly12345',
            matchedGame: {
              canonicalTitle: 'YouTubeOnlyGame',
              matchedKeyword: 'YouTubeOnlyGame',
              confidence: 'high',
            },
          },
        ],
      },
      niconicoGameVideos: { status: 'ok', byViews: [], byComments: [] },
    };

    const steam: SteamStoreSnapshot = {
      fetchedAt: '2026-12-24T00:00:00Z',
      status: 'ok',
      specials: [
        {
          appId: 500,
          name: 'Hidden Gem Quest',
          originalPriceYen: 2000,
          finalPriceYen: 1000,
          discountPercent: 50,
          isFree: false,
          storeUrl: 'https://store.steampowered.com/app/500/?l=japanese',
          category: 'specials',
        },
      ],
      topSellers: [],
      newReleases: [
        {
          appId: 600,
          name: 'Exciting Demo RPG',
          originalPriceYen: 3000,
          finalPriceYen: 3000,
          discountPercent: 0,
          isFree: false,
          storeUrl: 'https://store.steampowered.com/app/600/?l=japanese',
          category: 'new_releases',
        },
      ],
      comingSoon: [],
      mostPlayed: [{ rank: 5, appId: 700, lastWeekRank: 7, peakInGame: 180000 }],
      appDetails: [
        {
          appId: 500,
          name: 'Hidden Gem Quest',
          releaseDate: '2026年10月1日',
          comingSoon: false,
          isFree: false,
          priceYen: 1000,
          discountPercent: 50,
          hasDemo: false,
          genres: ['インディー'],
          metacriticScore: 86,
          shortDescription: '静かな名作。',
          currentPlayers: 900,
          reviews: {
            totalUp: 240,
            totalDown: 20,
            totalReviews: 260,
            positiveRatioPct: 92.3,
            recentUp: 80,
            recentDown: 5,
            recentPositiveRatioPct: 94.1,
          },
          storeUrl: 'https://store.steampowered.com/app/500/?l=japanese',
        },
        {
          appId: 600,
          name: 'Exciting Demo RPG',
          releaseDate: '2027年1月予定',
          comingSoon: true,
          isFree: false,
          priceYen: 3000,
          discountPercent: 0,
          hasDemo: true,
          genres: ['RPG'],
          metacriticScore: null,
          shortDescription: '体験版公開中。',
          currentPlayers: 400,
          reviews: null,
          storeUrl: 'https://store.steampowered.com/app/600/?l=japanese',
        },
      ],
    };

    const feeds: AnimeGameFeedsSnapshot = {
      fetchedAt: '2026-12-24T00:00:00Z',
      sourceCount: 1,
      statuses: [],
      animeItems: [],
      gameItems: [
        {
          sourceId: '4gamer-all',
          sourceName: '4Gamer.net',
          sourceCategory: 'game',
          title: 'Exciting Demo RPG の無料体験版が話題に',
          link: 'https://example.com/news/1',
          publishedAt: '2026-12-24T00:00:00Z',
        },
      ],
    };

    const report = buildGameDiscoveryReport(streamers, steam, feeds, '2026-12-24');

    const popularNames = report.popularGames.map((g) => g.title);
    expect(popularNames.indexOf('Multi Stream Hit')).toBeLessThan(
      popularNames.indexOf('Single Sponsor Spike'),
    );
    expect(popularNames).not.toContain('YouTubeOnlyGame');

    const gem = report.hiddenGemsAndInteresting.find((g) => g.title === 'Hidden Gem Quest');
    expect(gem?.isHiddenGem).toBe(true);
    expect(gem?.shortDescription).toBe('静かな名作。');

    expect(report.wantToPlayGames[0].title).toBe('Exciting Demo RPG');
    expect(report.wantToPlayGames[0].steamHasDemo).toBe(true);
    expect(report.wantToPlayGames[0].shortDescription).toBe('体験版公開中。');

    expect(report.youtubeStandaloneHighlights).toHaveLength(1);
    expect(report.youtubeStandaloneHighlights[0].videoId).toBe('ytOnly12345');
  });

  it('prioritizes Steam Japan topSellers, excludes low-rated (<65%) games, and filters DLC packs', () => {
    const emptyStreamers: GameStreamersSnapshot = {
      fetchedAt: '2026-12-26T00:00:00Z',
      twitch: {
        status: 'skipped-no-credentials',
        language: 'ja',
        topGames: [],
        clips: [],
        gameContinuityHistory: {},
      },
      youtubeStandalone: { status: 'ok', enrichedWithApi: false, items: [] },
      niconicoGameVideos: { status: 'ok', byViews: [], byComments: [] },
    };
    const steam: SteamStoreSnapshot = {
      fetchedAt: '2026-12-26T00:00:00Z',
      status: 'ok',
      specials: [],
      topSellers: [
        {
          appId: 1001,
          name: 'Monster Hunt Hit',
          originalPriceYen: 5000,
          finalPriceYen: 3750,
          discountPercent: 25,
          isFree: false,
          storeUrl: 'https://store.steampowered.com/app/1001/?l=japanese',
          category: 'top_sellers',
        },
        {
          appId: 1002,
          name: 'Game スピードアップセット',
          originalPriceYen: 2500,
          finalPriceYen: 2500,
          discountPercent: 0,
          isFree: false,
          storeUrl: 'https://store.steampowered.com/app/1002/?l=japanese',
          category: 'top_sellers',
        },
      ],
      newReleases: [],
      comingSoon: [],
      mostPlayed: [{ rank: 1, appId: 2001, lastWeekRank: 1, peakInGame: 900000 }],
      appDetails: [
        {
          appId: 1001,
          name: 'Monster Hunt Hit',
          releaseDate: '2026年',
          comingSoon: false,
          isFree: false,
          priceYen: 3750,
          discountPercent: 25,
          hasDemo: false,
          genres: ['アクション'],
          metacriticScore: 88,
          shortDescription: '大迫力の狩猟アクション。',
          currentPlayers: 45000,
          reviews: {
            totalUp: 9000,
            totalDown: 1000,
            totalReviews: 10000,
            positiveRatioPct: 90,
            recentUp: 500,
            recentDown: 50,
            recentPositiveRatioPct: 90.9,
          },
          storeUrl: 'https://store.steampowered.com/app/1001/?l=japanese',
        },
        {
          appId: 2001,
          name: 'Low Rated Free Game',
          releaseDate: '2026年',
          comingSoon: false,
          isFree: true,
          priceYen: 0,
          discountPercent: 0,
          hasDemo: false,
          genres: ['アクション'],
          metacriticScore: null,
          shortDescription: 'Free FPS',
          currentPlayers: 300000,
          reviews: {
            totalUp: 500,
            totalDown: 500,
            totalReviews: 1000,
            positiveRatioPct: 50,
            recentUp: 50,
            recentDown: 50,
            recentPositiveRatioPct: 50,
          },
          storeUrl: 'https://store.steampowered.com/app/2001/?l=japanese',
        },
      ],
    };
    const emptyFeeds: AnimeGameFeedsSnapshot = {
      fetchedAt: '2026-12-26T00:00:00Z',
      sourceCount: 0,
      statuses: [],
      animeItems: [],
      gameItems: [],
    };
    const report = buildGameDiscoveryReport(emptyStreamers, steam, emptyFeeds, '2026-12-26');
    const names = report.popularGames.map((g) => g.title);
    expect(names[0]).toBe('Monster Hunt Hit');
    expect(report.popularGames[0].playVsWatchLabel).toBe('国内売上上位');
    expect(names).not.toContain('Low Rated Free Game');
    expect(names).not.toContain('Game スピードアップセット');
  });

  it('excludes non-game utilities, normalizes scores <= 100, filters Shorts/chat YouTube entries, and matches VCR GTA titles', () => {
    expect(matchGameTitleFromText('【VCR STORY】ドゥワ貨物列車【GTA】#8')?.canonicalTitle).toBe(
      'Grand Theft Auto V',
    );

    const streamers: GameStreamersSnapshot = {
      fetchedAt: '2026-12-24T00:00:00Z',
      twitch: {
        status: 'skipped-no-credentials',
        language: 'ja',
        topGames: [],
        clips: [],
        gameContinuityHistory: {},
      },
      youtubeStandalone: {
        status: 'ok',
        enrichedWithApi: false,
        items: [
          {
            videoId: 'shortVid001',
            channelId: 'UC1',
            channelName: 'テスト',
            title: '神プレイ #shorts',
            publishedAt: '2026-12-24T00:00:00Z',
            fetchedAt: '2026-12-24T00:00:00Z',
            url: 'https://www.youtube.com/shorts/shortVid001',
            matchedGame: null,
          },
          {
            videoId: 'chatVid0001',
            channelId: 'UC1',
            channelName: 'テスト',
            title: 'クリスマス雑談配信！',
            publishedAt: '2026-12-24T00:00:00Z',
            fetchedAt: '2026-12-24T00:00:00Z',
            url: 'https://www.youtube.com/watch?v=chatVid0001',
            matchedGame: null,
          },
          {
            videoId: 'gtaVid00001',
            channelId: 'UC1',
            channelName: '葛葉',
            title: '【VCR STORY】ドゥワ貨物列車【GTA】#8',
            publishedAt: '2026-12-24T00:00:00Z',
            fetchedAt: '2026-12-24T00:00:00Z',
            url: 'https://www.youtube.com/watch?v=gtaVid00001',
            matchedGame: null,
          },
        ],
      },
      niconicoGameVideos: { status: 'ok', byViews: [], byComments: [] },
    };

    const steam: SteamStoreSnapshot = {
      fetchedAt: '2026-12-24T00:00:00Z',
      status: 'ok',
      specials: [
        {
          appId: 431960,
          name: 'Wallpaper Engine',
          originalPriceYen: 650,
          finalPriceYen: 520,
          discountPercent: 20,
          isFree: false,
          storeUrl: 'https://store.steampowered.com/app/431960/?l=japanese',
          category: 'specials',
        },
      ],
      topSellers: [],
      newReleases: [],
      comingSoon: [],
      mostPlayed: [
        { rank: 1, appId: 730, lastWeekRank: 1, peakInGame: 900000 },
        { rank: 4, appId: 431960, lastWeekRank: 4, peakInGame: 90000 },
      ],
      appDetails: [
        {
          appId: 730,
          name: 'Counter-Strike 2',
          releaseDate: '2012年8月21日',
          comingSoon: false,
          isFree: true,
          priceYen: 0,
          discountPercent: 0,
          hasDemo: false,
          genres: ['アクション'],
          metacriticScore: null,
          shortDescription: 'FPS',
          currentPlayers: 720000,
          reviews: {
            totalUp: 860,
            totalDown: 140,
            totalReviews: 1000,
            positiveRatioPct: 86,
            recentUp: 100,
            recentDown: 20,
            recentPositiveRatioPct: 83.3,
          },
          storeUrl: 'https://store.steampowered.com/app/730/?l=japanese',
        },
        {
          appId: 431960,
          name: 'Wallpaper Engine',
          releaseDate: '2018年11月16日',
          comingSoon: false,
          isFree: false,
          priceYen: 520,
          discountPercent: 20,
          hasDemo: false,
          genres: ['ユーティリティ'],
          metacriticScore: null,
          shortDescription: '壁紙ツール',
          currentPlayers: 85000,
          reviews: {
            totalUp: 970,
            totalDown: 30,
            totalReviews: 1000,
            positiveRatioPct: 97,
            recentUp: 100,
            recentDown: 3,
            recentPositiveRatioPct: 97,
          },
          storeUrl: 'https://store.steampowered.com/app/431960/?l=japanese',
        },
      ],
    };

    const emptyFeeds: AnimeGameFeedsSnapshot = {
      fetchedAt: '2026-12-24T00:00:00Z',
      sourceCount: 0,
      statuses: [],
      animeItems: [],
      gameItems: [],
    };

    const report = buildGameDiscoveryReport(streamers, steam, emptyFeeds, '2026-12-24');
    expect(report.popularGames.map((g) => g.title)).not.toContain('Wallpaper Engine');
    expect(report.hiddenGemsAndInteresting.map((g) => g.title)).not.toContain('Wallpaper Engine');
    expect(report.saleHighlights.map((g) => g.name)).not.toContain('Wallpaper Engine');
    expect(report.popularGames[0].score).toBeLessThanOrEqual(100);
    expect(report.youtubeStandaloneHighlights).toHaveLength(1);
    expect(report.youtubeStandaloneHighlights[0].videoId).toBe('gtaVid00001');
    expect(report.youtubeStandaloneHighlights[0].matchedGame?.canonicalTitle).toBe(
      'Grand Theft Auto V',
    );
  });

  it('filters cosplay/Kindle/variety noise from game news, Niconico, and YouTube entries', () => {
    expect(
      isNonGameYoutubeEntry('【有馬記念】2026年有馬記念で大勝するぺこ！', 'https://www.youtube.com/watch?v=abc12345678', null),
    ).toBe(true);
    expect(
      isNonGameYoutubeEntry('【替え歌】年末振り返り', 'https://www.youtube.com/watch?v=abc12345679', null),
    ).toBe(true);
    expect(
      isNonGameYoutubeEntry('ELDEN RING ボス攻略配信', 'https://www.youtube.com/watch?v=abc12345680', null),
    ).toBe(false);

    const news = filterCleanGameNewsItems([
      { sourceId: 's1', sourceName: 'in', sourceCategory: 'game', title: '【コスプレ】美女レイヤー10選', link: 'https://example.com/1', publishedAt: '2026-12-27T00:00:00Z', summary: '' },
      { sourceId: 's2', sourceName: 'df', sourceCategory: 'game', title: '『金色のガッシュ！！』Kindle版が50%還元セール', link: 'https://example.com/2', publishedAt: '2026-12-27T00:00:00Z', summary: '' },
      { sourceId: 's3', sourceName: 'df', sourceCategory: 'game', title: '『ドラえもん』伝説の回がYouTube無料公開', link: 'https://example.com/3', publishedAt: '2026-12-27T00:00:00Z', summary: '' },
      { sourceId: 's4', sourceName: 'in', sourceCategory: 'game', title: '4人協力ホラー『破碎之地』が発表。最新テストも実施中', link: 'https://example.com/4', publishedAt: '2026-12-27T00:00:00Z', summary: '' },
    ]);
    expect(news).toHaveLength(1);
    expect(news[0].title).toContain('破碎之地');

    const nico = filterCleanNiconicoGameVideos([
      { contentId: 'sm1', title: '【特別企画☆替え歌ランキング総選挙】', viewCounter: 5000, commentCounter: 2000, mylistCounter: 10, commentRatioPct: 40, startTime: '', url: 'https://www.nicovideo.jp/watch/sm1' },
      { contentId: 'sm2', title: '◆トワイライトシンドローム 実況プレイ◆part25', viewCounter: 10000, commentCounter: 2500, mylistCounter: 20, commentRatioPct: 25, startTime: '', url: 'https://www.nicovideo.jp/watch/sm2' },
    ]);
    expect(nico).toHaveLength(1);
    expect(nico[0].contentId).toBe('sm2');
  });
});
