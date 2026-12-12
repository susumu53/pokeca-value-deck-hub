import { describe, expect, it } from 'vitest';
import {
  dedupeFeedItems,
  FEED_SOURCES,
  parseFeedXml,
} from '@/lib/feedParser';

describe('feedParser (multi-format RSS/RDF/Atom & filtering)', () => {
  const fixedNow = new Date('2026-12-06T12:00:00.000Z');

  it('parses RSS 2.0 items with CDATA, HTML entities, and pubDate', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel>
      <item>
        <title><![CDATA[【シティリーグ】2026/12/06 優勝 &amp; 入賞デッキまとめ]]></title>
        <link>https://pokekameshi.com/city-20261206/</link>
        <pubDate>Sun, 06 Dec 2026 09:00:00 +0900</pubDate>
        <category><![CDATA[優勝デッキまとめ]]></category>
        <description><![CDATA[<p>ドラパルトexとタケルライコexが上位入賞！</p>]]></description>
      </item>
    </channel></rss>`;

    const items = parseFeedXml(
      xml,
      {
        sourceId: 'pokekameshi',
        sourceName: 'ポケカ飯',
        sourceCategory: 'deck',
        maxItems: 5,
      },
      fixedNow,
    );

    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('【シティリーグ】2026/12/06 優勝 & 入賞デッキまとめ');
    expect(items[0].sourceCategory).toBe('deck');
    expect(items[0].category).toBe('優勝デッキまとめ');
    expect(items[0].summary).toContain('ドラパルトexとタケルライコexが上位入賞！');
    expect(items[0].publishedAt).toBe('2026-12-06T00:00:00.000Z');
  });

  it('parses RDF/RSS 1.0 items with dc:date and applies include/exclude keyword filters', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
    <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <item>
        <title>『ポケポケ』新パック追加イベント開催</title>
        <link>https://www.inside-games.jp/article/1.html</link>
        <dc:date>2026-12-06T10:00:00+09:00</dc:date>
        <dc:subject>スマホゲーム</dc:subject>
      </item>
      <item>
        <title>『ポケカ』30周年記念商品がポケセンオンラインで抽選販売</title>
        <link>https://www.inside-games.jp/article/2.html</link>
        <dc:date>2026-12-06T11:00:00+09:00</dc:date>
        <dc:subject>トレカ</dc:subject>
      </item>
      <item>
        <title>RPG新作のレビュー特集</title>
        <link>https://www.inside-games.jp/article/3.html</link>
        <dc:date>2026-12-06T11:30:00+09:00</dc:date>
      </item>
    </rdf:RDF>`;

    const items = parseFeedXml(
      xml,
      {
        sourceId: 'inside-games',
        sourceName: 'インサイド',
        sourceCategory: 'news',
        includeKeywords: ['ポケカ', 'ポケモンカード'],
        excludeKeywords: ['ポケポケ', 'pocket'],
      },
      fixedNow,
    );

    expect(items).toHaveLength(1);
    expect(items[0].link).toBe('https://www.inside-games.jp/article/2.html');
    expect(items[0].category).toBe('トレカ');
  });

  it('parses Shopify Atom 1.0 entries with alternate link and published timestamp', () => {
    const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <id>https://www.hareruya2.com/blogs/news/deckguide-hydrapple</id>
        <published>2026-12-04T18:57:49+09:00</published>
        <updated>2026-12-04T19:00:12+09:00</updated>
        <link rel="alternate" type="text/html" href="https://www.hareruya2.com/blogs/news/deckguide-hydrapple"/>
        <title>カミツオロチexデッキ 回し方＆テクニック</title>
        <summary type="html"><![CDATA[<p>草エネルギーがテーブルいっぱいに！</p>]]></summary>
      </entry>
    </feed>`;

    const items = parseFeedXml(
      atomXml,
      {
        sourceId: 'hareruya2',
        sourceName: '晴れる屋2',
        sourceCategory: 'shop',
      },
      fixedNow,
    );

    expect(items).toHaveLength(1);
    expect(items[0].link).toBe('https://www.hareruya2.com/blogs/news/deckguide-hydrapple');
    expect(items[0].title).toBe('カミツオロチexデッキ 回し方＆テクニック');
    expect(items[0].sourceCategory).toBe('shop');
    expect(items[0].summary).toContain('草エネルギーがテーブルいっぱいに！');
  });

  it('blocks compliance-forbidden titles, gambling spam, and overly old items', () => {
    const noteSource = FEED_SOURCES.find((s) => s.sourceId === 'note-pokeka')!;
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel>
      <item>
        <title>【12/6】コロガシ競艇予想 的中報告 ポケカ</title>
        <link>https://note.com/spam/n/1</link>
        <pubDate>Sun, 06 Dec 2026 09:00:00 +0900</pubDate>
      </item>
      <item>
        <title>ポケカ オンラインオリパで必ず儲かる方法</title>
        <link>https://note.com/spam/n/2</link>
        <pubDate>Sun, 06 Dec 2026 09:00:00 +0900</pubDate>
      </item>
      <item>
        <title>2025年の古いポケカ環境考察</title>
        <link>https://note.com/old/n/3</link>
        <pubDate>Sun, 01 Jun 2025 09:00:00 +0900</pubDate>
      </item>
      <item>
        <title>2027 シティリーグS2参戦レポート メガルカリオ環境</title>
        <link>https://note.com/legit/n/4</link>
        <pubDate>Sat, 05 Dec 2026 12:00:00 +0900</pubDate>
      </item>
    </channel></rss>`;

    const items = parseFeedXml(xml, noteSource, fixedNow);
    expect(items).toHaveLength(1);
    expect(items[0].link).toBe('https://note.com/legit/n/4');
  });

  it('deduplicates items by normalized URL (utm params / trailing slash) and normalized title', () => {
    const deduped = dedupeFeedItems([
      {
        sourceId: 's1',
        sourceName: 'A',
        sourceCategory: 'news',
        title: '【速報】新弾「ハドウシーカー」発売決定！',
        link: 'https://example.com/news/1/?utm_source=rss',
        publishedAt: '2026-12-06T09:00:00.000Z',
      },
      {
        sourceId: 's2',
        sourceName: 'B',
        sourceCategory: 'news',
        title: '【速報】新弾「ハドウシーカー」発売決定！',
        link: 'https://example.com/news/1',
        publishedAt: '2026-12-05T09:00:00.000Z',
      },
      {
        sourceId: 's3',
        sourceName: 'C',
        sourceCategory: 'news',
        title: '速報 新弾 ハドウシーカー 発売決定',
        link: 'https://other.example.com/copy',
        publishedAt: '2026-12-04T09:00:00.000Z',
      },
      {
        sourceId: 's4',
        sourceName: 'D',
        sourceCategory: 'official',
        title: 'チャンピオンズリーグ2027 開催情報',
        link: 'https://www.pokemon-card.com/info/cl2027',
        publishedAt: '2026-12-06T10:00:00.000Z',
      },
    ]);

    expect(deduped).toHaveLength(2);
    expect(deduped[0].sourceId).toBe('s4');
    expect(deduped[1].sourceId).toBe('s1');
  });
});
