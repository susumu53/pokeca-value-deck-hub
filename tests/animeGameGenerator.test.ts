import { describe, expect, it } from 'vitest';
import { EMPTY_AFFILIATE_CONFIG } from '@/blog/affiliate';
import { generateAnimeGameArticle, loadEmptyAnimeGameBundle } from '@/blog/animeGameGenerator';
import { generateBlogArticle } from '@/blog/articleGenerator';
import { validateArticleCompliance } from '@/blog/compliance';
import { AnimeGameArticleType } from '@/blog/types';

const ALL_NEW_TYPES: AnimeGameArticleType[] = [
  'anime-morning-digest',
  'anime-composite-ranking',
  'anime-vod-broadcast-guide',
  'upcoming-anime-watchlist',
  'anime-niconico-netflix-trend',
  'game-streamer-popular',
  'game-hidden-gems-and-sales',
  'game-want-to-play-radar',
  'game-streamer-buzz-digest',
  'weekly-anime-game-wrapup',
];

describe('animeGameGenerator and integrated routing', () => {
  it('generates all 10 anime/game/cross articles with valid compliance using live snapshots', async () => {
    for (const articleType of ALL_NEW_TYPES) {
      const article = await generateBlogArticle({
        articleType,
        asOfDateJst: '2026-12-24',
        geminiOptions: { enableAi: false },
      });
      expect(
        article.compliance.valid,
        `${articleType} failed: ${article.compliance.errors.join('; ')}`,
      ).toBe(true);
      expect(article.htmlBody).toContain('data-compliance="pr-disclosure"');
      expect(article.htmlBody).toContain('data-compliance="media-disclaimer"');
      expect(article.htmlBody).not.toContain('<script');
      expect(article.htmlBody).not.toContain('cdn.annict.com');
      expect(article.generatedBy).toBe('rule-based');
      if (article.htmlBody.includes('data-youtube-items="1"')) {
        expect(article.htmlBody).toContain('data-youtube-section="standalone"');
      }
      // Production config has no active VOD or Rakuten affiliate IDs — must not emit un-monetized links
      expect(article.htmlBody).not.toContain('https://video.unext.jp/');
      expect(article.htmlBody).not.toContain('https://animestore.docomo.ne.jp/');
      expect(article.htmlBody).not.toContain('https://tv.dmm.com/vod/');
      expect(article.htmlBody).not.toContain('https://www.amazon.co.jp/Prime-Video/');
      expect(article.htmlBody).not.toContain('search.rakuten.co.jp');
    }

    // When a single VOD affiliate URL IS configured, only that active VOD is rendered
    const withOneVod = await generateBlogArticle({
      articleType: 'anime-vod-broadcast-guide',
      asOfDateJst: '2026-12-24',
      affiliateConfig: {
        ...EMPTY_AFFILIATE_CONFIG,
        vod: {
          dmmTvUrl: 'https://example.com/aff/dmmtv',
          uNextUrl: '',
          dAnimeUrl: '',
          primeVideoUrl: '',
        },
      },
      geminiOptions: { enableAi: false },
    });
    expect(withOneVod.htmlBody).toContain('https://example.com/aff/dmmtv');
    expect(withOneVod.htmlBody).not.toContain('https://video.unext.jp/');
    expect(withOneVod.htmlBody).not.toContain('https://animestore.docomo.ne.jp/');
  });

  it('handles completely empty snapshots gracefully without crashing', async () => {
    const emptyBundle = loadEmptyAnimeGameBundle('2026-12-24T00:00:00Z');
    for (const articleType of ALL_NEW_TYPES) {
      const draft = await generateAnimeGameArticle({
        articleType,
        asOfDateJst: '2026-12-24',
        affiliateConfig: EMPTY_AFFILIATE_CONFIG,
        geminiOptions: { enableAi: false },
        bundle: emptyBundle,
      });
      const compliance = validateArticleCompliance(draft);
      expect(compliance.valid, `${articleType} empty failed: ${compliance.errors.join('; ')}`).toBe(true);
    }
  });

  it('dispatches integrated pokeca wrapper types and morning/evening auto slots cleanly', async () => {
    const morning = await generateBlogArticle({
      articleType: 'auto',
      slot: 'morning',
      asOfDateJst: '2026-12-22', // Tuesday => anime-composite-ranking
      geminiOptions: { enableAi: false },
    });
    expect(morning.articleType).toBe('anime-composite-ranking');
    expect(morning.slot).toBe('morning');
    expect(morning.compliance.valid).toBe(true);

    const eveningGame = await generateBlogArticle({
      articleType: 'auto',
      slot: 'evening',
      asOfDateJst: '2026-12-21', // Monday => game-streamer-popular
      geminiOptions: { enableAi: false },
    });
    expect(eveningGame.articleType).toBe('game-streamer-popular');
    expect(eveningGame.slot).toBe('evening');
    expect(eveningGame.compliance.valid).toBe(true);

    const marketWrapper = await generateBlogArticle({
      articleType: 'game-pokeca-market',
      asOfDateJst: '2026-12-23',
      geminiOptions: { enableAi: false },
    });
    expect(marketWrapper.slot).toBe('evening');
    expect(marketWrapper.domain).toBe('pokeca');
    expect(marketWrapper.categoryName).toBe('ポケモン');
    expect(marketWrapper.compliance.valid).toBe(true);
    expect(marketWrapper.dedupeKey).toContain('2026-12-23:evening:');

    const deckWrapper = await generateBlogArticle({
      articleType: 'game-pokeca-deck',
      asOfDateJst: '2026-12-27',
      geminiOptions: { enableAi: false },
    });
    expect(deckWrapper.slot).toBe('evening');
    expect(deckWrapper.domain).toBe('pokeca');
    expect(deckWrapper.categoryName).toBe('ポケモン');
    expect(deckWrapper.compliance.valid).toBe(true);
  });

  it('renders eyecatchUrl as the very first <img> before any ValueCommerce beacon and rejects forbidden URLs', async () => {
    const thumbUrl = 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/anime-test.png';
    const withThumb = await generateBlogArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-24',
      eyecatchUrl: thumbUrl,
      affiliateConfig: {
        ...EMPTY_AFFILIATE_CONFIG,
        valueCommerceSid: '3791170',
        valueCommercePid: '999999999',
      },
      geminiOptions: { enableAi: false },
    });

    expect(withThumb.compliance.valid).toBe(true);
    const firstImgMatch = withThumb.htmlBody.match(/<img\b[^>]*>/i);
    expect(firstImgMatch).not.toBeNull();
    expect(firstImgMatch![0]).toContain('ag-eyecatch-img');
    expect(firstImgMatch![0]).toContain(`src="${thumbUrl}"`);
    expect(withThumb.htmlBody.indexOf(thumbUrl)).toBeLessThan(
      withThumb.htmlBody.indexOf('valuecommerce.com/servlet/gifbanner'),
    );

    const withoutThumb = await generateBlogArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-24',
      eyecatchUrl: null,
      geminiOptions: { enableAi: false },
    });
    expect(withoutThumb.compliance.valid).toBe(true);
    expect(withoutThumb.htmlBody).not.toContain('ag-eyecatch-img');

    const withForbiddenThumb = await generateBlogArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-24',
      eyecatchUrl: 'https://cdn.annict.com/works/999.jpg',
      geminiOptions: { enableAi: false },
    });
    expect(withForbiddenThumb.compliance.valid).toBe(false);
  });
});
