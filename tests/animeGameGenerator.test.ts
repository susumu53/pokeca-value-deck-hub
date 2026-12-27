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
      // NEVER embed Niconico so... videos (often expired to paid)
      expect(article.htmlBody).not.toContain('embed.nicovideo.jp/watch/so');
      // Strip developer/internal jargon from reader-facing body (outside media-disclaimer)
      const bodyWithoutDisclaimer = article.htmlBody.split('data-compliance="media-disclaimer"')[0] ?? article.htmlBody;
      expect(bodyWithoutDisclaimer).not.toContain('appreviewhistogram');
      expect(bodyWithoutDisclaimer).not.toContain('有効データ源');
      expect(bodyWithoutDisclaimer).not.toContain('有効ソース:');
      if (article.domain === 'anime') {
        expect(article.htmlBody).not.toContain('AnyMart');
        expect(article.htmlBody).not.toContain('HONEY TRAP');
        expect(article.htmlBody).not.toContain('声優と夜あそび');
        expect(article.htmlBody).not.toContain('聖地巡礼');
        expect(article.htmlBody).not.toContain('skv8M_usx5Q'); // 無関係なこち亀の発見動画
      }
      if (articleType === 'game-streamer-popular' || articleType === 'game-hidden-gems-and-sales') {
        expect(article.htmlBody).toContain('data-editorial-review="1"');
      }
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
    expect(gamePopular.htmlBody).toContain('data-ranking-tier="top3"');
    expect(gamePopular.htmlBody).toContain('data-ranking-tier="sub"');
    expect(gamePopular.htmlBody).toContain('px.a8.net');
    expect(gamePopular.htmlBody).not.toContain('ag-section-banner');
    expect(gamePopular.htmlBody).not.toContain('30秒でわかる');
    expect(gamePopular.htmlBody).not.toContain('この記事のもくじ');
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
    // Zero official external links in morning news cards
    expect(morning.htmlBody).not.toContain('公式サイトへ →');
    // Rebuilt weekend news digest + distinct official PVs + next-season expectation TOP 10
    expect(morning.htmlBody).toContain('data-anime-news-digest="1"');
    expect(morning.htmlBody).toContain('data-anime-new-pvs="1"');
    expect(morning.htmlBody).toContain('data-anime-next-season="1"');
    expect(morning.htmlBody).toContain('data-video-embed="youtube"');
    const newsBlockHtml =
      morning.htmlBody.split('data-anime-news-digest="1"')[1]?.split('</section>')[0] ?? '';
    expect(newsBlockHtml).not.toContain('Prime Videoで関連作を探す');
    const nextBlockHtml =
      morning.htmlBody.split('data-anime-next-season="1"')[1]?.split('</section>')[0] ?? '';
    expect(nextBlockHtml).not.toContain('3rd%20season');
    expect(nextBlockHtml).not.toContain('%E4%B8%89%E9%AD%94%E5%AF%BE%E4%BA%89');
    expect(morning.htmlBody).not.toContain('30秒でわかる');
    expect(morning.htmlBody).not.toContain('この記事のもくじ');
    expect(morning.htmlBody).not.toContain('ag-section-banner');
    expect(morning.htmlBody).not.toContain('独自アニメ総合ランキング TOP10');
    expect(morning.htmlBody).not.toMatch(/179\d{7}/);
    // Affiliates present on news and next-season cards
    expect((morning.htmlBody.match(/tag=blogseesaa090-22/g) ?? []).length).toBeGreaterThanOrEqual(8);
    expect((morning.htmlBody.match(/ck\.jp\.ap\.valuecommerce\.com/g) ?? []).length).toBeGreaterThanOrEqual(8);
    expect(Buffer.byteLength(morning.htmlBody, 'utf8')).toBeLessThan(130000);

    // Ranking articles use clean 5-block showcase layout (TOP3 + 4–10 list, no clutter banners)
    const ranking = await generateBlogArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-24',
      affiliateConfig: aff,
      geminiOptions: { enableAi: false },
    });
    expect(ranking.compliance.valid).toBe(true);
    expect(ranking.htmlBody).toContain('data-ranking-methodology="1"');
    expect(ranking.htmlBody).toContain('data-ranking-evidence-table="1"');
    expect(ranking.htmlBody).toContain('i=instant-video');
    expect(ranking.htmlBody).toContain('Prime Video');
    expect(ranking.htmlBody).toContain('data-ranking-tier="top3"');
    expect(ranking.htmlBody).toContain('data-ranking-tier="sub"');
    expect(ranking.htmlBody).toContain('data-editorial-review="1"');
    expect(ranking.htmlBody).not.toContain('30秒でわかる');
    expect(ranking.htmlBody).not.toContain('この記事のもくじ');
    expect(ranking.htmlBody).not.toContain('ag-section-banner');
    expect((ranking.htmlBody.match(/tag=blogseesaa090-22/g) ?? []).length).toBeGreaterThanOrEqual(6);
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
    expect(first.htmlBody).toMatch(/<iframe[^>]+src="https:\/\/www\.youtube\.com\/embed\//);
    expect(first.htmlBody).not.toContain('embed.nicovideo.jp/watch/so');
    expect(first.htmlBody).toContain('無料視聴OK・公式YouTube');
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

  it('hides internal env var names, renders related articles, and deduplicates eyecatch/hero banners', async () => {
    const ranking = await generateBlogArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-24',
      eyecatchUrl: 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/a/b/test-eyecatch.jpg',
      geminiOptions: { enableAi: false },
    });
    expect(ranking.htmlBody).not.toContain('ANNICT_ACCESS_TOKEN');
    expect(ranking.htmlBody).not.toContain('相場・流動性');
    expect(ranking.htmlBody).toContain('data-internal-links="related-articles"');
    expect(ranking.htmlBody).toContain('https://schema.org/Article');
    expect(ranking.htmlBody).toContain('https://schema.org/ItemList');
    expect(ranking.htmlBody).toContain('https://schema.org/FAQPage');
    expect(ranking.htmlBody).toContain('ag-eyecatch-img');
    expect(ranking.htmlBody.indexOf('ag-eyecatch-img')).toBeLessThan(
      ranking.htmlBody.indexOf('data-internal-links="related-articles"'),
    );
    expect(ranking.compliance.valid).toBe(true);

    const popular = await generateBlogArticle({
      articleType: 'game-streamer-popular',
      asOfDateJst: '2026-12-24',
      geminiOptions: { enableAi: false },
    });
    expect(popular.compliance.valid).toBe(true);
    expect(popular.htmlBody).toContain('https://schema.org/Article');
    expect(popular.htmlBody).toContain('https://schema.org/ItemList');
    expect(popular.htmlBody).toContain('https://schema.org/FAQPage');
    expect(popular.htmlBody).toContain('data-collapsible-video="youtube"');
    expect(popular.htmlBody).not.toContain('TWITCH_CLIENT_ID');
    expect(popular.htmlBody).not.toContain('TWITCH_CLIENT_SECRET');
    expect(popular.htmlBody).not.toContain('Twitch連携');
    expect(popular.htmlBody).not.toContain('Wallpaper Engine');
    expect(popular.htmlBody).toContain('data-internal-links="related-articles"');

    const gems = await generateBlogArticle({
      articleType: 'game-hidden-gems-and-sales',
      asOfDateJst: '2026-12-24',
      geminiOptions: { enableAi: false },
    });
    expect(gems.compliance.valid).toBe(true);
    expect(gems.htmlBody).toContain('data-game-gems-showcase="1"');
    expect(gems.htmlBody).toContain('data-game-sales-showcase="1"');
    expect(gems.htmlBody).not.toContain('30秒でわかる');
    expect(gems.htmlBody).not.toContain('この記事のもくじ');
    expect(gems.htmlBody).not.toContain('ag-section-banner');
    expect(gems.htmlBody).not.toContain('候補 0 作');
    expect(gems.htmlBody).not.toContain('Wallpaper Engine');
    expect(gems.htmlBody).toContain('data-internal-links="related-articles"');
    expect(Buffer.byteLength(gems.htmlBody, 'utf8')).toBeLessThan(130000);

    const radar = await generateBlogArticle({
      articleType: 'game-want-to-play-radar',
      asOfDateJst: '2026-12-24',
      geminiOptions: { enableAi: false },
    });
    expect(radar.compliance.valid).toBe(true);
    expect(radar.htmlBody).toContain('data-game-radar-showcase="1"');
    expect(radar.htmlBody).not.toContain('30秒でわかる');
    expect(radar.htmlBody).not.toContain('この記事のもくじ');
    expect(radar.htmlBody).not.toContain('ag-section-banner');
    expect(radar.htmlBody).not.toContain('【コスプレ】');
    expect(radar.htmlBody).not.toContain('Kindle版');
    expect(Buffer.byteLength(radar.htmlBody, 'utf8')).toBeLessThan(130000);

    const buzz = await generateBlogArticle({
      articleType: 'game-streamer-buzz-digest',
      asOfDateJst: '2026-12-24',
      geminiOptions: { enableAi: false },
    });
    expect(buzz.compliance.valid).toBe(true);
    expect(buzz.htmlBody).toContain('data-youtube-section="standalone"');
    expect(buzz.htmlBody).toContain('data-collapsible-video="youtube"');
    expect(buzz.htmlBody).not.toContain('有馬記念');
    expect(buzz.htmlBody).not.toContain('替え歌ランキング');
    expect(buzz.htmlBody).not.toContain('30秒でわかる');
    expect(buzz.htmlBody).not.toContain('この記事のもくじ');
    expect(buzz.htmlBody).not.toContain('ag-section-banner');
    expect(Buffer.byteLength(buzz.htmlBody, 'utf8')).toBeLessThan(130000);

    const wrap = await generateBlogArticle({
      articleType: 'weekly-anime-game-wrapup',
      asOfDateJst: '2026-12-24',
      geminiOptions: { enableAi: false },
    });
    expect(wrap.compliance.valid).toBe(true);
    expect(wrap.htmlBody).toContain('data-wrapup-anime="1"');
    expect(wrap.htmlBody).toContain('data-wrapup-game="1"');
    expect(wrap.htmlBody).toContain('data-collapsible-video="youtube"');
    expect(wrap.htmlBody).not.toContain('30秒でわかる');
    expect(wrap.htmlBody).not.toContain('この記事のもくじ');
    expect(wrap.htmlBody).not.toContain('ag-section-banner');
    expect(Buffer.byteLength(wrap.htmlBody, 'utf8')).toBeLessThan(130000);
  });

  it('uses real work metadata, removes boilerplate/unrelated products, and summarizes English game descriptions in Japanese', async () => {
    const aff = loadAffiliateConfig();
    const baseBundle = loadLiveAnimeGameBundle(process.cwd(), aff);
    const enrichedBundle = {
      ...baseBundle,
      animeSources: {
        ...baseBundle.animeSources,
        workProfiles: {
          薬屋のひとりごと: {
            workKey: '薬屋のひとりごと',
            title: '薬屋のひとりごと',
            jaSummary: '日向夏による日本のライトノベル。後宮を舞台に毒と薬に執着する少女・猫猫が難事件を解く。',
            genres: ['歴史', 'ミステリー', '推理'],
            episodeCount: 24,
            status: 'finished',
            subtype: 'TV',
            averageRating: 85.2,
            fetchedAt: '2026-12-25T00:00:00Z',
          },
        },
      },
      mediaCommerce: {
        fetchedAt: '2026-12-25T00:00:00Z',
        status: 'ok' as const,
        animeItems: [
          {
            id: 'unrelated-rezero',
            pillar: 'anime' as const,
            badge: '放送中・原作',
            query: 'リゼロ コミック',
            title: '新品 / ライトノベル / リゼロ Re:ゼロから始める異世界生活 (全47冊)',
            priceYen: 38456,
            shopName: 'テスト書店',
            imageUrl: 'https://item-shopping.c.yimg.jp/i/l/unrelated_rezero',
            yahooUrl: 'https://store.shopping.yahoo.co.jp/test/rezero.html',
            amazonKeyword: 'リゼロ コミック',
          },
        ],
        gameItems: [],
        workGalleries: {
          薬屋のひとりごと: [
            {
              id: 'kusuriya-ln',
              pillar: 'anime' as const,
              badge: '原作コミック',
              query: '薬屋のひとりごと コミック',
              title: '新品 / ライトノベル / 薬屋のひとりごと (全16冊) 全巻セット',
              priceYen: 13772,
              shopName: 'テスト書店',
              imageUrl: 'https://item-shopping.c.yimg.jp/i/l/kusuriya_ln',
              yahooUrl: 'https://store.shopping.yahoo.co.jp/test/kusuriya_ln.html',
              amazonKeyword: '薬屋のひとりごと コミック',
              workTitle: '薬屋のひとりごと',
              workKey: '薬屋のひとりごと',
            },
          ],
        },
      },
    };

    const spotlight = await generateAnimeGameArticle({
      articleType: 'anime-work-spotlight',
      asOfDateJst: '2026-12-25',
      affiliateConfig: aff,
      bundle: enrichedBundle,
      targetAnime: '薬屋のひとりごと',
      geminiOptions: { enableAi: false },
    });
    expect(validateArticleCompliance(spotlight).valid).toBe(true);
    expect(spotlight.htmlBody).toContain('日向夏による日本のライトノベル');
    expect(spotlight.htmlBody).toContain('歴史ミステリーや緻密な謎解きが好きな人');
    expect(spotlight.htmlBody).toContain('原作ノベル');
    expect(spotlight.htmlBody).not.toContain('放送・配信スケジュール随時更新');
    expect(spotlight.title).not.toContain('(');
    expect(spotlight.htmlBody).not.toContain('『薬屋のひとりごと(』');
    const gallerySlice =
      spotlight.htmlBody.split('data-affiliate-gallery="yahoo-commerce"')[1]?.split('id="sec-more"')[0] ??
      '';
    expect(gallerySlice).toContain('kusuriya_ln');
    expect(gallerySlice).not.toContain('unrelated_rezero');
    expect(spotlight.htmlBody).toContain('Wikipedia（CC BY-SA 4.0）');

    const ranking = await generateAnimeGameArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-25',
      affiliateConfig: aff,
      bundle: enrichedBundle,
      geminiOptions: { enableAi: false },
    });
    expect(ranking.htmlBody).toContain('日向夏による日本のライトノベル');
    expect(ranking.htmlBody).toContain('TVアニメ・全24話');
    expect(ranking.htmlBody).not.toContain('複数の人気指標や話題度で存在感を見せている注目作です。');

    const popular = await generateBlogArticle({
      articleType: 'game-streamer-popular',
      asOfDateJst: '2026-12-25',
      geminiOptions: { enableAi: false },
    });
    expect(popular.htmlBody).not.toContain('ROB RUN is a brutal crime sandbox');
    expect(popular.htmlBody).not.toContain('いま遊ばれている・語られている勢いのあるタイトルです。');
  });

  it('auto-selects featured anime Yahoo cover and Steam game header as ag-eyecatch-img with fallback illustration', async () => {
    const aff = loadAffiliateConfig();
    const fallbackUrl = 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/2/8/fallback-test.jpg';

    const spotlight = await generateBlogArticle({
      articleType: 'anime-work-spotlight',
      asOfDateJst: '2026-12-26',
      affiliateConfig: aff,
      targetAnime: '薬屋のひとりごと',
      fallbackEyecatchUrl: fallbackUrl,
      geminiOptions: { enableAi: false },
    });
    expect(spotlight.compliance.valid).toBe(true);
    expect(spotlight.eyecatchSource).toBe('featured-anime');
    expect(spotlight.eyecatchUrl).toContain('https://item-shopping.c.yimg.jp/');
    const firstSpotlightImg = spotlight.htmlBody.match(/<img\b[^>]*>/i);
    expect(firstSpotlightImg?.[0]).toContain('ag-eyecatch-img');
    expect(firstSpotlightImg?.[0]).toContain('item-shopping.c.yimg.jp');
    expect(firstSpotlightImg?.[0]).toContain('object-fit:contain');
    expect(spotlight.htmlBody).toContain('rel="sponsored nofollow noopener noreferrer"');

    const gamePopular = await generateBlogArticle({
      articleType: 'game-streamer-popular',
      asOfDateJst: '2026-12-26',
      affiliateConfig: aff,
      fallbackEyecatchUrl: fallbackUrl,
      geminiOptions: { enableAi: false },
    });
    expect(gamePopular.compliance.valid).toBe(true);
    // Option A hybrid: #1 work Steam header as lead eyecatch + compact livedoor.blogimg.jp OGP fallback at bottom
    expect(gamePopular.eyecatchSource).toBe('featured-game');
    expect(gamePopular.eyecatchUrl).toContain('steamstatic.com');
    const firstGameImg = gamePopular.htmlBody.match(/<img\b[^>]*>/i);
    expect(firstGameImg?.[0]).toContain('ag-eyecatch-img');
    expect(firstGameImg?.[0]).toContain('steamstatic.com');
    expect(gamePopular.htmlBody).toContain('data-livedoor-ogp-fallback="1"');
    expect(gamePopular.htmlBody).toContain(fallbackUrl);
    expect(gamePopular.htmlBody).toContain('data-ranking-tier="top3"');
    expect(gamePopular.htmlBody.indexOf(gamePopular.eyecatchUrl!)).toBeLessThan(
      gamePopular.htmlBody.indexOf('valuecommerce.com/servlet/gifbanner'),
    );

    const animeRankingA = await generateBlogArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-27',
      affiliateConfig: aff,
      fallbackEyecatchUrl: fallbackUrl,
      geminiOptions: { enableAi: false },
    });
    expect(animeRankingA.compliance.valid).toBe(true);
    expect(animeRankingA.eyecatchSource).toBe('featured-anime');
    expect(animeRankingA.eyecatchUrl).toContain('https://item-shopping.c.yimg.jp/');
    const firstAnimeImg = animeRankingA.htmlBody.match(/<img\b[^>]*>/i);
    expect(firstAnimeImg?.[0]).toContain('ag-eyecatch-img');
    expect(firstAnimeImg?.[0]).toContain('item-shopping.c.yimg.jp');
    expect(animeRankingA.htmlBody).toContain('data-livedoor-ogp-fallback="1"');
    expect(animeRankingA.htmlBody).toContain(fallbackUrl);
    expect(Buffer.byteLength(animeRankingA.htmlBody, 'utf8')).toBeLessThan(130000);

    const emptyBundle = loadEmptyAnimeGameBundle('2026-12-26T00:00:00Z');
    const fallbackArticle = await generateAnimeGameArticle({
      articleType: 'anime-work-spotlight',
      asOfDateJst: '2026-12-26',
      affiliateConfig: EMPTY_AFFILIATE_CONFIG,
      bundle: emptyBundle,
      fallbackEyecatchUrl: fallbackUrl,
      geminiOptions: { enableAi: false },
    });
    expect(fallbackArticle.eyecatchSource).toBe('fallback-illustration');
    expect(fallbackArticle.eyecatchUrl).toBe(fallbackUrl);
    expect(fallbackArticle.htmlBody).toContain(fallbackUrl);

    const customOverride = await generateBlogArticle({
      articleType: 'game-streamer-popular',
      asOfDateJst: '2026-12-26',
      eyecatchUrl: fallbackUrl,
      geminiOptions: { enableAi: false },
    });
    expect(customOverride.eyecatchSource).toBe('custom');
    expect(customOverride.eyecatchUrl).toBe(fallbackUrl);
  });

  it('renders TOP 20 multi-source methodology box, evidence table columns, collapsible YouTube embeds, and Prime Video links on anime-composite-ranking', async () => {
    const aff = loadAffiliateConfig();
    const ranking = await generateBlogArticle({
      articleType: 'anime-composite-ranking',
      asOfDateJst: '2026-12-26',
      affiliateConfig: aff,
      geminiOptions: { enableAi: false },
    });
    expect(ranking.compliance.valid).toBe(true);
    expect(ranking.title).toContain('TOP20');
    expect(ranking.htmlBody).toContain('data-ranking-methodology="1"');
    expect(ranking.htmlBody).toContain('data-ranking-evidence-table="1"');
    expect(ranking.htmlBody).toContain('DB登録・評価');
    expect(ranking.htmlBody).toContain('話題度・放送');
    expect(ranking.htmlBody).toContain('i=instant-video');
    expect(ranking.htmlBody).toContain('20位');
    expect(ranking.htmlBody).toContain('<details data-collapsible-video="youtube"');
    expect(Buffer.byteLength(ranking.htmlBody, 'utf8')).toBeLessThan(130000);
    expect(ranking.htmlBody).not.toContain('ANNICT_ACCESS_TOKEN');
  });

  it('redesigns anime-vod-broadcast-guide around direct-linked broadcast schedule and collapsible official PVs', async () => {
    const aff = loadAffiliateConfig();
    const guide = await generateBlogArticle({
      articleType: 'anime-vod-broadcast-guide',
      asOfDateJst: '2026-12-27',
      affiliateConfig: aff,
      geminiOptions: { enableAi: false },
    });
    expect(guide.compliance.valid).toBe(true);
    expect(guide.htmlBody).toContain('data-broadcast-schedule-main="1"');
    expect(guide.htmlBody).toContain('data-broadcast-guide-card="1"');
    expect(guide.htmlBody).toContain('i=instant-video');
    expect(guide.htmlBody).toContain('公式サイトを見る');
    expect(guide.htmlBody).toContain('https://abema.tv/search?q=');
    expect(guide.htmlBody).toMatch(/https:\/\/abema\.tv\/(?:now-on-air\/|timetable)/);
    expect(guide.htmlBody).toContain('ABEMAで放送・配信を見る');
    expect(guide.htmlBody).toContain('<details data-collapsible-video="youtube"');
    expect(guide.htmlBody).not.toContain('30秒でわかる');
    expect(guide.htmlBody).not.toContain('この記事のもくじ');
    expect(guide.htmlBody).not.toContain('ag-section-banner');
    expect(guide.htmlBody).not.toContain('https://video.unext.jp/');
    expect(guide.htmlBody).not.toContain('https://animestore.docomo.ne.jp/');
    expect(Buffer.byteLength(guide.htmlBody, 'utf8')).toBeLessThan(130000);
  });

  it('rebuilds anime-work-spotlight with 7-block deep dive and zero cross-work contamination', async () => {
    const aff = loadAffiliateConfig();
    const spotlight = await generateBlogArticle({
      articleType: 'anime-work-spotlight',
      asOfDateJst: '2026-12-27',
      affiliateConfig: aff,
      targetAnime: '薬屋のひとりごと',
      geminiOptions: { enableAi: false },
    });
    expect(spotlight.compliance.valid).toBe(true);
    expect(spotlight.htmlBody).toContain('data-anime-feature-card="1"');
    expect(spotlight.htmlBody).toContain('data-spotlight-spec-table="1"');
    expect(spotlight.htmlBody).toContain('data-spotlight-story="1"');
    expect(spotlight.htmlBody).toContain('data-spotlight-glossary="1"');
    expect(spotlight.htmlBody).toContain('data-spotlight-viewer-reception="1"');
    expect(spotlight.htmlBody).toContain('data-spotlight-production="1"');
    expect(spotlight.htmlBody).toContain('data-spotlight-source-guide="1"');
    expect(spotlight.htmlBody).toContain('一般視聴者から高く評価されているポイント');
    expect(spotlight.htmlBody).toContain('好みが分かれる点・視聴前の注意点');
    expect(spotlight.htmlBody).toContain('data-spotlight-deep-points="1"');
    expect(spotlight.htmlBody).toContain('data-spotlight-watch-guide="1"');
    expect(spotlight.htmlBody).toContain('i=instant-video');
    expect(spotlight.htmlBody).toContain('https://abema.tv/search?q=');
    expect(spotlight.htmlBody).not.toContain('embed.nicovideo.jp/watch/so');
    expect(spotlight.htmlBody).not.toContain('作風・制作背景メモ');
    expect(spotlight.htmlBody).not.toContain('30秒でわかる');
    expect(spotlight.htmlBody).not.toContain('この記事のもくじ');
    expect(spotlight.htmlBody).not.toContain('ag-section-banner');
    const pointsSection =
      spotlight.htmlBody.split('data-spotlight-deep-points="1"')[1]?.split('id="sec-watch-guide"')[0] ??
      '';
    expect(pointsSection).not.toContain('「探偵」をモチーフに');
    expect(Buffer.byteLength(spotlight.htmlBody, 'utf8')).toBeLessThan(130000);
  });
});
