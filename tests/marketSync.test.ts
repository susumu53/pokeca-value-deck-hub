import { describe, expect, it } from 'vitest';
import { getPhysicalCardById } from '@/lib/repository';
import {
  buildAmazonSearchUrl,
  buildRakutenSearchUrl,
  mergePhysicalCardWithSnapshot,
  selectBestRakutenItem,
} from '@/lib/marketSync';

describe('marketSync', () => {
  it('excludes noise items (oripa/sleeve/box/damaged) and picks the cheapest valid Rakuten listing with thumbnail', () => {
    const rawItems = [
      {
        Item: {
          itemName: '【オリパ】ブラッキーex SAR確定くじ SV8a 217/187',
          itemPrice: 1500,
          availability: 1,
          shopName: '怪しいオリパ店',
          itemUrl: 'https://item.rakuten.co.jp/oripa/1/',
          affiliateUrl: 'https://hb.afl.rakuten.co.jp/oripa/1/',
          mediumImageUrls: [{ imageUrl: 'https://thumbnail.image.rakuten.co.jp/oripa.jpg' }],
        },
      },
      {
        Item: {
          itemName: 'ブラッキーex SAR スリーブ デッキシールド 64枚',
          itemPrice: 980,
          availability: 1,
          shopName: 'サプライ店',
          itemUrl: 'https://item.rakuten.co.jp/supply/1/',
          mediumImageUrls: [{ imageUrl: 'https://thumbnail.image.rakuten.co.jp/sleeve.jpg' }],
        },
      },
      {
        Item: {
          itemName: 'ポケモンカードゲーム ブラッキーex SAR SV8a 217/187 中古美品',
          itemPrice: 43800,
          availability: 1,
          shopName: 'カードミュージアム',
          itemUrl: 'https://item.rakuten.co.jp/cardmuseum/217/',
          affiliateUrl: 'https://hb.afl.rakuten.co.jp/cardmuseum/217/',
          mediumImageUrls: [
            { imageUrl: 'https://thumbnail.image.rakuten.co.jp/cardmuseum-217.jpg?_ex=128x128' },
          ],
        },
      },
      {
        itemName: 'ブラッキーex SAR SV8a 217/187 シングルカード',
        itemPrice: 46000,
        availability: 1,
        shopName: 'トレカショップB',
        itemUrl: 'https://item.rakuten.co.jp/shopb/217/',
        mediumImageUrls: ['https://thumbnail.image.rakuten.co.jp/shopb-217.jpg?_ex=128x128'],
      },
    ];

    const selected = selectBestRakutenItem(rawItems, 'ブラッキーex', '217/187');
    expect(selected).not.toBeNull();
    expect(selected!.shopName).toBe('カードミュージアム');
    expect(selected!.minPrice).toBe(43800);
    expect(selected!.evidenceUrl).toBe('https://hb.afl.rakuten.co.jp/cardmuseum/217/');
    expect(selected!.thumbnailUrl).toBe(
      'https://thumbnail.image.rakuten.co.jp/cardmuseum-217.jpg?_ex=128x128',
    );
    expect(selected!.itemCount).toBe(2);
  });

  it('merges live snapshot values over seed values and marks demo_seed when missing', () => {
    const baseCard = getPhysicalCardById('sv8a-217-umbreon-sar')!;

    const withoutLive = mergePhysicalCardWithSnapshot(baseCard, undefined);
    expect(withoutLive.marketEvidence?.isLive).toBe(false);
    expect(withoutLive.marketEvidence?.sourceType).toBe('demo_seed');
    expect(withoutLive.ungraded.shopMinPrice).toBe(baseCard.ungraded.shopMinPrice);

    const withLive = mergePhysicalCardWithSnapshot(baseCard, {
      sourceType: 'rakuten_api',
      shopMinPrice: 42900,
      stockCount: 5,
      shopName: 'カードミュージアム',
      evidenceUrl: 'https://hb.afl.rakuten.co.jp/cardmuseum/217/',
      thumbnailUrl: 'https://thumbnail.image.rakuten.co.jp/cardmuseum-217.jpg',
      fetchedAt: '2026-12-03T01:40:00Z',
    });

    expect(withLive.marketEvidence?.isLive).toBe(true);
    expect(withLive.marketEvidence?.sourceType).toBe('rakuten_api');
    expect(withLive.marketEvidence?.shopName).toBe('カードミュージアム');
    expect(withLive.ungraded.shopMinPrice).toBe(42900);
    expect(withLive.ungraded.stockCount).toBe(5);
  });

  it('builds Amazon and Rakuten search URLs with optional tracking tags', () => {
    const amazonNoTag = buildAmazonSearchUrl('ブラッキーex', 'SV8a', '217/187');
    expect(amazonNoTag).toContain('https://www.amazon.co.jp/s?k=');
    expect(amazonNoTag).not.toContain('tag=');

    const amazonWithTag = buildAmazonSearchUrl('ブラッキーex', 'SV8a', '217/187', 'demo-22');
    expect(amazonWithTag).toContain('tag=demo-22');

    const rakutenUrl = buildRakutenSearchUrl('ブラッキーex', 'SV8a', '217/187');
    expect(rakutenUrl).toContain('https://search.rakuten.co.jp/search/mall/');
  });
});
