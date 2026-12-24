import { describe, expect, it } from 'vitest';
import { EMPTY_AFFILIATE_CONFIG, getMediaBuybackAffiliateOffers } from '@/blog/affiliate';
import {
  buildAnimeCommerceQueries,
  GAME_COMMERCE_SPECS,
  selectBestCommerceHit,
} from '@/lib/mediaCommerceCore.mjs';

describe('mediaCommerceCore and media buyback affiliate helpers', () => {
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
    expect(queries[0].query).toContain('ダンダダン');
    expect(queries[1].query).toContain('葬送のフリーレン');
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
});
