import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildAffiliateAmazonUrl,
  buildAffiliatePrimeVideoUrl,
  buildCardAffiliateLinks,
  buildIsolatedRakutenSectionHtml,
  EMPTY_AFFILIATE_CONFIG,
  getActiveVodAffiliateOffers,
  getBuybackAffiliateOffers,
  getGamingGearOffers,
  getProtectionGearOffers,
  getVodAffiliateOffers,
  hasAmazonAffiliate,
  hasRakutenAffiliate,
  hasYahooAffiliate,
  loadAffiliateConfig,
  wrapRakutenAffiliateUrl,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';

describe('affiliate module', () => {
  it('wraps Yahoo, Rakuten, and Amazon URLs according to configured IDs and avoids double wrapping', () => {
    const vcCfg = {
      ...EMPTY_AFFILIATE_CONFIG,
      amazonAssociateTag: 'pokeca-22',
      rakutenAffiliateId: 'rakuten-aff-01',
      valueCommerceSid: '12345',
      valueCommercePid: '67890',
    };

    const yahooWrapped = wrapYahooAffiliateUrl(
      'https://store.shopping.yahoo.co.jp/example/card.html',
      vcCfg,
    );
    expect(yahooWrapped).toContain('https://ck.jp.ap.valuecommerce.com/servlet/referral');
    expect(yahooWrapped).toContain('sid=12345');
    expect(yahooWrapped).toContain('pid=67890');
    // Must not double-wrap
    expect(wrapYahooAffiliateUrl(yahooWrapped, vcCfg)).toBe(yahooWrapped);

    const rakutenWrapped = wrapRakutenAffiliateUrl(
      'https://item.rakuten.co.jp/example/card/',
      vcCfg,
    );
    expect(rakutenWrapped).toContain('https://hb.afl.rakuten.co.jp/hgc/rakuten-aff-01/');
    expect(wrapRakutenAffiliateUrl(rakutenWrapped, vcCfg)).toBe(rakutenWrapped);

    const amazonUrl = buildAffiliateAmazonUrl('ポケモンカード ブラッキーex', vcCfg);
    expect(amazonUrl).toContain('https://www.amazon.co.jp/s?k=');
    expect(amazonUrl).toContain('tag=pokeca-22');

    const primeUrl = buildAffiliatePrimeVideoUrl('薬屋のひとりごと', vcCfg);
    expect(primeUrl).toContain('https://www.amazon.co.jp/s?k=');
    expect(primeUrl).toContain('i=instant-video');
    expect(primeUrl).toContain('tag=pokeca-22');
    expect(primeUrl).not.toContain('Prime-Video/');

    const cardLinks = buildCardAffiliateLinks(
      'ブラッキーex',
      'SV8a',
      '217/187',
      'https://store.shopping.yahoo.co.jp/thrift-webshop/u-081.html',
      vcCfg,
    );
    expect(cardLinks.evidenceUrl).toContain('ck.jp.ap.valuecommerce.com');
    expect(cardLinks.yahooUrl).toContain('ck.jp.ap.valuecommerce.com');
    expect(cardLinks.rakutenUrl).toContain('hb.afl.rakuten.co.jp');
    expect(cardLinks.amazonUrl).toContain('tag=pokeca-22');
  });

  it('falls back to Moshimo affiliate IDs or plain URLs when direct tags are absent', () => {
    const moshimoCfg = {
      ...EMPTY_AFFILIATE_CONFIG,
      moshimoAmazonAId: '111111',
      moshimoRakutenAId: '222222',
      moshimoYahooAId: '333333',
    };

    expect(buildAffiliateAmazonUrl('ポケカ ローダー', moshimoCfg)).toContain(
      'https://af.moshimo.com/af/c/click?a_id=111111',
    );
    expect(
      wrapRakutenAffiliateUrl('https://search.rakuten.co.jp/search/mall/test/', moshimoCfg),
    ).toContain('https://af.moshimo.com/af/c/click?a_id=222222');
    expect(
      wrapYahooAffiliateUrl('https://shopping.yahoo.co.jp/search?p=test', moshimoCfg),
    ).toContain('https://af.moshimo.com/af/c/click?a_id=333333');

    const plainLinks = buildCardAffiliateLinks(
      'ピカチュウex',
      'SV8',
      '132/106',
      null,
      EMPTY_AFFILIATE_CONFIG,
    );
    expect(plainLinks.evidenceUrl).toBeNull();
    expect(plainLinks.yahooUrl).toContain('https://shopping.yahoo.co.jp/search?p=');
    expect(plainLinks.rakutenUrl).toContain('https://search.rakuten.co.jp/search/mall/');
    expect(plainLinks.amazonUrl).toContain('https://www.amazon.co.jp/s?k=');
    expect(plainLinks.amazonUrl).not.toContain('tag=');
  });

  it('loads config/affiliate.json with env overrides and builds buyback + gear offers', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-aff-test-'));
    try {
      fs.mkdirSync(path.join(tmpDir, 'config'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'config', 'affiliate.json'),
        JSON.stringify({
          amazonAssociateTag: 'file-tag-22',
          buyback: {
            toretokuUrl: 'https://px.a8.net/svt/ejp?a8mat=file',
            toretokuBeaconUrl: 'https://www13.a8.net/0.gif?a8mat=file',
            bookoffUrl: 'https://px.a8.net/svt/ejp?a8mat=bookoff',
            bookoffBeaconUrl: 'https://www10.a8.net/0.gif?a8mat=bookoff',
          },
          shops: {
            cardbellUrl: '',
          },
        }),
        'utf8',
      );

      const loaded = loadAffiliateConfig(tmpDir, {
        AMAZON_ASSOCIATE_TAG: 'env-tag-22',
        AFFILIATE_BUYBACK_MOETAKU_URL: 'https://px.a8.net/svt/ejp?a8mat=env',
      });

      expect(loaded.amazonAssociateTag).toBe('env-tag-22');
      expect(loaded.buyback.toretokuUrl).toBe('https://px.a8.net/svt/ejp?a8mat=file');
      expect(loaded.buyback.moetakuUrl).toBe('https://px.a8.net/svt/ejp?a8mat=env');
      expect(loaded.buyback.bookoffUrl).toBe('https://px.a8.net/svt/ejp?a8mat=bookoff');

      const buyback = getBuybackAffiliateOffers(loaded);
      expect(buyback).toHaveLength(4);
      expect(buyback.find((b) => b.id === 'toretoku')?.isAffiliateActive).toBe(true);
      expect(buyback.find((b) => b.id === 'toretoku')?.beaconUrl).toBe(
        'https://www13.a8.net/0.gif?a8mat=file',
      );
      expect(buyback.find((b) => b.id === 'bookoff')?.isAffiliateActive).toBe(true);
      expect(buyback.find((b) => b.id === 'cardbell')?.isAffiliateActive).toBe(false);

      const collectibleGear = getProtectionGearOffers(loaded, 'collectible');
      expect(collectibleGear).toHaveLength(3);
      expect(collectibleGear[0].amazonUrl).toContain('tag=env-tag-22');

      const deckGear = getProtectionGearOffers(loaded, 'deck');
      expect(deckGear).toHaveLength(3);
      expect(deckGear[0].name).toContain('スリーブ');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('builds VOD offers, gaming gear offers, and isolated Rakuten blocks without mixing ECs', () => {
    const cfg = {
      ...EMPTY_AFFILIATE_CONFIG,
      amazonAssociateTag: 'ag-22',
      rakutenAffiliateId: 'rk-01',
      vod: {
        dmmTvUrl: 'https://example.com/dmmtv',
        uNextUrl: '',
        dAnimeUrl: '',
        primeVideoUrl: '',
      },
    };
    const vods = getVodAffiliateOffers(cfg);
    expect(vods).toHaveLength(4);
    expect(vods.find((v) => v.id === 'dmmtv')?.isAffiliateActive).toBe(true);
    expect(vods.find((v) => v.id === 'unext')?.isAffiliateActive).toBe(false);
    expect(getActiveVodAffiliateOffers(cfg).map((v) => v.id)).toEqual(['dmmtv']);
    expect(getActiveVodAffiliateOffers(EMPTY_AFFILIATE_CONFIG)).toEqual([]);
    expect(hasAmazonAffiliate(cfg)).toBe(true);
    expect(hasRakutenAffiliate(cfg)).toBe(true);
    expect(hasYahooAffiliate(cfg)).toBe(false);
    expect(hasAmazonAffiliate(EMPTY_AFFILIATE_CONFIG)).toBe(false);

    const gear = getGamingGearOffers(cfg);
    expect(gear).toHaveLength(3);
    expect(gear[0].amazonUrl).toContain('tag=ag-22');

    const isolated = buildIsolatedRakutenSectionHtml('原作コミックを探す', 'アニメ コミック', cfg);
    expect(isolated).toContain('data-affiliate-isolated="rakuten"');
    expect(isolated).toContain('hb.afl.rakuten.co.jp');
    expect(isolated).not.toContain('amazon.co.jp');
    expect(isolated).not.toContain('shopping.yahoo.co.jp');
  });
});
