import { describe, expect, it, vi } from 'vitest';
import {
  ANIME_BOT_USER_AGENT,
  extractAnimeTitleFromVideoTitle,
  fetchWithRetryBackoff,
  filterNetflixJapanRows,
  parseAnimeYoutubePvRss,
  parseKitsuTrending,
  parseNetflixTsv,
  parseNiconicoSnapshot,
  parseSyoboiRssJson,
  purgeExpiredYoutubeCache,
  runSerialWithDelay,
  sanitizeAnnictWorks,
} from '@/lib/animeSync';

describe('animeSyncCore (compliant anime sources)', () => {
  it('uses an explicit bot User-Agent identifying the blog', () => {
    expect(ANIME_BOT_USER_AGENT).toContain('AnimeGameBlogBot');
    expect(ANIME_BOT_USER_AGENT).toContain('https://pokmon.doorblog.jp/');
  });

  it('enforces serial execution with minimum delay for Syoboi Calendar', async () => {
    const order: string[] = [];
    const timestamps: number[] = [];
    const fakeSleep = vi.fn(async (ms: number) => {
      order.push(`sleep:${ms}`);
    });

    const results = await runSerialWithDelay(
      [
        async () => {
          order.push('task1');
          timestamps.push(1);
          return 'a';
        },
        async () => {
          order.push('task2');
          timestamps.push(2);
          return 'b';
        },
      ],
      1200,
      fakeSleep,
    );

    expect(results).toEqual(['a', 'b']);
    expect(order).toEqual(['task1', 'sleep:1200', 'task2']);
    expect(fakeSleep).toHaveBeenCalledTimes(1);
  });

  it('retries HTTP 429 using Retry-After header', async () => {
    const sleepMock = vi.fn(async () => {});
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('Too Many Requests', { status: 429, headers: { 'Retry-After': '2' } }))
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }));

    const res = await fetchWithRetryBackoff('https://example.com/api', {
      fetchImpl: fetchMock as unknown as typeof fetch,
      sleepImpl: sleepMock,
      maxRetries: 2,
      baseDelayMs: 100,
    });

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleepMock).toHaveBeenCalledWith(2000);
  });

  it('strips all image URLs from Annict works per Terms Art. 10', () => {
    const sanitized = sanitizeAnnictWorks([
      {
        id: 123,
        title: 'テストアニメ',
        title_kana: 'てすとあにめ',
        season_name: '2026-autumn',
        season_name_text: '2026年秋',
        media_text: 'TV',
        watchers_count: 5400,
        episodes_count: 12,
        official_site_url: 'https://example.com/anime',
        images: {
          recommended_url: 'https://cdn.annict.com/forbidden.jpg',
          facebook: { og_image_url: 'https://cdn.annict.com/og.jpg' },
        },
        twitter_avatar_url: 'https://cdn.annict.com/avatar.jpg',
      },
    ]);

    expect(sanitized).toHaveLength(1);
    expect(sanitized[0].title).toBe('テストアニメ');
    expect(sanitized[0].watchersCount).toBe(5400);
    expect(JSON.stringify(sanitized[0])).not.toContain('cdn.annict.com');
    expect(JSON.stringify(sanitized[0])).not.toContain('images');
  });

  it('parses Netflix Tudum global and Japan TSV rows', () => {
    const globalTsv = [
      'week\tcategory\tweekly_rank\tshow_title\tseason_title\tweekly_hours_viewed\truntime\tweekly_views\tcumulative_weeks_in_top_10',
      '2026-12-20\tTV (Non-English)\t1\tAttack Demo\tSeason 1\t12000000\t4.0\t3000000\t3',
      '2026-12-20\tFilms (English)\t1\tHollywood Film\tN/A\t41000000\t1.7\t24000000\t1',
      '2026-12-13\tTV (Non-English)\t2\tOld Week\tSeason 1\t5000000\t4.0\t1200000\t1',
    ].join('\n');

    const globalParsed = parseNetflixTsv(globalTsv);
    expect(globalParsed.latestWeek).toBe('2026-12-20');
    expect(globalParsed.entries).toHaveLength(1);
    expect(globalParsed.entries[0].showTitle).toBe('Attack Demo');
    expect(globalParsed.entries[0].cumulativeWeeksInTop10).toBe(3);

    const countryTsv = [
      'country_name\tcountry_iso2\tweek\tcategory\tweekly_rank\tshow_title\tseason_title\tcumulative_weeks_in_top_10',
      'United States\tUS\t2026-12-20\tTV\t1\tUS Show\tSeason 1\t2',
      'Japan\tJP\t2026-12-20\tTV\t1\t日本の話題作\tSeason 1\t4',
    ].join('\n');
    const jp = filterNetflixJapanRows(countryTsv);
    expect(jp.latestWeek).toBe('2026-12-20');
    expect(jp.entries).toHaveLength(1);
    expect(jp.entries[0].showTitle).toBe('日本の話題作');
  });

  it('parses Syoboi rss2 JSON, Niconico snapshot, and Kitsu trending', () => {
    const syoboi = parseSyoboiRssJson({
      items: [
        {
          Title: 'テスト番組',
          SubTitle: '冒険のはじまり',
          ChName: 'TOKYO MX',
          StTime: '2026-12-24 23:30:00',
          Count: '1',
          Flag: '2',
          Urls: 'https://example.com/syoboi',
        },
      ],
    });
    expect(syoboi).toHaveLength(1);
    expect(syoboi[0].channelName).toBe('TOKYO MX');
    expect(syoboi[0].flagLabel).toBe('新番組');

    const nico = parseNiconicoSnapshot({
      data: [
        {
          contentId: 'sm12345',
          title: '話題アニメ 第1話',
          viewCounter: 10000,
          commentCounter: 1500,
          mylistCounter: 300,
          startTime: '2026-12-20T12:00:00+09:00',
        },
      ],
    });
    expect(nico).toHaveLength(1);
    expect(nico[0].commentRatioPct).toBe(15);
    expect(nico[0].url).toBe('https://www.nicovideo.jp/watch/sm12345');

    const kitsu = parseKitsuTrending({
      data: [
        {
          id: '1',
          attributes: {
            canonicalTitle: 'Sample Anime',
            titles: { ja_jp: 'サンプルアニメ' },
            averageRating: '82.5',
            userCount: 50000,
            subtype: 'TV',
            slug: 'sample-anime',
          },
        },
      ],
    });
    expect(kitsu).toHaveLength(1);
    expect(kitsu[0].japaneseTitle).toBe('サンプルアニメ');
  });

  it('purges YouTube cache entries older than 30 calendar days', () => {
    const now = Date.parse('2026-12-24T12:00:00Z');
    const kept = purgeExpiredYoutubeCache(
      [
        {
          videoId: 'old12345678',
          title: 'Expired PV',
          channelTitle: 'Ch',
          publishedAt: '2026-11-01T00:00:00Z',
          fetchedAt: '2026-11-20T00:00:00Z', // 34 days ago
        },
        {
          videoId: 'new12345678',
          title: 'Fresh PV',
          channelTitle: 'Ch',
          publishedAt: '2026-12-20T00:00:00Z',
          fetchedAt: '2026-12-22T00:00:00Z', // 2 days ago
        },
      ],
      now,
      30,
    );
    expect(kept.map((e) => e.videoId)).toEqual(['new12345678']);
  });

  it('parses official anime YouTube PV RSS entries and extracts work titles', () => {
    expect(
      extractAnimeTitleFromVideoTitle('『ファントムバスターズ』キャラクター解禁PV【CV.花江夏樹】'),
    ).toBe('ファントムバスターズ');
    expect(
      extractAnimeTitleFromVideoTitle('「もう一つお願いが……」『惚れ魔女』第12話'),
    ).toBe('惚れ魔女');

    const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
  <author><name>TOHO animation チャンネル</name></author>
  <entry>
    <yt:videoId>6YFTcrZqAVU</yt:videoId>
    <title>『ファントムバスターズ』キャラクター解禁PV</title>
    <published>2026-12-23T09:00:00+00:00</published>
  </entry>
  <entry>
    <yt:videoId>Ft_GOnQVrCY</yt:videoId>
    <title>NBCUniversal のライブ配信</title>
    <published>2026-12-22T09:00:00+00:00</published>
  </entry>
</feed>`;
    const parsed = parseAnimeYoutubePvRss(sampleXml, 'Fallback', '2026-12-24T12:00:00Z');
    expect(parsed).toHaveLength(1);
    expect(parsed[0].videoId).toBe('6YFTcrZqAVU');
    expect(parsed[0].matchedTitle).toBe('ファントムバスターズ');
    expect(parsed[0].channelTitle).toBe('TOHO animation チャンネル');
  });
});
