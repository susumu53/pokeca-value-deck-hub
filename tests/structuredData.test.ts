import { describe, expect, it } from 'vitest';
import {
  renderTwitchGameTable,
  renderYoutubeStandaloneSection,
} from '@/blog/animeGameTemplates';
import {
  renderFaqMicrodataSection,
  wrapWithArticleMicrodata,
} from '@/blog/structuredData';

describe('structuredData and streamer display enhancements', () => {
  it('wraps body HTML with valid Schema.org Article microdata and zero script tags', () => {
    const html = wrapWithArticleMicrodata({
      headline: '今期アニメ "おすすめ" TOP20 <2026>',
      datePublished: '2026-12-27',
      articleSection: '今期アニメランキング',
      description: 'あ'.repeat(200),
      imageUrl: 'https://livedoor.blogimg.jp/test/imgs/a/b/sample.jpg',
      bodyHtml: '<p>本文テスト</p>',
    });

    expect(html).toContain('itemscope itemtype="https://schema.org/Article"');
    expect(html).toContain('itemprop="headline" content="今期アニメ &quot;おすすめ&quot; TOP20 &lt;2026&gt;"');
    expect(html).toContain('itemprop="datePublished" content="2026-12-27"');
    expect(html).toContain('itemprop="articleSection" content="今期アニメランキング"');
    expect(html).toContain('itemprop="image" content="https://livedoor.blogimg.jp/test/imgs/a/b/sample.jpg"');
    expect(html).toContain('itemprop="articleBody"><p>本文テスト</p></div>');
    expect(html).not.toMatch(/<script/i);
  });

  it('renders FAQPage microdata and returns empty string when items are empty', () => {
    expect(renderFaqMicrodataSection([])).toBe('');

    const faqHtml = renderFaqMicrodataSection([
      { question: 'どこで見れますか？', answer: '公式サイトや配信サービスで確認できます。' },
    ]);
    expect(faqHtml).toContain('itemscope itemtype="https://schema.org/FAQPage"');
    expect(faqHtml).toContain('itemtype="https://schema.org/Question"');
    expect(faqHtml).toContain('itemtype="https://schema.org/Answer"');
    expect(faqHtml).toContain('Q. どこで見れますか？');
    expect(faqHtml).not.toMatch(/<script/i);
  });

  it('renders YouTube live/view badges when enriched and avoids CCU jargon in Twitch table', () => {
    const ytHtml = renderYoutubeStandaloneSection([
      {
        videoId: 'aaaaaaaaaaa',
        title: 'ライブテスト配信',
        url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa',
        channelId: 'UC1',
        channelName: 'テストch',
        publishedAt: '2026-12-27T00:00:00Z',
        fetchedAt: '2026-12-27T01:00:00Z',
        matchedGame: null,
        concurrentViewers: 12500,
        viewCount: 50000,
      },
      {
        videoId: 'bbbbbbbbbbb',
        title: 'アーカイブテスト動画',
        url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb',
        channelId: 'UC2',
        channelName: 'テストch2',
        publishedAt: '2026-12-26T00:00:00Z',
        fetchedAt: '2026-12-27T01:00:00Z',
        matchedGame: null,
        viewCount: 34200,
      },
    ]);
    expect(ytHtml).toContain('data-youtube-section="standalone"');
    expect(ytHtml).toContain('🔴 LIVE 1.3万人視聴');
    expect(ytHtml).toContain('👁 3.4万再生');

    const twitchHtml = renderTwitchGameTable([
      {
        gameId: '1',
        gameName: 'VALORANT',
        channelCount: 25,
        totalViewers: 42000,
        medianViewers: 800,
        maxSingleChannelShare: 0.22,
        continuityDays7d: 7,
      },
    ]);
    expect(twitchHtml).toContain('1枠あたり視聴目安');
    expect(twitchHtml).toContain('合計視聴者数');
    expect(twitchHtml).not.toContain('中央値CCU');
    expect(twitchHtml).not.toContain('総CCU');
  });
});
