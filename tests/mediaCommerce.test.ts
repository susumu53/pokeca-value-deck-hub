import { describe, expect, it } from 'vitest';
import { EMPTY_AFFILIATE_CONFIG, getMediaBuybackAffiliateOffers } from '@/blog/affiliate';
import {
  buildAnimeCommerceQueries,
  GAME_COMMERCE_SPECS,
  inferAnimeProductBadge,
  isProductRelevantToWork,
  selectBestCommerceHit,
  selectMultipleCommerceHits,
} from '@/lib/mediaCommerceCore.mjs';

describe('mediaCommerceCore and media buyback affiliate helpers', () => {
  it('prioritizes Japanese anime titles over ASCII-only English Netflix titles and rejects concert/junk hits', () => {
    const queries = buildAnimeCommerceQueries(
      {
        syoboi: {
          todayTomorrow: [
            { title: 'Re:ゼロから始める異世界生活 2nd season' },
            { title: '違国日記' },
            { title: 'BLEACH' }, // ASCII-only skipped so JP anime prioritized
          ],
        },
        netflix: {
          japanTop10: [
            { showTitle: 'HONEY TRAP' },
            { showTitle: 'Bad Day' },
            { showTitle: 'ダンダダン: Season 2' },
          ],
        },
      },
      {},
      8,
    );

    expect(queries.length).toBe(8);
    expect(queries[0].query).toContain('Re:ゼロ');
    expect(queries[1].query).toContain('違国日記');
    expect(queries[2].query).toContain('ダンダダン');
    expect(queries.some((q) => q.query.includes('HONEY TRAP'))).toBe(false);
    expect(queries.some((q) => q.query.includes('Bad Day'))).toBe(false);

    const picked = selectBestCommerceHit(
      [
        {
          name: 'Hata Motohiro LIVE Philharmonic Night 【Blu-ray】',
          url: 'https://store.shopping.yahoo.co.jp/shop/live.html',
          price: 5657,
          exImage: { url: 'https://item-shopping.c.yimg.jp/i/l/shop_live' },
        },
        {
          name: '中古マグネット・磁石 ワンピース',
          url: 'https://store.shopping.yahoo.co.jp/shop/mag.html',
          price: 400,
          exImage: { url: 'https://item-shopping.c.yimg.jp/i/l/shop_mag' },
        },
        {
          name: '違国日記 コミック 全11巻セット',
          url: 'https://store.shopping.yahoo.co.jp/shop/ikoku.html',
          price: 8250,
          exImage: { url: 'https://item-shopping.c.yimg.jp/i/l/shop_ikoku' },
        },
      ],
      {
        id: 'anime-trend-1',
        pillar: 'anime',
        badge: '放送中・原作',
        query: '違国日記 コミック',
        amazonKeyword: '違国日記 コミック',
      },
    );
    expect(picked?.title).toContain('違国日記');
    expect(picked?.priceYen).toBe(8250);
  });

  it('builds up to 8 unique anime commerce queries seeded from Netflix/Syoboi plus evergreen specs', () => {
    const queries = buildAnimeCommerceQueries(
      {
        netflix: {
          japanTop10: [
            { showTitle: 'ダンダダン: Season 2' },
            { showTitle: '葬送のフリーレン' },
          ],
        },
        syoboi: {
          todayTomorrow: [
            { title: '【特番】特別編成' },
            { title: '機動戦士Gundam GQuuuuuuX' },
          ],
        },
      },
      {},
      8,
    );

    expect(queries.length).toBe(8);
    expect(queries.every((q) => q.pillar === 'anime')).toBe(true);
    expect(queries[0].query).toContain('機動戦士Gundam GQuuuuuuX');
    expect(queries[1].query).toContain('ダンダダン');
    expect(queries[2].query).toContain('葬送のフリーレン');
    expect(queries.some((q) => q.query.includes('特別編成'))).toBe(false);
    expect(GAME_COMMERCE_SPECS.length).toBe(8);
  });

  it('selects valid in-stock Yahoo! Shopping hit with item-shopping.c.yimg.jp image and wraps URL', () => {
    const hit = selectBestCommerceHit(
      [
        // Invalid image host — must be skipped
        {
          name: 'Bad Host Item',
          url: 'https://store.shopping.yahoo.co.jp/shop/bad.html',
          price: 9800,
          exImage: { url: 'https://example.com/bad.jpg' },
        },
        // Cheap junk item under SSD floor — must be skipped
        {
          name: 'SSD Sticker',
          url: 'https://store.shopping.yahoo.co.jp/shop/sticker.html',
          price: 500,
          exImage: { url: 'https://item-shopping.c.yimg.jp/i/l/shop_sticker' },
        },
        // Valid hit
        {
          name: 'NVMe SSD 2TB ヒートシンク付き 高速Gen4',
          url: 'https://store.shopping.yahoo.co.jp/shop/ssd2tb.html',
          price: 19800,
          seller: { name: 'PCショップテスト' },
          exImage: { url: 'https://item-shopping.c.yimg.jp/i/l/shop_ssd2tb' },
        },
      ],
      {
        id: 'nvme-ssd',
        pillar: 'game',
        badge: 'ロード高速化',
        query: 'NVMe M.2 SSD 2TB',
        amazonKeyword: 'NVMe SSD 2TB',
      },
      (u) => `https://ck.jp.ap.valuecommerce.com/servlet/referral?vc_url=${encodeURIComponent(u)}`,
    );

    expect(hit).not.toBeNull();
    expect(hit!.priceYen).toBe(19800);
    expect(hit!.imageUrl).toBe('https://item-shopping.c.yimg.jp/i/l/shop_ssd2tb');
    expect(hit!.yahooUrl).toContain('ck.jp.ap.valuecommerce.com');
    expect(hit!.shopName).toBe('PCショップテスト');
  });

  it('returns only active domain-tailored A8.net buyback offers', () => {
    const cfg = {
      ...EMPTY_AFFILIATE_CONFIG,
      buyback: {
        ...EMPTY_AFFILIATE_CONFIG.buyback,
        bookoffUrl: 'https://px.a8.net/svt/ejp?a8mat=bookoff',
        moetakuUrl: 'https://px.a8.net/svt/ejp?a8mat=moetaku',
        toretokuUrl: 'https://px.a8.net/svt/ejp?a8mat=toretoku',
      },
      shops: {
        cardbellUrl: 'https://px.a8.net/svt/ejp?a8mat=cardbell',
      },
    };

    expect(getMediaBuybackAffiliateOffers(cfg, 'anime').map((o) => o.id)).toEqual([
      'bookoff',
      'moetaku',
    ]);
    expect(getMediaBuybackAffiliateOffers(cfg, 'game').map((o) => o.id)).toEqual([
      'bookoff',
    ]);
    expect(getMediaBuybackAffiliateOffers(cfg, 'cross').map((o) => o.id)).toEqual([
      'bookoff',
      'moetaku',
      'toretoku',
      'cardbell',
    ]);
    expect(getMediaBuybackAffiliateOffers(EMPTY_AFFILIATE_CONFIG, 'cross')).toEqual([]);
  });

  it('infers accurate anime product badges and filters out unrelated works in galleries', () => {
    expect(inferAnimeProductBadge('新品 / ライトノベル / 薬屋のひとりごと (全16冊)', '原作コミック')).toBe(
      '原作ノベル',
    );
    expect(inferAnimeProductBadge('薬屋のひとりごと (1-17巻 最新刊) コミック', '関連商品')).toBe(
      '原作コミック',
    );
    expect(inferAnimeProductBadge('薬屋のひとりごと Blu-ray BOX', '関連商品')).toBe(
      'Blu-ray・円盤',
    );
    expect(inferAnimeProductBadge('猫猫 スケールフィギュア', '関連商品')).toBe('フィギュア');

    expect(isProductRelevantToWork('薬屋のひとりごと 全16冊', '薬屋のひとりごと')).toBe(true);
    expect(
      isProductRelevantToWork('リゼロ Re:ゼロから始める異世界生活 全47冊', '薬屋のひとりごと'),
    ).toBe(false);

    const gallery = selectMultipleCommerceHits(
      [
        {
          name: 'リゼロ Re:ゼロから始める異世界生活 全47冊',
          url: 'https://store.shopping.yahoo.co.jp/shop/rezero.html',
          price: 38456,
          exImage: { url: 'https://item-shopping.c.yimg.jp/i/l/shop_rezero' },
        },
        {
          name: '新品 / ライトノベル / 薬屋のひとりごと (全16冊)',
          url: 'https://store.shopping.yahoo.co.jp/shop/kusuriya_ln.html',
          price: 13772,
          exImage: { url: 'https://item-shopping.c.yimg.jp/i/l/shop_kusuriya_ln' },
        },
      ],
      {
        id: 'work-kusuriya',
        pillar: 'anime',
        badge: '原作コミック',
        query: '薬屋のひとりごと コミック',
        amazonKeyword: '薬屋のひとりごと コミック',
        workTitle: '薬屋のひとりごと',
        workKey: '薬屋のひとりごと',
      },
      (u) => u,
      3,
    );
    expect(gallery).toHaveLength(1);
    expect(gallery[0].title).toContain('薬屋のひとりごと');
    expect(gallery[0].badge).toBe('原作ノベル');
  });
});
