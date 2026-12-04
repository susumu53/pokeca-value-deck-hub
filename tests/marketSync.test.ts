import { describe, expect, it } from 'vitest';
import { PHYSICAL_CARDS } from '@/data/physicalCards';
import { getPhysicalCardById } from '@/lib/repository';
import {
  buildAmazonSearchUrl,
  buildRakutenSearchUrl,
  buildYahooSearchUrl,
  mergePhysicalCardWithSnapshot,
  selectBestRakutenItem,
  selectBestYahooItem,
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

    const yahooUrl = buildYahooSearchUrl('ブラッキーex', 'SV8a', '217/187');
    expect(yahooUrl).toContain('https://shopping.yahoo.co.jp/search?p=');
  });

  it('selectBestYahooItem filters noise/masterball mismatch, supports slashless set+number, and prefers exImage.url', () => {
    const rawHits = [
      {
        name: '【オリパ】ドラパルトex確定くじ SV6 081/101',
        price: 500,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/oripa/1.html',
        seller: { name: 'オリパ屋' },
        image: { medium: 'https://item-shopping.c.yimg.jp/i/g/oripa_1' },
      },
      {
        name: 'ドラパルトex RR SV6 081/101 4枚セット',
        price: 300,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/set/1.html',
        seller: { name: 'セット販売店' },
        image: { medium: 'https://item-shopping.c.yimg.jp/i/g/set_1' },
      },
      {
        name: 'PSA10 ドラパルトex RR SV6 081/101',
        price: 3500,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/psa/1.html',
        seller: { name: '鑑定ショップ' },
        image: { medium: 'https://item-shopping.c.yimg.jp/i/g/psa_1' },
      },
      {
        name: 'ドラパルトex スリーブ SV6 081/101',
        price: 800,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/sleeve/1.html',
        seller: { name: 'サプライ店' },
        image: { medium: 'https://item-shopping.c.yimg.jp/i/g/sleeve_1' },
      },
      {
        name: 'ドラパルトex RR SV6 081/101 傷有',
        price: 50,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/damaged/1.html',
        seller: { name: 'キズ品ショップ' },
        image: { medium: 'https://item-shopping.c.yimg.jp/i/g/damaged_1' },
      },
      {
        name: 'ポケモンカードゲーム PK-SV6-081 ドラパルトex RR',
        price: 90,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/fullahead/pk-sv6-081.html',
        seller: { name: 'フルアヘッド' },
        image: {
          small: 'https://item-shopping.c.yimg.jp/i/c/fullahead_pk-sv6-081',
          medium: 'https://item-shopping.c.yimg.jp/i/g/fullahead_pk-sv6-081',
        },
        exImage: {
          url: 'https://item-shopping.c.yimg.jp/i/l/fullahead_pk-sv6-081',
        },
      },
      {
        name: 'ドラパルトex RR sv6 081/101',
        price: 120,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/game38japan/1.html',
        seller: { name: 'GAME38JAPAN' },
        image: { medium: 'https://item-shopping.c.yimg.jp/i/g/game38_1' },
      },
    ];

    const selected = selectBestYahooItem(rawHits, 'ドラパルトex', '081/101', {
      setCode: 'SV6',
      rarity: 'RR',
    });
    expect(selected).not.toBeNull();
    expect(selected!.shopName).toBe('フルアヘッド');
    expect(selected!.minPrice).toBe(90);
    expect(selected!.medianPrice).toBe(105);
    expect(selected!.maxPrice).toBe(120);
    expect(selected!.listings).toHaveLength(2);
    expect(selected!.thumbnailUrl).toBe('https://item-shopping.c.yimg.jp/i/l/fullahead_pk-sv6-081');
    expect(selected!.itemCount).toBe(2);

    const gengarHits = [
      {
        name: 'ゲンガー R SV2a 094/165',
        price: 150,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/shop/normal.html',
        seller: { name: 'ショップA' },
        image: { medium: 'https://item-shopping.c.yimg.jp/i/g/normal' },
      },
      {
        name: 'ゲンガー マスターボールミラー SV2a 094/165',
        price: 29800,
        inStock: true,
        url: 'https://store.shopping.yahoo.co.jp/shop/masterball.html',
        seller: { name: 'ショップB' },
        exImage: { url: 'https://item-shopping.c.yimg.jp/i/l/masterball' },
      },
    ];

    const masterBallOnly = selectBestYahooItem(gengarHits, 'ゲンガー', '094/165', {
      setCode: 'SV2a',
      rarity: 'MASTER_BALL',
    });
    expect(masterBallOnly).not.toBeNull();
    expect(masterBallOnly!.minPrice).toBe(29800);
    expect(masterBallOnly!.shopName).toBe('ショップB');

    const nonMasterBall = selectBestYahooItem(gengarHits, 'ゲンガー', '094/165', {
      setCode: 'SV2a',
      rarity: 'R',
    });
    expect(nonMasterBall).not.toBeNull();
    expect(nonMasterBall!.minPrice).toBe(150);
    expect(nonMasterBall!.shopName).toBe('ショップA');
  });

  it('merges live yahoo_api snapshot values over seed values', () => {
    const baseCard = getPhysicalCardById('sv8a-217-umbreon-sar')!;
    const withYahooLive = mergePhysicalCardWithSnapshot(baseCard, {
      sourceType: 'yahoo_api',
      shopMinPrice: 41900,
      stockCount: 3,
      shopName: 'GAME38JAPAN',
      evidenceUrl: 'https://store.shopping.yahoo.co.jp/game38japan/example.html',
      thumbnailUrl: 'https://item-shopping.c.yimg.jp/i/l/game38japan_example',
      fetchedAt: '2026-12-03T07:50:00Z',
    });

    expect(withYahooLive.marketEvidence?.isLive).toBe(true);
    expect(withYahooLive.marketEvidence?.sourceType).toBe('yahoo_api');
    expect(withYahooLive.marketEvidence?.shopName).toBe('GAME38JAPAN');
    expect(withYahooLive.ungraded.shopMinPrice).toBe(41900);
    expect(withYahooLive.ungraded.stockCount).toBe(3);
  });

  it('nullifies contradictory seed buyback, stale flea median, and inverted graded prices when live shopMinPrice updates', () => {
    const lillieSeed = PHYSICAL_CARDS.find((c) => c.id === 'm1l-091-lillie-determination-sar')!;
    const mergedLillie = mergePhysicalCardWithSnapshot(lillieSeed, {
      sourceType: 'yahoo_api',
      shopMinPrice: 12001,
      shopMedianPrice: 21010,
      shopMaxPrice: 31000,
      stockCount: 5,
      shopName: 'リサイクルビッグバンヤフー店',
      evidenceUrl: 'https://store.shopping.yahoo.co.jp/bigban/example.html',
      thumbnailUrl: 'https://item-shopping.c.yimg.jp/i/l/bigban_example',
      fetchedAt: '2026-12-03T05:18:00Z',
    });
    // Seed buyback (39000) > live ask (12001) -> must be nulled out
    expect(mergedLillie.ungraded.buybackMaxPrice).toBeNull();
    // Stale seed flea median > 1.3x ask -> replaced by live shopMedianPrice
    expect(mergedLillie.ungraded.fleaMarketMedian).toBe(21010);

    const zardCard = getPhysicalCardById('m2-116-mega-charizard-mur')!;
    const mergedZard = mergePhysicalCardWithSnapshot(zardCard, {
      sourceType: 'yahoo_api',
      shopMinPrice: 235200,
      shopMedianPrice: 245000,
      shopMaxPrice: 260000,
      stockCount: 2,
      shopName: 'カードミュージアム',
      evidenceUrl: 'https://store.shopping.yahoo.co.jp/card-museum/example.html',
      thumbnailUrl: 'https://item-shopping.c.yimg.jp/i/l/card-museum_example',
      fetchedAt: '2026-12-03T05:18:00Z',
    });
    // Seed PSA10 (148000) and ARS10+ (228000) are <= live ask * 1.05 -> excluded
    expect(mergedZard.graded.PSA10).toBeUndefined();
    expect(mergedZard.graded['ARS10+']).toBeUndefined();
  });
});
