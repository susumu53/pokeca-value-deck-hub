import { describe, expect, it, vi } from 'vitest';
import {
  ANIME_BOT_USER_AGENT,
  cleanWikipediaSummary,
  extractAnimeTitleFromVideoTitle,
  extractStoryPremiseFromWikiText,
  fetchWithRetryBackoff,
  filterNetflixJapanRows,
  isFreeOfficialAnimePvCandidate,
  mapKitsuCategoriesToJapanese,
  parseAnimeYoutubePvRss,
  parseKitsuTrending,
  parseKitsuWorkSearch,
  mergeSpotlightDossier,
  parseAniListBatchPayload,
  parseAniListDeepDossierPayload,
  parseAniListNewsTopicMediaMatch,
  parseAniListNextSeasonPayload,
  parseMediaWikiExtractPayload,
  parseNetflixTsv,
  parseNiconicoSnapshot,
  parseNiconicoWorkReaction,
  parseSyoboiRssJson,
  parseWikipediaSpotlightSections,
  parseWikipediaSummaryPayload,
  purgeExpiredYoutubeCache,
  resolveCurrentAniListSeason,
  resolveNextAniListSeason,
  runSerialWithDelay,
  sanitizeAnnictWorks,
  scoreAnimeYoutubePvEntry,
  selectSpotlightDossierTargets,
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

  it('parses official anime YouTube PV RSS entries, extracts work titles cleanly, and rejects non-PV noise', () => {
    expect(
      extractAnimeTitleFromVideoTitle('『ファントムバスターズ』キャラクター解禁PV【CV.花江夏樹】'),
    ).toBe('ファントムバスターズ');
    expect(
      extractAnimeTitleFromVideoTitle('「もう一つお願いが……」『惚れ魔女』第12話'),
    ).toBe('惚れ魔女');
    expect(
      extractAnimeTitleFromVideoTitle('『#薬屋のひとりごと』第3期好評放送＆配信中✨'),
    ).toBe('薬屋のひとりごと');
    expect(
      extractAnimeTitleFromVideoTitle('TVアニメ『探偵はもう、死んでいる。Season2』本PV'),
    ).toBe('探偵はもう、死んでいる。Season2');
    // Must NOT extract dialogue or event names from corner brackets without anime prefix
    expect(
      extractAnimeTitleFromVideoTitle('【第24話】「あらあらまあまあ♪」｜TVアニメ帰還者'),
    ).toBeUndefined();
    expect(
      extractAnimeTitleFromVideoTitle('「冬のクリスマスパーティー」ボイスドラマ'),
    ).toBeUndefined();
    expect(
      extractAnimeTitleFromVideoTitle('TVアニメ「骨ドラゴンのマナ娘」イブの日記念動画'),
    ).toBe('骨ドラゴンのマナ娘');

    // Free official PV filter checks
    expect(isFreeOfficialAnimePvCandidate('『カグラバチ』TVアニメ化記念PV')).toBe(true);
    expect(isFreeOfficialAnimePvCandidate('『チェンソーマン』ティザーPV③')).toBe(true);
    expect(isFreeOfficialAnimePvCandidate('【第1話無料】TVアニメ『テスト』公式配信')).toBe(true);
    expect(isFreeOfficialAnimePvCandidate('【てつりょー！】活動日誌 Vol.9 聖地巡礼編 後編')).toBe(false);
    expect(isFreeOfficialAnimePvCandidate('アニメ『こちら葛飾区亀有公園前派出所』の発見')).toBe(false);
    expect(isFreeOfficialAnimePvCandidate('TVアニメ『X』第12話アフタートーク')).toBe(false);
    expect(isFreeOfficialAnimePvCandidate('映画『Y』Blu-ray発売まであと1日 予約受付中')).toBe(false);
    expect(isFreeOfficialAnimePvCandidate('2027年ライブビューイング コメント映像')).toBe(false);
    expect(isFreeOfficialAnimePvCandidate('名場面切り抜き #shorts TVアニメ')).toBe(false);
    expect(
      scoreAnimeYoutubePvEntry({ title: '『A』本予告PV', matchedTitle: 'A' }),
    ).toBeGreaterThan(
      scoreAnimeYoutubePvEntry({ title: 'TVアニメ『A』好評放送中', matchedTitle: 'A' }),
    );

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
  <entry>
    <yt:videoId>Bpu1EkNG-FU</yt:videoId>
    <title>【てつりょー！】活動日誌 Vol.9 松浦鉄道 聖地巡礼編 後編</title>
    <published>2026-12-22T08:00:00+00:00</published>
  </entry>
</feed>`;
    const parsed = parseAnimeYoutubePvRss(sampleXml, 'Fallback', '2026-12-24T12:00:00Z');
    expect(parsed).toHaveLength(1);
    expect(parsed[0].videoId).toBe('6YFTcrZqAVU');
    expect(parsed[0].matchedTitle).toBe('ファントムバスターズ');
    expect(parsed[0].channelTitle).toBe('TOHO animation チャンネル');
  });

  it('maps Kitsu categories to Japanese, cleans Wikipedia summaries, and parses work metadata', () => {
    expect(
      mapKitsuCategoriesToJapanese([
        'Historical',
        'China',
        'Mystery',
        'Detective',
        'Maid',
        'Drama',
        'Comedy',
      ]),
    ).toEqual(['歴史', 'ミステリー', '推理', 'ドラマ']);

    expect(cleanWikipediaSummary('これは曖昧さ回避のためのページです。')).toBeNull();
    expect(
      cleanWikipediaSummary(
        '『薬屋のひとりごと』は、日向夏による日本のライトノベル。後宮を舞台に薬師の少女が難事件を解決していく。非常に長い説明がさらに続いていきます。さらに補足情報がここに入ります。',
        60,
      ),
    ).toBe('『薬屋のひとりごと』は、日向夏による日本のライトノベル。後宮を舞台に薬師の少女が難事件を解決していく。');

    const wiki = parseWikipediaSummaryPayload({
      type: 'standard',
      extract: '『フールナイト』は、安田佳澄による日本の漫画作品。',
      content_urls: { desktop: { page: 'https://ja.wikipedia.org/wiki/フールナイト' } },
    });
    expect(wiki?.jaSummary).toContain('安田佳澄');
    expect(wiki?.wikipediaUrl).toContain('ja.wikipedia.org');

    const kitsuWork = parseKitsuWorkSearch(
      {
        data: [
          {
            id: '49029',
            attributes: {
              canonicalTitle: 'Seitokai ni mo Ana wa Aru! PV',
              titles: { ja_jp: '生徒会にも穴はある！ PV' },
              subtype: 'ONA',
              episodeCount: 1,
              status: 'finished',
            },
            relationships: { categories: { data: [] } },
          },
          {
            id: '49877',
            attributes: {
              canonicalTitle: 'Seitokai ni mo Ana wa Aru!',
              titles: { ja_jp: '生徒会にも穴はある！' },
              subtype: 'TV',
              episodeCount: 12,
              status: 'current',
              startDate: '2026-10-04',
              averageRating: '79.5',
            },
            relationships: {
              categories: {
                data: [
                  { type: 'categories', id: '1' },
                  { type: 'categories', id: '2' },
                ],
              },
            },
          },
        ],
        included: [
          { type: 'categories', id: '1', attributes: { title: 'Slice of Life' } },
          { type: 'categories', id: '2', attributes: { title: 'Comedy' } },
        ],
      },
      '生徒会にも穴はある！',
    );
    expect(kitsuWork).not.toBeNull();
    expect(kitsuWork?.subtype).toBe('TV');
    expect(kitsuWork?.episodeCount).toBe(12);
    expect(kitsuWork?.genres).toEqual(['日常', 'コメディ']);

    const wikiExtract = [
      '『薬屋のひとりごと』（くすりやのひとりごと）は、日向夏による日本のライトノベル。',
      '== 概要 ==',
      '架空の中華風帝国、茘（リー）を舞台に、後宮に勤める官女・猫猫（マオマオ）が王宮内に巻き起こる事件の謎を薬学の専門知識で解くミステリ小説である。',
      '2011年10月に小説投稿サイト「小説家になろう」で連載が開始された。',
    ].join('\n');
    expect(extractStoryPremiseFromWikiText(wikiExtract)).toContain('架空の中華風帝国');
    expect(extractStoryPremiseFromWikiText(wikiExtract)).not.toContain('日本のライトノベル');

    const mwParsed = parseMediaWikiExtractPayload({
      query: { pages: { '1': { title: '薬屋のひとりごと', extract: wikiExtract } } },
    });
    expect(mwParsed?.jaSummary).toContain('猫猫');
    expect(mwParsed?.wikipediaUrl).toContain('ja.wikipedia.org');
  });

  it('forwards POST method/body in fetchWithRetryBackoff and parses AniList batch payloads without images', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(init?.method).toBe('POST');
      expect(init?.body).toContain('query');
      return new Response('{"ok":true}', { status: 200 });
    });
    const res = await fetchWithRetryBackoff('https://graphql.anilist.co', {
      fetchImpl: fetchMock as unknown as typeof fetch,
      method: 'POST',
      body: JSON.stringify({ query: '{ Viewer { id } }' }),
      headers: { 'Content-Type': 'application/json' },
    });
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect(resolveCurrentAniListSeason(new Date('2026-12-26T12:00:00Z'))).toEqual({
      season: 'FALL',
      seasonYear: 2026,
    });
    expect(resolveCurrentAniListSeason(new Date('2027-01-15T12:00:00Z'))).toEqual({
      season: 'WINTER',
      seasonYear: 2027,
    });

    const parsed = parseAniListBatchPayload({
      data: {
        seasonal: {
          media: [
            {
              id: 1001,
              title: {
                native: '薬屋のひとりごと 第3期',
                romaji: 'Kusuriya no Hitorigoto 3',
                english: 'The Apothecary Diaries Season 3',
              },
              averageScore: 84,
              popularity: 128513,
              trending: 93,
              episodes: 24,
              format: 'TV',
              status: 'RELEASING',
              season: 'FALL',
              seasonYear: 2026,
              coverImage: { large: 'https://s4.anilist.co/forbidden-cover.jpg' },
              bannerImage: 'https://s4.anilist.co/forbidden-banner.jpg',
              externalLinks: [
                { site: 'Official Site', url: 'https://aniplexusa.com/example/', type: 'INFO' },
                { site: 'Official Site', url: 'https://kusuriyanohitorigoto.jp/', type: 'INFO' },
              ],
              studios: { nodes: [{ name: 'OLM' }] },
              trailer: { id: 'YvNvvUeCztE', site: 'youtube' },
            },
            {
              id: 1002,
              title: { native: '未放送テストアニメ' },
              averageScore: null,
              popularity: 5000,
              trending: 10,
              status: 'NOT_YET_RELEASED',
            },
          ],
        },
        trending: {
          media: [
            {
              id: 1001, // Duplicate should be deduped
              title: { native: '薬屋のひとりごと 第3期' },
              averageScore: 84,
              popularity: 128513,
              trending: 93,
              status: 'RELEASING',
            },
          ],
        },
      },
    });
    expect(parsed).toHaveLength(1);
    expect(parsed[0].nativeTitle).toBe('薬屋のひとりごと 第3期');
    expect(parsed[0].officialSiteUrl).toBe('https://kusuriyanohitorigoto.jp/');
    expect(parsed[0].studioName).toBe('OLM');
    expect(parsed[0].trailerYoutubeId).toBe('YvNvvUeCztE');
    expect(JSON.stringify(parsed)).not.toContain('anilist.co/forbidden');
    expect(JSON.stringify(parsed)).not.toContain('coverImage');
  });

  it('parses Wikipedia spotlight sections, AniList deep dossiers, and merges characters without images', () => {
    const mainWiki = [
      '『生徒会にも穴はある!』は、むちまろによる日本の漫画。',
      '== あらすじ ==',
      '私立藤成学園の高等部1年生水之江梅は、理系科目が壊滅的で留年の危機に陥る。内申点を稼ぐために生徒会に入るが、会長の古都吹寿子をはじめ個性が強すぎるメンバーに振り回される日々が始まる。',
      '== 登場人物 ==',
      '=== 藤成学園生徒会 ===',
      '水之江 梅（みずのえ うめ）',
      '声 - 坂田将吾',
      '本作の主人公。生徒会書記にしてメンバー内のツッコミ役を担う常識人。',
      '古都吹 寿子（ことぶき ひさこ）',
      '声 - 白石晴香',
      '生徒会長。成績優秀でスポーツ万能だが実は少し抜けている。',
    ].join('\n');
    const subWiki = [
      '=== 主題歌 ===',
      '「風の中は走るっきゃないっ！」',
      '三月のパンタシアによるオープニングテーマ。作詞はみあ。',
      '「ぴ」',
      'ナナヲアカリによるエンディングテーマ。',
    ].join('\n');

    const wikiParsed = parseWikipediaSpotlightSections(mainWiki, subWiki);
    expect(wikiParsed.storyPremise).toContain('水之江梅');
    expect(wikiParsed.characters).toHaveLength(2);
    expect(wikiParsed.characters[0].voiceActor).toBe('坂田将吾');
    expect(wikiParsed.themeSongs).toEqual([
      { type: 'OP', title: '風の中は走るっきゃないっ！', artist: '三月のパンタシア' },
      { type: 'ED', title: 'ぴ', artist: 'ナナヲアカリ' },
    ]);

    const aliParsed = parseAniListDeepDossierPayload({
      data: {
        Page: {
          media: [
            {
              source: 'MANGA',
              duration: 24,
              studios: { nodes: [{ name: 'Passione' }] },
              staff: {
                edges: [
                  { role: 'Director', node: { name: { native: '龍輪直征' } } },
                  { role: 'Original Creator', node: { name: { native: 'むちまろ' } } },
                ],
              },
              characters: {
                edges: [
                  {
                    role: 'MAIN',
                    node: { name: { native: '水之江梅' } },
                    voiceActors: [{ name: { native: '坂田将吾' } }],
                  },
                ],
              },
              relations: {
                edges: [
                  {
                    relationType: 'PREQUEL',
                    node: { type: 'ANIME', format: 'TV', title: { native: '前作テスト' }, seasonYear: 2024, episodes: 12 },
                  },
                ],
              },
              externalLinks: [
                { site: 'Official Site', url: 'https://nama-anaru.com/', type: 'INFO' },
                { site: 'Netflix', url: 'https://www.netflix.com/title/99999999', type: 'STREAMING' },
              ],
            },
          ],
        },
      },
    });
    expect(aliParsed?.sourceMaterialLabel).toBe('漫画原作');
    expect(aliParsed?.studios).toEqual(['Passione']);
    expect(aliParsed?.mainStaff).toContain('監督：龍輪直征');
    expect(aliParsed?.netflixUrl).toBe('https://www.netflix.com/title/99999999');

    const merged = mergeSpotlightDossier(wikiParsed, aliParsed, '2026-12-27T00:00:00Z');
    expect(merged.characters[0].name).toBe('水之江梅');
    expect(merged.characters[0].reading).toBe('みずのえ うめ');
    expect(merged.characters[0].description).toContain('ツッコミ役');
    expect(merged.characters).toHaveLength(2);
    expect(merged.themeSongs).toHaveLength(2);
    expect(merged.seriesRelations).toHaveLength(1);
    expect(JSON.stringify(merged)).not.toContain('coverImage');
  });

  it('parses AniList viewer reception stats, skips NOT_YET_RELEASED sequels, matches honorifics, and parses Niconico episode reactions', () => {
    // 1) Wikipedia characters scan past 8 and truncate cleanly at sentence boundary
    const wikiLines = ['== 登場人物 =='];
    for (let i = 1; i <= 10; i += 1) {
      wikiLines.push(`キャラ${i}（きゃら${i}）`);
      wikiLines.push(`声 - 声優${i}`);
      wikiLines.push(`これは${i}番目の人物紹介文です。後宮で重要な役割を担っている。` + '非常に長い補足文章が続きます'.repeat(12));
    }
    wikiLines.push('阿多妃（アードゥオ）');
    wikiLines.push('声 - 甲斐田裕子');
    wikiLines.push('皇帝の元上級妃で威厳ある人物。現在は離宮に暮らしている。');
    const wikiParsed = parseWikipediaSpotlightSections(wikiLines.join('\n'), '');
    expect(wikiParsed.characters.length).toBe(11);
    expect(wikiParsed.characters[0].description?.endsWith('。')).toBe(true);
    expect(wikiParsed.characters[0].description?.endsWith('…')).toBe(false);

    // 2) AniList skips NOT_YET_RELEASED sequel with <30 votes and picks rated main series
    const aliParsed = parseAniListDeepDossierPayload({
      data: {
        Page: {
          media: [
            {
              id: 222,
              status: 'NOT_YET_RELEASED',
              averageScore: null,
              popularity: 1000,
              stats: {
                scoreDistribution: [{ score: 90, amount: 5 }],
                statusDistribution: [{ status: 'PLANNING', amount: 900 }],
              },
              characters: { edges: [] },
              staff: { edges: [] },
              relations: { edges: [] },
            },
            {
              id: 111,
              status: 'FINISHED',
              averageScore: 87,
              popularity: 350000,
              favourites: 29000,
              rankings: [
                { rank: 24, type: 'RATED', allTime: true, year: null, season: null },
                { rank: 2, type: 'RATED', allTime: false, year: 2023, season: 'FALL' },
              ],
              tags: [
                { name: 'Medicine', rank: 96, isMediaSpoiler: false, isGeneralSpoiler: false },
                { name: 'Female Protagonist', rank: 96, isMediaSpoiler: false, isGeneralSpoiler: false },
                { name: 'SecretSpoilerTag', rank: 99, isMediaSpoiler: true, isGeneralSpoiler: false },
                { name: 'UnmappedEnglishTag', rank: 90, isMediaSpoiler: false, isGeneralSpoiler: false },
              ],
              stats: {
                scoreDistribution: [
                  { score: 100, amount: 400 },
                  { score: 90, amount: 300 },
                  { score: 80, amount: 200 },
                  { score: 70, amount: 60 },
                  { score: 60, amount: 40 },
                ],
                statusDistribution: [
                  { status: 'COMPLETED', amount: 800 },
                  { status: 'CURRENT', amount: 150 },
                  { status: 'PAUSED', amount: 20 },
                  { status: 'DROPPED', amount: 30 },
                  { status: 'PLANNING', amount: 500 },
                ],
              },
              characters: {
                edges: [
                  {
                    role: 'SUPPORTING',
                    node: { name: { native: '阿多' } },
                    voiceActors: [{ name: { native: '甲斐田裕子' } }],
                  },
                ],
              },
              staff: { edges: [] },
              relations: { edges: [] },
            },
          ],
        },
      },
    });
    expect(aliParsed?.viewerReception?.averageScore).toBe(87);
    expect(aliParsed?.viewerReception?.scoredVotersCount).toBe(1000);
    expect(aliParsed?.viewerReception?.tier90To100Pct).toBe(70);
    expect(aliParsed?.viewerReception?.tier80sPct).toBe(20);
    expect(aliParsed?.viewerReception?.tier70sPct).toBe(6);
    expect(aliParsed?.viewerReception?.tier60OrBelowPct).toBe(4);
    expect(aliParsed?.viewerReception?.completionOrContinuePct).toBe(95);
    expect(aliParsed?.viewerReception?.dropRatePct).toBe(3);
    expect(aliParsed?.viewerReception?.viewerTags).toEqual([
      { label: '薬学・医療', agreementPct: 96 },
      { label: '女性主人公', agreementPct: 96 },
    ]);
    expect(aliParsed?.viewerReception?.notableRankings).toEqual([
      '歴代アニメ高評価 第24位',
      '2023年秋アニメ高評価 第2位',
    ]);

    // 3) Niconico reaction prefers official so* episodes and strips noise
    const nicoEps = parseNiconicoWorkReaction(
      {
        data: [
          { contentId: 'sm123', title: '薬屋のひとりごと MAD 反応集', viewCounter: 99999, commentCounter: 50000, likeCounter: 100 },
          { contentId: 'sm456', title: '薬屋のひとりごと 第4話 解説', viewCounter: 50000, commentCounter: 30000, likeCounter: 100 },
          { contentId: 'so42937238', title: '薬屋のひとりごと 第4話「恫喝」', viewCounter: 277534, commentCounter: 22329, likeCounter: 3362 },
          { contentId: 'so42997856', title: '薬屋のひとりごと 第6話「園遊会」', viewCounter: 305915, commentCounter: 22321, likeCounter: 3559 },
        ],
      },
      '薬屋のひとりごと',
      3,
    );
    expect(nicoEps).toHaveLength(2);
    expect(nicoEps[0].contentId).toBe('so42937238');
    expect(nicoEps[0].episodeLabel).toBe('第4話「恫喝」');
    expect(nicoEps[0].commentRatioPct).toBe(8);

    const merged = mergeSpotlightDossier(wikiParsed, aliParsed, '2026-12-27T00:00:00Z', nicoEps);
    expect(merged.characters[0].name).toBe('阿多');
    expect(merged.characters[0].description).toContain('皇帝の元上級妃');
    expect(merged.viewerReception?.niconicoTopEpisodes).toHaveLength(2);
  });

  it('extracts glossary, production notes, bibliography (no raw ISBN lines), same-franchise trailers, and fan recommendations', () => {
    const mainWiki = [
      '== 概要 ==',
      '2017年から『月刊ビッグガンガン』と『月刊サンデーGX』の2誌でコミカライズが並行連載されている。',
      '== 用語 ==',
      '=== 国家・地名 ===',
      '茘（リー）',
      '主人公たちが暮らす大陸中央部に存在する架空の中華風大国。皇族は華を名乗る。',
      '華央州（カオウシュウ）',
      '皇帝の住む都が置かれている茘の中心地にして中央の州。',
      '== 既刊一覧 ==',
      '日向夏『薬屋のひとりごと』ヒーロー文庫、既刊16巻（2025年5月30日現在）',
      '2014年9月30日第1刷発行、ISBN 978-4-07-298198-6',
    ].join('\n');
    const subWiki = [
      '=== 制作 ===',
      '==== 演出 ====',
      '監督とシリーズ構成は長沼範裕が兼任し、夕方の空の色だけでも天候や感情に合わせて約10色用意された。',
      '==== 企画 ====',
      '老若男女に視聴してもらうため彩度が高めに設計されている。',
      '=== 主題歌 ===',
      '「花になって」',
      '緑黄色社会によるオープニングテーマ。',
    ].join('\n');

    const wikiParsed = parseWikipediaSpotlightSections(mainWiki, subWiki);
    expect(wikiParsed.glossaryTerms).toHaveLength(2);
    expect(wikiParsed.glossaryTerms[0].term).toBe('茘');
    expect(wikiParsed.glossaryTerms[0].reading).toBe('リー');
    expect(wikiParsed.productionNotesRaw).toContain('夕方の空の色');
    expect(wikiParsed.productionNotesRaw).toContain('彩度が高め');
    expect(wikiParsed.sourceBibliographySummary).toContain('並行連載');
    expect(wikiParsed.sourceBibliographySummary).toContain('既刊16巻');
    expect(wikiParsed.sourceBibliographySummary).not.toContain('ISBN');

    const aliParsed = parseAniListDeepDossierPayload({
      data: {
        Page: {
          media: [
            {
              id: 161645,
              status: 'FINISHED',
              format: 'TV',
              seasonYear: 2023,
              title: { native: '薬屋のひとりごと' },
              trailer: { id: 'oyHqh8ue4zw', site: 'youtube' },
              recommendations: {
                nodes: [
                  { rating: 433, mediaRecommendation: { title: { native: '後宮の烏' }, averageScore: 73, seasonYear: 2022, format: 'TV', isAdult: false } },
                  { rating: 283, mediaRecommendation: { title: { native: '葬送のフリーレン' }, averageScore: 90, seasonYear: 2023, format: 'TV', isAdult: false } },
                  { rating: 999, mediaRecommendation: { title: { native: '成人向け除外' }, averageScore: 80, seasonYear: 2023, format: 'TV', isAdult: true } },
                ],
              },
              stats: { scoreDistribution: [{ score: 90, amount: 100 }], statusDistribution: [] },
              characters: { edges: [] },
              staff: { edges: [] },
              relations: { edges: [] },
            },
            {
              id: 200929,
              status: 'FINISHED',
              format: 'MOVIE',
              seasonYear: 2026,
              title: { native: '薬屋のひとりごと 亡妃の秘宝' },
              trailer: { id: '1riTxHHBTX4', site: 'youtube' },
              stats: { scoreDistribution: [], statusDistribution: [] },
              characters: { edges: [] },
              staff: { edges: [] },
              relations: { edges: [] },
            },
            {
              id: 999999,
              status: 'FINISHED',
              format: 'TV',
              seasonYear: 2026,
              title: { native: 'まったく無関係な別作品' },
              trailer: { id: 'zzzzzzzzzzz', site: 'youtube' },
              stats: { scoreDistribution: [], statusDistribution: [] },
              characters: { edges: [] },
              staff: { edges: [] },
              relations: { edges: [] },
            },
          ],
        },
      },
    });
    expect(aliParsed?.candidateTrailers?.map((t) => t.videoId)).toEqual([
      'oyHqh8ue4zw',
      '1riTxHHBTX4',
    ]);
    expect(aliParsed?.fanRecommendations).toHaveLength(2);
    expect(aliParsed?.fanRecommendations?.[0].title).toBe('後宮の烏');
    expect(aliParsed?.fanRecommendations?.[0].votes).toBe(433);

    const merged = mergeSpotlightDossier(
      wikiParsed,
      aliParsed,
      '2026-12-27T00:00:00Z',
      [],
      [{ videoId: 'oyHqh8ue4zw', title: '公式本PV', channelName: 'TOHO animation', seasonLabel: '薬屋のひとりごと' }],
    );
    expect(merged.officialVideos).toHaveLength(1);
    expect(merged.glossaryTerms).toHaveLength(2);
    expect(merged.fanRecommendations).toHaveLength(2);
  });

  it('resolves next AniList season and parses nextSeason works without image URLs', () => {
    const decNext = resolveNextAniListSeason(new Date('2026-12-27T00:00:00+09:00'));
    expect(decNext).toEqual({ season: 'WINTER', seasonYear: 2027, labelJa: '2027年冬' });

    const parsed = parseAniListNextSeasonPayload({
      data: {
        nextSeason: {
          media: [
            {
              id: 1,
              title: { native: 'マッシュル-MASHLE- 最終試験編' },
              popularity: 52411,
              favourites: 1200,
              format: 'TV',
              episodes: 12,
              source: 'MANGA',
              genres: ['Action', 'Comedy'],
              startDate: { year: 2027, month: 1, day: 10 },
              studios: { nodes: [{ name: 'A-1 Pictures' }] },
              trailer: { id: 'R67NmkIwhco', site: 'youtube' },
              externalLinks: [{ site: 'Official Site', url: 'https://mashle.pw/', type: 'INFO' }],
              coverImage: { large: 'https://s4.anilist.co/blocked.jpg' },
            },
            {
              id: 2,
              title: { native: 'Adult Entry' },
              popularity: 99999,
              isAdult: true,
            },
          ],
        },
      },
    });
    expect(parsed).toHaveLength(1);
    expect(parsed[0].startDateLabel).toBe('2027年1月10日〜');
    expect(parsed[0].studioName).toBe('A-1 Pictures');
    expect(parsed[0].sourceLabel).toBe('漫画原作');
    expect(parsed[0].trailerYoutubeId).toBe('R67NmkIwhco');
    expect(parsed[0].hasPrequel).toBe(true);
    expect(JSON.stringify(parsed)).not.toContain('s4.anilist.co');
  });

  it('matches breaking-news anime titles strictly and rejects unrelated false positives', () => {
    const kaguyaMatch = parseAniListNewsTopicMediaMatch(
      {
        data: {
          Page: {
            media: [
              {
                title: { native: '超かぐや姫！' },
                trailer: { id: 'XbIRhHAMByI', site: 'youtube' },
                externalLinks: [{ site: 'Official Site', url: 'https://www.cho-kaguyahime.com', type: 'INFO' }],
              },
            ],
          },
        },
      },
      '超かぐやメシ',
    );
    expect(kaguyaMatch?.matchedNativeTitle).toBe('超かぐや姫！');
    expect(kaguyaMatch?.trailerYoutubeId).toBe('XbIRhHAMByI');

    const badMatch = parseAniListNewsTopicMediaMatch(
      {
        data: {
          Page: {
            media: [
              {
                title: { native: 'るーにー・てゅーんずごっこ' },
                trailer: { id: 'hhhuBvugick', site: 'youtube' },
                externalLinks: [],
              },
            ],
          },
        },
      },
      'にこにこず',
    );
    expect(badMatch).toBeNull();

    const gundamFalseMatch = parseAniListNewsTopicMediaMatch(
      {
        data: {
          Page: {
            media: [
              {
                title: { native: '機動戦士ガンダム', romaji: 'Kidou Senshi Gundam' },
                trailer: { id: 'abc12345678', site: 'youtube' },
                externalLinks: [{ site: 'Official Site', url: 'https://www.gundam.info/', type: 'INFO' }],
              },
            ],
          },
        },
      },
      'ガンダムRG XARX-ZERO',
    );
    expect(gundamFalseMatch).toBeNull();
  });

  it('selectSpotlightDossierTargets prioritizes unposted Annict/AniList works and enforces batch/pool caps', () => {
    const freshIso = '2026-12-26T00:00:00.000Z';
    const profiles = [
      {
        title: '既公開フレッシュ作',
        dossier: {
          fetchedAt: freshIso,
          viewerReception: {
            averageScore: 80,
            scoredVotersCount: 100,
            favouritesCount: 10,
            popularityCount: 1000,
            tier90To100Pct: 30,
            tier80sPct: 40,
            tier70sPct: 20,
            tier60OrBelowPct: 10,
            activeViewersCount: 100,
            completedCount: 50,
            watchingCount: 40,
            planningCount: 20,
            droppedCount: 10,
            completionOrContinuePct: 90,
            dropRatePct: 10,
            viewerTags: [],
            notableRankings: [],
            niconicoTopEpisodes: [],
          },
          fanRecommendations: [],
          officialVideos: [],
          storyPremise: 'あらすじあり',
        },
      },
      { title: '既公開期限切れ作', dossier: { fetchedAt: '2026-11-01T00:00:00.000Z' } },
      { title: '未紹介Annict上位作', dossier: null },
      { title: '未紹介AniList上位作', dossier: null },
      { title: 'その他マイナー作', dossier: null },
    ];
    const result = selectSpotlightDossierTargets(profiles, {
      publishedSpotlightKeys: new Set(['既公開フレッシュ作', '既公開期限切れ作']),
      annictKeys: new Set(['未紹介annict上位作', '既公開期限切れ作']),
      anilistKeys: new Set(['未紹介anilist上位作']),
      nowMs: Date.parse('2026-12-27T00:00:00.000Z'),
      maxBatch: 2,
      maxPoolSize: 4,
    });
    expect(result.freshCount).toBe(1);
    expect(result.selected.map((p) => p.title)).toEqual(['既公開期限切れ作', '未紹介Annict上位作']);
    // Respect maxPoolSize cap
    const capped = selectSpotlightDossierTargets(profiles, {
      publishedSpotlightKeys: new Set(['既公開フレッシュ作']),
      annictKeys: new Set(['未紹介annict上位作']),
      anilistKeys: new Set(['未紹介anilist上位作']),
      nowMs: Date.parse('2026-12-27T00:00:00.000Z'),
      maxBatch: 5,
      maxPoolSize: 2,
    });
    expect(capped.selected).toHaveLength(1);
  });
});
