import { describe, expect, it } from 'vitest';
import {
  buildCompositeAnimeRanking,
  computeBayesianWeightedRank,
  computeZScores,
  normalizeAnimeTitle,
} from '@/lib/animeRanking';
import { AnimeGameFeedsSnapshot, AnimeSourcesSnapshot } from '@/types/animeGame';

const EMPTY_FEEDS: AnimeGameFeedsSnapshot = {
  fetchedAt: '2026-12-24T00:00:00Z',
  sourceCount: 0,
  statuses: [],
  animeItems: [],
  gameItems: [],
};

describe('animeRanking engine', () => {
  it('shrinks low-vote scores toward global mean using Bayesian Weighted Rank', () => {
    const lowVotes = computeBayesianWeightedRank(10, 1, 6.8, 50);
    const highVotes = computeBayesianWeightedRank(9.0, 500, 6.8, 50);
    expect(lowVotes).toBeGreaterThan(6.8);
    expect(lowVotes).toBeLessThan(7.0);
    expect(highVotes).toBeGreaterThan(8.5);
  });

  it('computes Z-scores safely without NaN when variance is zero', () => {
    expect(computeZScores([10, 10, 10])).toEqual([0, 0, 0]);
    const zs = computeZScores([10, 20, 30]);
    expect(zs[0]).toBeLessThan(0);
    expect(zs[1]).toBeCloseTo(0, 5);
    expect(zs[2]).toBeGreaterThan(0);
  });

  it('normalizes title variations cleanly for cross-source matching', () => {
    expect(normalizeAnimeTitle('TVアニメ『ホタルの嫁入り』第2期')).toBe(
      normalizeAnimeTitle('ホタルの嫁入り Season 2'),
    );
    expect(
      normalizeAnimeTitle(
        '追放されたチート付与魔術師は気ままなセカンドライフを謳歌する。 ～俺は武器だけじゃなく、あらゆるものに『強化ポイント』を付与できるし～',
      ),
    ).toBe(
      normalizeAnimeTitle('追放されたチート付与魔術師は気ままなセカンドライフを謳歌する。'),
    );
    expect(normalizeAnimeTitle('転生したら剣でしたII')).toBe(
      normalizeAnimeTitle('転生したら剣でした 第2期'),
    );
  });

  it('renormalizes active weights when Annict token is absent', () => {
    const sources: AnimeSourcesSnapshot = {
      fetchedAt: '2026-12-24T00:00:00Z',
      annict: { status: 'skipped-no-token', works: [] },
      syoboi: { status: 'ok', todayTomorrow: [], highlights7Days: [] },
      netflix: {
        status: 'ok',
        latestWeek: '2026-12-20',
        japanTop10: [
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'TV',
            weeklyRank: 1,
            showTitle: 'ONE PIECE',
            cumulativeWeeksInTop10: 10,
          },
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'TV',
            weeklyRank: 5,
            showTitle: 'ホタルの嫁入り',
            cumulativeWeeksInTop10: 2,
          },
        ],
        globalNonEnglishTop10: [],
      },
      niconico: {
        status: 'ok',
        byViews: [
          {
            contentId: 'sm1',
            title: 'ONE PIECE 最新話 感想',
            viewCounter: 100000,
            commentCounter: 12000,
            mylistCounter: 1000,
            commentRatioPct: 12,
            startTime: '2026-12-20T00:00:00Z',
            url: 'https://www.nicovideo.jp/watch/sm1',
          },
        ],
        byComments: [],
      },
      kitsu: { status: 'ok', trending: [] },
      youtubePvCache: { status: 'skipped-no-key', entries: [] },
    };

    const feeds: AnimeGameFeedsSnapshot = {
      ...EMPTY_FEEDS,
      animeItems: [
        {
          sourceId: 'animeanime',
          sourceName: 'アニメ！アニメ！',
          sourceCategory: 'anime',
          title: 'ONE PIECE 新章突入で話題沸騰',
          link: 'https://example.com/1',
          publishedAt: '2026-12-24T00:00:00Z',
        },
        {
          sourceId: 'comic-natalie',
          sourceName: 'コミックナタリー',
          sourceCategory: 'anime',
          title: '『ONE PIECE』最新PV公開',
          link: 'https://example.com/2',
          publishedAt: '2026-12-24T01:00:00Z',
        },
      ],
    };

    const ranking = buildCompositeAnimeRanking(sources, feeds, '2026-12-24');
    expect(ranking.activeSources).not.toContain('annict');
    expect(ranking.activeSources).toEqual(['netflix', 'niconico', 'rss']);
    const weightSum = Object.values(ranking.appliedWeights).reduce((acc, w) => acc + w, 0);
    expect(weightSum).toBeCloseTo(1.0, 5);
    expect(ranking.fallbackNote).toContain('Annict');
    expect(ranking.entries[0].displayTitle).toBe('ONE PIECE');
    expect(ranking.entries[0].rssMentions).toBe(2);
    expect(ranking.entries[0].compositeScore).toBeGreaterThanOrEqual(0);
    expect(ranking.entries[0].compositeScore).toBeLessThanOrEqual(100);
    expect(ranking.fallbackNote).not.toContain('ANNICT_ACCESS_TOKEN');
  });

  it('excludes live-action English Netflix titles and localizes known anime titles', () => {
    const sources: AnimeSourcesSnapshot = {
      fetchedAt: '2026-12-24T00:00:00Z',
      annict: { status: 'skipped-no-token', works: [] },
      syoboi: { status: 'ok', todayTomorrow: [], highlights7Days: [] },
      netflix: {
        status: 'ok',
        latestWeek: '2026-12-20',
        japanTop10: [
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'TV',
            weeklyRank: 1,
            showTitle: 'HONEY TRAP',
            cumulativeWeeksInTop10: 3,
          },
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'TV',
            weeklyRank: 4,
            showTitle: 'Extraordinary Attorney Minami',
            cumulativeWeeksInTop10: 9,
          },
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'Films',
            weeklyRank: 2,
            showTitle: 'My Crazy Feminist Girlfriend',
            cumulativeWeeksInTop10: 3,
          },
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'TV',
            weeklyRank: 5,
            showTitle: 'The Apothecary Diaries',
            cumulativeWeeksInTop10: 11,
          },
        ],
        globalNonEnglishTop10: [],
      },
      niconico: {
        status: 'ok',
        byViews: [
          {
            contentId: 'so1',
            title: '生徒会にも穴はある！ 第8話「サブタイトル」',
            viewCounter: 120000,
            commentCounter: 5000,
            mylistCounter: 400,
            commentRatioPct: 4.2,
            startTime: '2026-12-20T00:00:00Z',
            url: 'https://www.nicovideo.jp/watch/so1',
          },
        ],
        byComments: [],
      },
      kitsu: { status: 'ok', trending: [] },
      youtubePvCache: { status: 'skipped-no-key', entries: [] },
    };

    const ranking = buildCompositeAnimeRanking(sources, EMPTY_FEEDS, '2026-12-24');
    const titles = ranking.entries.map((e) => e.displayTitle);
    expect(titles).not.toContain('HONEY TRAP');
    expect(titles).not.toContain('Extraordinary Attorney Minami');
    expect(titles).not.toContain('My Crazy Feminist Girlfriend');
    expect(titles).toContain('薬屋のひとりごと');
    expect(titles).toContain('生徒会にも穴はある！');
    expect(ranking.fallbackNote).not.toContain('ANNICT_ACCESS_TOKEN');
  });

  it('prevents sparse single-source Netflix entries from beating high-volume Niconico hits', () => {
    const sources: AnimeSourcesSnapshot = {
      fetchedAt: '2026-12-26T00:00:00Z',
      annict: { status: 'skipped-no-token', works: [] },
      syoboi: { status: 'ok', todayTomorrow: [], highlights7Days: [] },
      netflix: {
        status: 'ok',
        latestWeek: '2026-12-20',
        japanTop10: [
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'TV',
            weeklyRank: 5,
            showTitle: 'The Apothecary Diaries',
            cumulativeWeeksInTop10: 11,
          },
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'TV',
            weeklyRank: 7,
            showTitle: 'Fool Night',
            cumulativeWeeksInTop10: 4,
          },
        ],
        globalNonEnglishTop10: [],
      },
      niconico: {
        status: 'ok',
        byViews: [
          {
            contentId: 'sm10',
            title: '薬屋のひとりごと 第59話「宴」',
            viewCounter: 410000,
            commentCounter: 58000,
            mylistCounter: 900,
            commentRatioPct: 14.1,
            startTime: '2026-12-20T00:00:00Z',
            url: 'https://www.nicovideo.jp/watch/sm10',
          },
          {
            contentId: 'sm11',
            title: '生徒会にも穴はある！ 第9話「こまろと動物園」',
            viewCounter: 460000,
            commentCounter: 75000,
            mylistCounter: 1200,
            commentRatioPct: 16.3,
            startTime: '2026-12-20T00:00:00Z',
            url: 'https://www.nicovideo.jp/watch/sm11',
          },
          {
            contentId: 'sm12',
            title: '追放されたチート付与魔術師は気ままなセカンドライフを謳歌する。 第12話',
            viewCounter: 620000,
            commentCounter: 70000,
            mylistCounter: 1500,
            commentRatioPct: 11.3,
            startTime: '2026-12-20T00:00:00Z',
            url: 'https://www.nicovideo.jp/watch/sm12',
          },
        ],
        byComments: [],
      },
      kitsu: { status: 'ok', trending: [] },
      youtubePvCache: { status: 'skipped-no-key', entries: [] },
    };
    const ranking = buildCompositeAnimeRanking(sources, EMPTY_FEEDS, '2026-12-26');
    const order = ranking.entries.map((e) => e.displayTitle);
    // Multi-source #1 wins cleanly
    expect(order[0]).toBe('薬屋のひとりごと');
    // 460k-620k Niconico hits outrank single-source Netflix #7 (4w)
    expect(order.indexOf('生徒会にも穴はある！')).toBeLessThan(order.indexOf('フールナイト'));
    expect(
      order.indexOf('追放されたチート付与魔術師は気ままなセカンドライフを謳歌する。'),
    ).toBeLessThan(order.indexOf('フールナイト'));
  });

  it('integrates AniList, Syoboi channels, workProfiles ratings, long-title RSS prefixes, and Annict weights without mixing YouTube PV views', () => {
    const baseSources: AnimeSourcesSnapshot = {
      fetchedAt: '2026-12-26T00:00:00Z',
      annict: {
        status: 'ok',
        season: '2026-autumn',
        works: [
          {
            id: 1,
            title: '薬屋のひとりごと',
            watchersCount: 18500,
            officialSiteUrl: 'https://kusuriyanohitorigoto.jp/',
          },
        ],
      },
      syoboi: {
        status: 'ok',
        todayTomorrow: [
          {
            title: '薬屋のひとりごと',
            channelName: '日本テレビ',
            startAtIso: '2026-12-26T23:00:00+09:00',
          },
          {
            title: '薬屋のひとりごと',
            channelName: 'BS日テレ',
            startAtIso: '2026-12-27T00:00:00+09:00',
          },
          {
            title: '薬屋のひとりごと',
            channelName: 'TOKYO MX',
            startAtIso: '2026-12-27T22:00:00+09:00',
            flagLabel: '再放送',
          },
        ],
        highlights7Days: [],
      },
      netflix: {
        status: 'ok',
        latestWeek: '2026-12-20',
        japanTop10: [
          {
            scope: 'japan',
            week: '2026-12-20',
            category: 'TV',
            weeklyRank: 5,
            showTitle: 'The Apothecary Diaries',
            cumulativeWeeksInTop10: 11,
          },
        ],
        globalNonEnglishTop10: [],
      },
      niconico: {
        status: 'ok',
        byViews: [
          {
            contentId: 'sm10',
            title: '追放されたチート付与魔術師は気ままなセカンドライフを謳歌する。 第12話',
            viewCounter: 600000,
            commentCounter: 70000,
            mylistCounter: 1500,
            commentRatioPct: 11.7,
            startTime: '2026-12-20T00:00:00Z',
            url: 'https://www.nicovideo.jp/watch/sm10',
          },
        ],
        byComments: [],
      },
      kitsu: { status: 'ok', trending: [] },
      anilist: {
        status: 'ok',
        season: 'FALL',
        seasonYear: 2026,
        works: [
          {
            id: 1001,
            nativeTitle: '薬屋のひとりごと 第3期',
            romajiTitle: 'Kusuriya no Hitorigoto 3',
            englishTitle: 'The Apothecary Diaries',
            averageScore: 84,
            popularity: 128513,
            trending: 93,
            episodes: 24,
            format: 'TV',
            status: 'RELEASING',
            season: 'FALL',
            seasonYear: 2026,
          },
          {
            id: 1002,
            nativeTitle: '追放されたチート付与魔術師は気ままなセカンドライフを謳歌する。 ～俺は武器だけじゃなく～',
            averageScore: 74,
            popularity: 66931,
            trending: 84,
            status: 'RELEASING',
            seasonYear: 2026,
          },
        ],
      },
      youtubePvCache: {
        status: 'ok',
        entries: [
          {
            videoId: 'abc123',
            title: '『薬屋のひとりごと』公式PV',
            channelTitle: 'TOHO animation',
            viewCount: 999999,
            publishedAt: '2026-12-20T00:00:00Z',
            fetchedAt: '2026-12-26T00:00:00Z',
            matchedTitle: '薬屋のひとりごと',
          },
        ],
      },
      workProfiles: {
        薬屋のひとりごと: {
          workKey: '薬屋のひとりごと',
          title: '薬屋のひとりごと',
          genres: ['歴史', 'ミステリー'],
          averageRating: 86,
          fetchedAt: '2026-12-26T00:00:00Z',
        },
      },
    };

    const feeds: AnimeGameFeedsSnapshot = {
      ...EMPTY_FEEDS,
      animeItems: [
        {
          sourceId: 'animeanime',
          sourceName: 'アニメ！アニメ！',
          sourceCategory: 'anime',
          title: '「追放されたチート付与魔術師は気ままなセカンドライフを謳歌する。」最終回直前ビジュアル公開',
          link: 'https://example.com/cheat',
          publishedAt: '2026-12-26T00:00:00Z',
        },
      ],
    };

    const withYt = buildCompositeAnimeRanking(baseSources, feeds, '2026-12-26');
    const withoutYt = buildCompositeAnimeRanking(
      { ...baseSources, youtubePvCache: { status: 'ok', entries: [] } },
      feeds,
      '2026-12-26',
    );

    expect(withYt.activeSources).toEqual(['annict', 'netflix', 'niconico', 'anilist', 'rss']);
    expect(withYt.fallbackNote).toBeNull();
    const kusuriya = withYt.entries.find((e) => e.displayTitle === '薬屋のひとりごと')!;
    const kusuriyaNoYt = withoutYt.entries.find((e) => e.displayTitle === '薬屋のひとりごと')!;
    expect(kusuriya.watchersCount).toBe(18500);
    expect(kusuriya.anilistPopularity).toBe(128513);
    expect(kusuriya.syoboiChannels).toBe(2); // Excludes rerun TOKYO MX
    expect(kusuriya.syoboiChannelSample).toBe('日本テレビ・BS日テレ');
    expect(kusuriya.bayesianScore).toBeGreaterThan(80);
    expect(kusuriya.youtubePvViews).toBe(999999);
    // Strict YouTube API policy III.E.2 / III.E.4.h: PV views MUST NOT affect compositeScore
    expect(kusuriya.compositeScore).toBe(kusuriyaNoYt.compositeScore);

    const cheat = withYt.entries.find((e) =>
      e.displayTitle.includes('追放されたチート付与魔術師'),
    )!;
    expect(cheat.rssMentions).toBe(1);
    expect(cheat.displayTitle).toBe('追放されたチート付与魔術師は気ままなセカンドライフを謳歌する。');
  });
});
