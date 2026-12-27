import { describe, expect, it } from 'vitest';
import {
  cleanAnimeNewsHeadline,
  clusterAnimeNewsTopics,
  extractBaseSeriesTitle,
  pickDistinctRecentOfficialPvs,
  pickSearchKeyword,
} from '@/lib/animeNewsDigest';
import { AnimeGameFeedItem, YoutubePvCacheEntry } from '@/types/animeGame';

describe('animeNewsDigest', () => {
  it('cleans outlet suffixes, filters junk stubs, clusters duplicates, and emits zero third-party URLs', () => {
    const now = '2026-12-27T00:00:00.000Z';
    const items: AnimeGameFeedItem[] = [
      {
        sourceId: 'g1',
        sourceName: 'Googleニュース',
        sourceCategory: 'anime',
        title: '新作アニメ「機動戦士ガンダムRG XARX-ZERO」フジで来年4月より放送 (2026年12月26日掲載) - ライブドアニュース',
        link: 'https://news.google.com/rss/articles/a1',
        publishedAt: '2026-12-26T19:55:00.000Z',
        summary: '',
      },
      {
        sourceId: 'g2',
        sourceName: 'アニメ！アニメ！',
        sourceCategory: 'anime',
        title: '「ガンダム」新作、「∀ガンダム」以来27年ぶりにフジテレビ放送へ！27年4月放送開始 - アニメ！アニメ！',
        link: 'https://animeanime.jp/article/a2',
        publishedAt: '2026-12-26T13:30:00.000Z',
        summary: '',
      },
      {
        sourceId: 'g3',
        sourceName: 'オリコン',
        sourceCategory: 'anime',
        title: '『ガンダム』新作、フジで27年ぶり放送 『ガンダムRG XARX-ZERO』来年4月放送開始で映像公開 - オリコンニュース',
        link: 'https://oricon.co.jp/a3',
        publishedAt: '2026-12-26T13:30:00.000Z',
        summary: '',
      },
      {
        sourceId: 'g4',
        sourceName: 'ナタリー',
        sourceCategory: 'anime',
        title: '「超かぐや姫！」グルメスピンオフ「超かぐやメシ！」アニメ化決定 1～3話を無料公開 - ナタリー',
        link: 'https://natalie.mu/a4',
        publishedAt: '2026-12-26T15:00:00.000Z',
        summary: '',
      },
      {
        sourceId: 'g5',
        sourceName: 'ファミ通',
        sourceCategory: 'anime',
        title: '『超かぐやメシ！』アニメ化決定。『超かぐや姫！』10年後を描くグルメコメディ - ファミ通',
        link: 'https://famitsu.com/a5',
        publishedAt: '2026-12-26T13:00:00.000Z',
        summary: '',
      },
      {
        sourceId: 'g6',
        sourceName: 'junk1',
        sourceCategory: 'anime',
        title: '異世界・ファンタジーアニメ4チャンネル | 無料で放送中の番組や配信中の話題作が見放題 - ABEMA',
        link: 'https://abema.tv/junk',
        publishedAt: now,
        summary: '',
      },
      {
        sourceId: 'g7',
        sourceName: 'junk2',
        sourceCategory: 'anime',
        title: 'LUPIN the Third ～峰不二子という女～ 『大泥棒VS女怪盗』 - TVer',
        link: 'https://tver.jp/junk',
        publishedAt: now,
        summary: '',
      },
    ];

    expect(cleanAnimeNewsHeadline(items[0].title)).not.toContain('ライブドアニュース');
    expect(cleanAnimeNewsHeadline(items[0].title)).not.toContain('2026年12月26日掲載');

    const topics = clusterAnimeNewsTopics(items, 5);
    expect(topics).toHaveLength(2);
    expect(topics[0].coverageCount).toBe(3);
    expect(topics[1].coverageCount).toBe(2);
    const serialized = JSON.stringify(topics);
    expect(serialized).not.toContain('http');
    expect(serialized).not.toContain('4チャンネル');
    expect(serialized).not.toContain('TVer');
  });

  it('picks distinct newest official PVs and skips Blu-ray CM / ASMR noise', () => {
    const entries: YoutubePvCacheEntry[] = [
      {
        videoId: 'cm000000001',
        title: '【ASMR版！？】TVアニメ『生徒会にも穴はある！』Blu-ray&DVD発売中CM',
        channelTitle: 'アニプレックス',
        publishedAt: '2026-12-26T16:00:00Z',
        fetchedAt: '2026-12-26T20:00:00Z',
        matchedTitle: '生徒会にも穴はある!',
      },
      {
        videoId: 'pv000000001',
        title: 'TVアニメ『生徒会にも穴はある！』最終話スペシャルED映像',
        channelTitle: 'アニプレックス',
        publishedAt: '2026-12-26T15:59:00Z',
        fetchedAt: '2026-12-26T20:00:00Z',
        matchedTitle: '生徒会にも穴はある!',
        oembedVerified: true,
      },
      {
        videoId: 'pv000000002',
        title: 'TVアニメ『生徒会にも穴はある！』本PV第2弾',
        channelTitle: 'アニプレックス',
        publishedAt: '2026-12-26T14:00:00Z',
        fetchedAt: '2026-12-26T20:00:00Z',
        matchedTitle: '生徒会にも穴はある!',
        oembedVerified: true,
      },
      {
        videoId: 'pv000000003',
        title: 'TVアニメ『世界最高の暗殺者、異世界貴族に転生する Season2』メインPV',
        channelTitle: 'KADOKAWAanime',
        publishedAt: '2026-12-26T12:00:00Z',
        fetchedAt: '2026-12-26T20:00:00Z',
        matchedTitle: '世界最高の暗殺者、異世界貴族に転生する Season2',
        oembedVerified: true,
      },
      {
        videoId: 'pv000000004',
        title: '『ファントムバスターズ』キャラクター解禁PV',
        channelTitle: 'TOHO animation',
        publishedAt: '2026-12-26T10:00:00Z',
        fetchedAt: '2026-12-26T20:00:00Z',
        matchedTitle: 'ファントムバスターズ',
        oembedVerified: false,
      },
      {
        videoId: 'pv000000005',
        title: '『薬屋のひとりごと』第3期 第2弾PV',
        channelTitle: 'TOHO animation',
        publishedAt: '2026-12-26T09:00:00Z',
        fetchedAt: '2026-12-26T20:00:00Z',
        matchedTitle: '薬屋のひとりごと',
        oembedVerified: true,
      },
    ];

    const picked = pickDistinctRecentOfficialPvs(entries, 5);
    expect(picked.map((p) => p.videoId)).toEqual([
      'pv000000001',
      'pv000000003',
      'pv000000005',
    ]);
  });

  it('strips sequel/arc suffixes cleanly and deprioritizes arc quotes like 董卓編', () => {
    expect(extractBaseSeriesTitle('マッシュル-MASHLE- 三魔対争神覚者最終試験編')).toBe('マッシュル');
    expect(extractBaseSeriesTitle('シャングリラ・フロンティア 3rd season')).toBe('シャングリラ・フロンティア');
    expect(extractBaseSeriesTitle('SAKAMOTO DAYS 第2期')).toBe('SAKAMOTO DAYS');
    expect(extractBaseSeriesTitle('世界最高の暗殺者、異世界貴族に転生する 2ndシーズン')).toBe('世界最高の暗殺者、異世界貴族に転生する');
    expect(extractBaseSeriesTitle('ワンパンマン 第3期第2クール')).toBe('ワンパンマン');
    expect(extractBaseSeriesTitle('狼と香辛料 MERCHANT MEETS THE WISE WOLF 2期')).toBe('狼と香辛料');
    expect(extractBaseSeriesTitle('ふつつかな悪女ではございますが ～雛宮蝶鼠とりかえ伝～ 第二幕')).toBe('ふつつかな悪女ではございますが');

    expect(
      pickSearchKeyword(['『一騎当千 Archetype Advent』2027年放送決定、原作「董卓編」を描く']),
    ).toBe('一騎当千');
    expect(
      pickSearchKeyword(['『#ゾンビさがしてます』最終話直前スペース生配信']),
    ).toBe('ゾンビさがしてます');
    expect(
      pickSearchKeyword([
        '『ガンダム』新作、フジで27年ぶり放送 『ガンダムRG XARX-ZERO』来年4月放送開始',
        '『機動戦士ガンダム』シリーズ最新作「ガンダムRG XARX-ZERO」発表',
      ]),
    ).toBe('ガンダムRG XARX-ZERO');
    expect(
      extractBaseSeriesTitle('狼と香辛料 MERCHANT MEETS THE WISE WOLF Season 2'),
    ).toBe('狼と香辛料');
  });
});
