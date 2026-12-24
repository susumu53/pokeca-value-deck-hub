import { describe, expect, it } from 'vitest';
import { EMPTY_AFFILIATE_CONFIG } from '@/blog/affiliate';
import { generateAnimeGameArticle, loadEmptyAnimeGameBundle, loadLiveAnimeGameBundle } from '@/blog/animeGameGenerator';
import { loadAffiliateConfig } from '@/blog/affiliate';
import { generateBlogArticle } from '@/blog/articleGenerator';
import { validateArticleCompliance } from '@/blog/compliance';
import { AnimeGameArticleType } from '@/blog/types';

const ALL_NEW_TYPES: AnimeGameArticleType[] = [
  'anime-work-spotlight',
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

  it('renders image-rich Steam capsules, Yahoo commerce gallery, Pokeca cards, and active affiliates while keeping ag-eyecatch-img first', async () => {
    const aff = loadAffiliateConfig();
    const baseBundle = loadLiveAnimeGameBundle(process.cwd(), aff);
    const enrichedBundle = {
      ...baseBundle,
      mediaCommerce: {
        fetchedAt: '2026-12-24T12:00:00Z',
        status: 'ok' as const,
        animeItems: [
          {
            id: 'anime-test-1',
            pillar: 'anime' as const,
            badge: '原作コミック',
            query: 'テストコミック',
            title: 'テスト人気アニメ原作コミック全巻セット',
            priceYen: 4980,
            shopName: 'テスト書店',
            imageUrl: 'https://item-shopping.c.yimg.jp/i/l/test_anime_comic',
            yahooUrl: 'https://store.shopping.yahoo.co.jp/test/anime1.html',
            amazonKeyword: '人気アニメ コミック',
          },
        ],
        gameItems: [
          {
            id: 'game-test-1',
            pillar: 'game' as const,
            badge: 'FPS・配信視聴',
            query: 'ゲーミングヘッドセット',
            title: 'テスト軽量ゲーミングヘッドセット',
            priceYen: 8900,
            shopName: 'テストPCショップ',
            imageUrl: 'https://item-shopping.c.yimg.jp/i/l/test_game_headset',
            yahooUrl: 'https://store.shopping.yahoo.co.jp/test/game1.html',
            amazonKeyword: 'ゲーミングヘッドセット',
          },
        ],
      },
    };

    const eyecatch = 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/f/6/f6760045.png';
    const banners = {
      animeRanking: 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/banner-anime.png',
      animeGoods: 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/banner-goods.png',
      gameRadar: 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/banner-game.png',
      buybackGuide: 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/banner-buyback.png',
    };

    const wrapup = await generateAnimeGameArticle({
      articleType: 'weekly-anime-game-wrapup',
      asOfDateJst: '2026-12-24',
      affiliateConfig: aff,
      bundle: enrichedBundle,
      eyecatchUrl: eyecatch,
      sectionBanners: banners,
      geminiOptions: { enableAi: false },
    });
    expect(validateArticleCompliance(wrapup).valid).toBe(true);
    const firstImg = wrapup.htmlBody.match(/<img\b[^>]*>/i);
    expect(firstImg?.[0]).toContain('ag-eyecatch-img');
    expect(wrapup.htmlBody).toContain('steamstatic.com');
    expect(wrapup.htmlBody).toContain('item-shopping.c.yimg.jp/i/l/test_anime_comic');
    expect(wrapup.htmlBody).toContain('item-shopping.c.yimg.jp/i/l/test_game_headset');
    expect(wrapup.htmlBody).toContain('data-affiliate-gallery="pokeca-highlights"');
    expect(wrapup.htmlBody).toContain('tag=blogseesaa090-22');
    expect(wrapup.htmlBody).toContain('ck.jp.ap.valuecommerce.com');
    expect(wrapup.htmlBody).toContain('px.a8.net');
    expect(Buffer.byteLength(wrapup.htmlBody, 'utf8')).toBeLessThan(145000);

    const gamePopular = await generateAnimeGameArticle({
      articleType: 'game-streamer-popular',
      asOfDateJst: '2026-12-24',
      affiliateConfig: aff,
      bundle: enrichedBundle,
      eyecatchUrl: eyecatch,
      sectionBanners: banners,
      geminiOptions: { enableAi: false },
    });
    expect(validateArticleCompliance(gamePopular).valid).toBe(true);
    expect(gamePopular.htmlBody).toContain('steamstatic.com');
    expect(gamePopular.htmlBody).toContain('data-affiliate-gallery="yahoo-commerce"');
    expect(gamePopular.htmlBody).toContain('data-affiliate-box="media-buyback"');
    expect(gamePopular.htmlBody).toContain('tag=blogseesaa090-22');
    expect(gamePopular.htmlBody).toContain('px.a8.net');
  });

  it('makes anime-morning-digest 100% original (zero third-party news links) with affiliates on rankings, spotlights, and broadcast table', async () => {
    const aff = loadAffiliateConfig();
    const morning = await generateBlogArticle({
      articleType: 'anime-morning-digest',
      asOfDateJst: '2026-12-24',
      affiliateConfig: aff,
      geminiOptions: { enableAi: false },
    });

    expect(morning.compliance.valid).toBe(true);
    // Zero third-party news-site links
    expect(morning.htmlBody).not.toContain('animeanime.jp');
    expect(morning.htmlBody).not.toContain('natalie.mu');
    expect(morning.htmlBody).not.toContain('gigazine.net');
    expect(morning.htmlBody).not.toContain('news.google.com');
    // Zero official external links in morning ranking cards
    expect(morning.htmlBody).not.toContain('公式サイトへ →');
    // Original visual feature cards & embedded official PV videos (no ranking table)
    expect(morning.htmlBody).toContain('data-anime-feature-card="1"');
    expect(morning.htmlBody).toContain('data-video-embed="youtube"');
    expect(morning.htmlBody).not.toContain('独自アニメ総合ランキング TOP10');
    expect(morning.htmlBody).not.toMatch(/179\d{7}/);
    // Affiliates present on feature cards and schedule table
    expect((morning.htmlBody.match(/tag=blogseesaa090-22/g) ?? []).length).toBeGreaterThanOrEqual(15);
    expect((morning.htmlBody.match(/ck\.jp\.ap\.valuecommerce\.com/g) ?? []).length).toBeGreaterThanOrEqual(15);
    expect(Buffer.byteLength(morning.htmlBody, 'utf8')).toBeLessThan(145000);

    // Ranking & Netflix/Niconico tables also carry affiliate buttons
    const ranking = await generateBlogArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-24',
      affiliateConfig: aff,
      geminiOptions: { enableAi: false },
    });
    expect(ranking.compliance.valid).toBe(true);
    expect(ranking.htmlBody).toContain('関連商品(PR)');
    expect((ranking.htmlBody.match(/tag=blogseesaa090-22/g) ?? []).length).toBeGreaterThanOrEqual(18);
  });

  it('generates individual anime-work-spotlight articles with rotation, official videos, per-anime gallery, and rejects untrusted iframes', async () => {
    const aff = loadAffiliateConfig();
    const first = await generateBlogArticle({
      articleType: 'anime-work-spotlight',
      asOfDateJst: '2026-12-24',
      affiliateConfig: aff,
      geminiOptions: { enableAi: false },
      history: { records: [] },
    });
    expect(first.compliance.valid).toBe(true);
    expect(first.title).toContain('【アニメ紹介】');
    expect(first.targetAnimeKey).toBeTruthy();
    expect(first.htmlBody).toContain('data-anime-feature-card="1"');
    expect(first.htmlBody).toMatch(/<iframe[^>]+src="https:\/\/(www\.youtube\.com\/embed\/|embed\.nicovideo\.jp\/watch\/)/);
    expect(first.htmlBody).not.toContain('独自アニメ総合ランキング TOP10');
    expect(first.htmlBody).not.toContain('animeanime.jp');
    expect(first.htmlBody).toContain('tag=blogseesaa090-22');
    expect(first.htmlBody).toContain('ck.jp.ap.valuecommerce.com');

    // Second run rotates to a DIFFERENT anime when first is in publish history
    const second = await generateBlogArticle({
      articleType: 'anime-work-spotlight',
      asOfDateJst: '2026-12-25',
      affiliateConfig: aff,
      geminiOptions: { enableAi: false },
      history: {
        records: [
          {
            publishedAt: '2026-12-24T12:00:00Z',
            asOfDateJst: '2026-12-24',
            articleType: 'anime-work-spotlight',
            dedupeKey: first.dedupeKey,
            title: first.title,
            categoryName: first.categoryName,
            postId: '99999999',
            postUrl: 'https://pokmon.doorblog.jp/archives/99999999.html',
            publishMode: 'publish',
            targetAnimeKey: first.targetAnimeKey,
          },
        ],
      },
    });
    expect(second.compliance.valid).toBe(true);
    expect(second.targetAnimeKey).not.toBe(first.targetAnimeKey);
    expect(second.dedupeKey).not.toBe(first.dedupeKey);

    // Compliance rejects untrusted iframe hosts
    const badIframeCheck = validateArticleCompliance({
      title: 'テスト記事タイトル検証用',
      categoryName: 'アニメ話題・トレンド',
      domain: 'anime',
      htmlBody:
        '<div data-compliance="pr-disclosure"></div><iframe src="https://evil.example.com/embed"></iframe><div data-compliance="media-disclaimer"></div>',
    });
    expect(badIframeCheck.valid).toBe(false);
    expect(badIframeCheck.errors.some((e) => e.includes('iframe'))).toBe(true);
  });
});
