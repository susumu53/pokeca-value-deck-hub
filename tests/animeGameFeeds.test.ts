import { describe, expect, it } from 'vitest';
import {
  ANIME_GAME_FEED_SOURCES,
  classifyAndDedupeAnimeGameItems,
  parseAnimeGameFeedXml,
} from '@/lib/animeGameFeeds';

describe('animeGameFeeds', () => {
  it('registers verified anime, game, and filtered mixed sources', () => {
    const animeSources = ANIME_GAME_FEED_SOURCES.filter((s) => s.sourceCategory === 'anime');
    const gameSources = ANIME_GAME_FEED_SOURCES.filter((s) => s.sourceCategory === 'game');
    const mixedSources = ANIME_GAME_FEED_SOURCES.filter((s) => s.sourceCategory === 'mixed');

    expect(animeSources.length).toBeGreaterThanOrEqual(4);
    expect(gameSources.length).toBeGreaterThanOrEqual(5);
    expect(mixedSources.length).toBeGreaterThanOrEqual(1);
    for (const s of ANIME_GAME_FEED_SOURCES) {
      expect(s.url).toMatch(/^https:\/\//);
    }
  });

  it('parses RSS 2.0, RDF, and Atom while filtering GIGAZINE by keywords and capping summary', () => {
    const longBody = 'あ'.repeat(240);
    const gigazineXml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0"><channel>
        <item>
          <title>新作Steamゲームが体験版公開で大注目</title>
          <link>https://gigazine.net/news/20261224-steam-demo/</link>
          <pubDate>Thu, 24 Dec 2026 08:00:00 +0900</pubDate>
          <description>${longBody}</description>
        </item>
        <item>
          <title>今日の天気と食材価格メモ</title>
          <link>https://gigazine.net/news/20261224-weather/</link>
          <pubDate>Thu, 24 Dec 2026 08:05:00 +0900</pubDate>
          <description>特にエンタメとは関係ない記事です。</description>
        </item>
      </channel></rss>`;

    const gigazineSrc = ANIME_GAME_FEED_SOURCES.find((s) => s.sourceId === 'gigazine-mixed')!;
    const parsed = parseAnimeGameFeedXml(gigazineXml, gigazineSrc, new Date('2026-12-24T12:00:00+09:00'));

    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toContain('Steam');
    expect((parsed[0].summary ?? '').length).toBeLessThanOrEqual(140);

    const atomXml = `<?xml version="1.0" encoding="utf-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <title>TVアニメ新作第2期の放送日決定</title>
          <link rel="alternate" href="https://natalie.mu/comic/news/999999" />
          <published>2026-12-24T09:00:00+09:00</published>
          <summary>第2期アニメのキービジュアルと放送情報が解禁されました。</summary>
        </entry>
      </feed>`;
    const natalieSrc = ANIME_GAME_FEED_SOURCES.find((s) => s.sourceId === 'comic-natalie')!;
    const atomParsed = parseAnimeGameFeedXml(atomXml, natalieSrc, new Date('2026-12-24T12:00:00+09:00'));
    expect(atomParsed).toHaveLength(1);
    expect(atomParsed[0].link).toBe('https://natalie.mu/comic/news/999999');
  });

  it('routes mixed items into animeItems / gameItems and removes duplicates', () => {
    const grouped = classifyAndDedupeAnimeGameItems([
      {
        sourceId: 'animeanime',
        sourceName: 'アニメ！アニメ！',
        sourceCategory: 'anime',
        title: '今期アニメランキング話題作特集',
        link: 'https://example.com/anime/1?utm_source=rss',
        publishedAt: '2026-12-24T09:00:00.000Z',
      },
      {
        sourceId: 'gnews-anime',
        sourceName: 'Googleニュース',
        sourceCategory: 'anime',
        title: '今期アニメランキング話題作特集',
        link: 'https://example.com/anime/1',
        publishedAt: '2026-12-24T08:00:00.000Z',
      },
      {
        sourceId: 'gigazine-mixed',
        sourceName: 'GIGAZINE',
        sourceCategory: 'mixed',
        title: 'Steamインディー新作ゲームが高評価で話題',
        link: 'https://example.com/game/1',
        publishedAt: '2026-12-24T09:30:00.000Z',
      },
      {
        sourceId: 'gigazine-mixed',
        sourceName: 'GIGAZINE',
        sourceCategory: 'mixed',
        title: '人気声優が語る春アニメの見どころ',
        link: 'https://example.com/anime/2',
        publishedAt: '2026-12-24T09:40:00.000Z',
      },
    ]);

    expect(grouped.animeItems.map((i) => i.link)).toEqual([
      'https://example.com/anime/2',
      'https://example.com/anime/1?utm_source=rss',
    ]);
    expect(grouped.gameItems.map((i) => i.link)).toEqual(['https://example.com/game/1']);
  });
});
