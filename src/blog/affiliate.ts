import fs from 'node:fs';
import path from 'node:path';
import {
  buildRakutenSearchUrl,
  buildYahooSearchUrl,
} from '@/lib/marketSync';

export interface AffiliateConfig {
  amazonAssociateTag: string;
  rakutenAffiliateId: string;
  valueCommerceSid: string;
  valueCommercePid: string;
  moshimoAmazonAId: string;
  moshimoRakutenAId: string;
  moshimoYahooAId: string;
  buyback: {
    toretokuUrl: string;
    toretokuBeaconUrl?: string;
    moetakuUrl: string;
    moetakuBeaconUrl?: string;
    bookoffUrl?: string;
    bookoffBeaconUrl?: string;
    surugayaUrl: string;
    yuyuteiUrl: string;
  };
  shops: {
    cardbellUrl: string;
    cardbellBeaconUrl?: string;
  };
  vod?: {
    dmmTvUrl: string;
    uNextUrl: string;
    dAnimeUrl: string;
    primeVideoUrl: string;
  };
}

export interface VodAffiliateOffer {
  id: 'dmmtv' | 'unext' | 'danime' | 'prime';
  name: string;
  badge: string;
  strength: string;
  ctaLabel: string;
  url: string;
  isAffiliateActive: boolean;
}

export interface GamingGearOffer {
  id: string;
  name: string;
  badge: string;
  description: string;
  amazonUrl: string;
  yahooUrl: string;
}

export interface CardAffiliateLinks {
  evidenceUrl: string | null;
  yahooUrl: string;
  rakutenUrl: string;
  amazonUrl: string;
}

export interface BuybackAffiliateOffer {
  id: 'toretoku' | 'moetaku' | 'bookoff' | 'cardbell' | 'surugaya' | 'yuyutei';
  name: string;
  badge: string;
  targetUser: string;
  strength: string;
  ctaLabel: string;
  url: string;
  beaconUrl?: string;
  isAffiliateActive: boolean;
}

export interface ProtectionGearOffer {
  id: string;
  name: string;
  badge: string;
  description: string;
  amazonUrl: string;
  rakutenUrl: string;
  yahooUrl: string;
}

export const EMPTY_AFFILIATE_CONFIG: AffiliateConfig = {
  amazonAssociateTag: '',
  rakutenAffiliateId: '',
  valueCommerceSid: '',
  valueCommercePid: '',
  moshimoAmazonAId: '',
  moshimoRakutenAId: '',
  moshimoYahooAId: '',
  buyback: {
    toretokuUrl: '',
    toretokuBeaconUrl: '',
    moetakuUrl: '',
    moetakuBeaconUrl: '',
    bookoffUrl: '',
    bookoffBeaconUrl: '',
    surugayaUrl: '',
    yuyuteiUrl: '',
  },
  shops: {
    cardbellUrl: '',
    cardbellBeaconUrl: '',
  },
  vod: {
    dmmTvUrl: '',
    uNextUrl: '',
    dAnimeUrl: '',
    primeVideoUrl: '',
  },
};

function cleanStr(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

export function loadAffiliateConfig(
  rootDir: string = process.cwd(),
  env: Record<string, string | undefined> = process.env,
): AffiliateConfig {
  const filePath = path.join(rootDir, 'config', 'affiliate.json');
  let fileCfg: Partial<AffiliateConfig> = {};

  if (fs.existsSync(filePath)) {
    try {
      fileCfg = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<AffiliateConfig>;
    } catch {
      fileCfg = {};
    }
  }

  return {
    amazonAssociateTag:
      cleanStr(env.AMAZON_ASSOCIATE_TAG) ||
      cleanStr(env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG) ||
      cleanStr(fileCfg.amazonAssociateTag),
    rakutenAffiliateId:
      cleanStr(env.RAKUTEN_AFFILIATE_ID) || cleanStr(fileCfg.rakutenAffiliateId),
    valueCommerceSid:
      cleanStr(env.VALUECOMMERCE_SID) || cleanStr(fileCfg.valueCommerceSid),
    valueCommercePid:
      cleanStr(env.VALUECOMMERCE_PID) || cleanStr(fileCfg.valueCommercePid),
    moshimoAmazonAId:
      cleanStr(env.MOSHIMO_AMAZON_A_ID) || cleanStr(fileCfg.moshimoAmazonAId),
    moshimoRakutenAId:
      cleanStr(env.MOSHIMO_RAKUTEN_A_ID) || cleanStr(fileCfg.moshimoRakutenAId),
    moshimoYahooAId:
      cleanStr(env.MOSHIMO_YAHOO_A_ID) || cleanStr(fileCfg.moshimoYahooAId),
    buyback: {
      toretokuUrl:
        cleanStr(env.AFFILIATE_BUYBACK_TORETOKU_URL) || cleanStr(fileCfg.buyback?.toretokuUrl),
      toretokuBeaconUrl:
        cleanStr(env.AFFILIATE_BUYBACK_TORETOKU_BEACON_URL) ||
        cleanStr(fileCfg.buyback?.toretokuBeaconUrl),
      moetakuUrl:
        cleanStr(env.AFFILIATE_BUYBACK_MOETAKU_URL) || cleanStr(fileCfg.buyback?.moetakuUrl),
      moetakuBeaconUrl:
        cleanStr(env.AFFILIATE_BUYBACK_MOETAKU_BEACON_URL) ||
        cleanStr(fileCfg.buyback?.moetakuBeaconUrl),
      bookoffUrl:
        cleanStr(env.AFFILIATE_BUYBACK_BOOKOFF_URL) || cleanStr(fileCfg.buyback?.bookoffUrl),
      bookoffBeaconUrl:
        cleanStr(env.AFFILIATE_BUYBACK_BOOKOFF_BEACON_URL) ||
        cleanStr(fileCfg.buyback?.bookoffBeaconUrl),
      surugayaUrl:
        cleanStr(env.AFFILIATE_BUYBACK_SURUGAYA_URL) || cleanStr(fileCfg.buyback?.surugayaUrl),
      yuyuteiUrl:
        cleanStr(env.AFFILIATE_BUYBACK_YUYUTEI_URL) || cleanStr(fileCfg.buyback?.yuyuteiUrl),
    },
    shops: {
      cardbellUrl:
        cleanStr(env.AFFILIATE_SHOP_CARDBELL_URL) || cleanStr(fileCfg.shops?.cardbellUrl),
      cardbellBeaconUrl:
        cleanStr(env.AFFILIATE_SHOP_CARDBELL_BEACON_URL) ||
        cleanStr(fileCfg.shops?.cardbellBeaconUrl),
    },
    vod: {
      dmmTvUrl:
        cleanStr(env.AFFILIATE_VOD_DMMTV_URL) || cleanStr(fileCfg.vod?.dmmTvUrl),
      uNextUrl:
        cleanStr(env.AFFILIATE_VOD_UNEXT_URL) || cleanStr(fileCfg.vod?.uNextUrl),
      dAnimeUrl:
        cleanStr(env.AFFILIATE_VOD_DANIME_URL) || cleanStr(fileCfg.vod?.dAnimeUrl),
      primeVideoUrl:
        cleanStr(env.AFFILIATE_VOD_PRIME_URL) || cleanStr(fileCfg.vod?.primeVideoUrl),
    },
  };
}

function isAlreadyWrappedAffiliateUrl(url: string): boolean {
  return (
    url.includes('ck.jp.ap.valuecommerce.com') ||
    url.includes('hb.afl.rakuten.co.jp') ||
    url.includes('af.moshimo.com')
  );
}

export function wrapYahooAffiliateUrl(targetUrl: string, config: AffiliateConfig): string {
  const trimmed = targetUrl.trim();
  if (!trimmed || isAlreadyWrappedAffiliateUrl(trimmed)) {
    return trimmed;
  }
  if (config.valueCommerceSid && config.valueCommercePid) {
    return `https://ck.jp.ap.valuecommerce.com/servlet/referral?sid=${encodeURIComponent(config.valueCommerceSid)}&pid=${encodeURIComponent(config.valueCommercePid)}&vc_url=${encodeURIComponent(trimmed)}`;
  }
  if (config.moshimoYahooAId) {
    return `https://af.moshimo.com/af/c/click?a_id=${encodeURIComponent(config.moshimoYahooAId)}&p_id=1225&pc_id=1925&pl_id=4061&url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}

export function wrapRakutenAffiliateUrl(targetUrl: string, config: AffiliateConfig): string {
  const trimmed = targetUrl.trim();
  if (!trimmed || isAlreadyWrappedAffiliateUrl(trimmed)) {
    return trimmed;
  }
  if (config.rakutenAffiliateId) {
    return `https://hb.afl.rakuten.co.jp/hgc/${encodeURIComponent(config.rakutenAffiliateId)}/?pc=${encodeURIComponent(trimmed)}&m=${encodeURIComponent(trimmed)}`;
  }
  if (config.moshimoRakutenAId) {
    return `https://af.moshimo.com/af/c/click?a_id=${encodeURIComponent(config.moshimoRakutenAId)}&p_id=54&pc_id=54&pl_id=616&url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}

export function buildAffiliateAmazonUrl(keyword: string, config: AffiliateConfig): string {
  const searchUrl = `https://www.amazon.co.jp/s?k=${encodeURIComponent(keyword)}`;
  if (config.amazonAssociateTag) {
    return `${searchUrl}&tag=${encodeURIComponent(config.amazonAssociateTag)}&linkCode=ll2&ref_=as_li_ss_tl`;
  }
  if (config.moshimoAmazonAId) {
    return `https://af.moshimo.com/af/c/click?a_id=${encodeURIComponent(config.moshimoAmazonAId)}&p_id=170&pc_id=185&pl_id=4062&url=${encodeURIComponent(searchUrl)}`;
  }
  return searchUrl;
}

export function buildAffiliatePrimeVideoUrl(animeTitle: string, config: AffiliateConfig): string {
  const query = animeTitle.trim();
  const searchUrl = `https://www.amazon.co.jp/s?k=${encodeURIComponent(query)}&i=instant-video`;
  if (config.amazonAssociateTag) {
    return `${searchUrl}&tag=${encodeURIComponent(config.amazonAssociateTag)}&linkCode=ll2&ref_=as_li_ss_tl`;
  }
  if (config.moshimoAmazonAId) {
    return `https://af.moshimo.com/af/c/click?a_id=${encodeURIComponent(config.moshimoAmazonAId)}&p_id=170&pc_id=185&pl_id=4062&url=${encodeURIComponent(searchUrl)}`;
  }
  return searchUrl;
}

export function buildCardAffiliateLinks(
  logicalName: string,
  setCode: string,
  cardNumber: string,
  evidenceUrl: string | null | undefined,
  config: AffiliateConfig,
): CardAffiliateLinks {
  const rawYahoo = buildYahooSearchUrl(logicalName, setCode, cardNumber);
  const rawRakuten = buildRakutenSearchUrl(logicalName, setCode, cardNumber);
  const amazonUrl = buildAffiliateAmazonUrl(
    `ポケモンカード ${logicalName} ${setCode} ${cardNumber}`,
    config,
  );

  let resolvedEvidence: string | null = evidenceUrl?.trim() ? evidenceUrl.trim() : null;
  if (resolvedEvidence && !isAlreadyWrappedAffiliateUrl(resolvedEvidence)) {
    if (/shopping\.yahoo\.co\.jp/i.test(resolvedEvidence)) {
      resolvedEvidence = wrapYahooAffiliateUrl(resolvedEvidence, config);
    } else if (/rakuten\.co\.jp/i.test(resolvedEvidence)) {
      resolvedEvidence = wrapRakutenAffiliateUrl(resolvedEvidence, config);
    }
  }

  return {
    evidenceUrl: resolvedEvidence,
    yahooUrl: wrapYahooAffiliateUrl(rawYahoo, config),
    rakutenUrl: wrapRakutenAffiliateUrl(rawRakuten, config),
    amazonUrl,
  };
}

export interface DeckCardBuyLinks {
  evidenceUrl: string | null;
  yahooUrl: string;
  amazonUrl: string;
  cardbellUrl: string;
  cardbellBeaconUrl?: string;
}

export function buildDeckCardBuyLinks(
  logicalName: string,
  setCode: string,
  _cardNumber: string,
  evidenceUrl: string | null | undefined,
  config: AffiliateConfig,
): DeckCardBuyLinks {
  const cleanSet =
    setCode && !/energy|basic/i.test(setCode) ? ` ${setCode.trim()}` : '';
  const shortQuery = `ポケカ ${logicalName}${cleanSet}`;
  const rawYahoo = `https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(shortQuery)}`;
  const amazonUrl = buildAffiliateAmazonUrl(shortQuery, config);

  let resolvedEvidence: string | null = evidenceUrl?.trim() ? evidenceUrl.trim() : null;
  if (resolvedEvidence && !isAlreadyWrappedAffiliateUrl(resolvedEvidence)) {
    if (/shopping\.yahoo\.co\.jp/i.test(resolvedEvidence)) {
      resolvedEvidence = wrapYahooAffiliateUrl(resolvedEvidence, config);
    } else if (/rakuten\.co\.jp/i.test(resolvedEvidence)) {
      resolvedEvidence = wrapRakutenAffiliateUrl(resolvedEvidence, config);
    }
  }

  return {
    evidenceUrl: resolvedEvidence,
    yahooUrl: wrapYahooAffiliateUrl(rawYahoo, config),
    amazonUrl,
    cardbellUrl: config.shops.cardbellUrl || 'https://www.ka-nabell.com/',
    cardbellBeaconUrl: config.shops.cardbellBeaconUrl || undefined,
  };
}

export function getBuybackAffiliateOffers(config: AffiliateConfig): BuybackAffiliateOffer[] {
  const offers: BuybackAffiliateOffer[] = [
    {
      id: 'toretoku',
      name: 'トレトク（宅配買取）',
      badge: 'まとめ売り向け',
      targetUser: '仕分けせずノーマル〜高レアを一括整理したい方',
      strength: '無料の宅配キットにスリーブ・ファイルごと詰めて送るだけ。査定進捗もマイページで確認可能。',
      ctaLabel: 'トレトクの宅配買取を見る',
      url: config.buyback.toretokuUrl || 'https://toretoku.jp/',
      beaconUrl: config.buyback.toretokuBeaconUrl || undefined,
      isAffiliateActive: Boolean(config.buyback.toretokuUrl),
    },
    {
      id: 'moetaku',
      name: 'もえたく！（宅配買取）',
      badge: '1点〜OK・事前査定',
      targetUser: 'ポケモンカード1点から事前査定・価格保証付きで売りたい方',
      strength: '申込時の価格保証や愛情買取キャンペーン等があり、納得してから売却判断しやすい。',
      ctaLabel: 'もえたく！公式買取を見る',
      url: config.buyback.moetakuUrl || 'https://www.netoff.co.jp/moetaku/pokemoncard/',
      beaconUrl: config.buyback.moetakuBeaconUrl || undefined,
      isAffiliateActive: Boolean(config.buyback.moetakuUrl),
    },
    {
      id: 'bookoff',
      name: 'ブックオフ（公式宅配買取）',
      badge: '大手安心・まとめて整理',
      targetUser: '大手サービスの宅配買取でトレカや周辺アイテムを手軽に売りたい方',
      strength: '送料・手数料無料で自宅から発送でき、大手ならではの安心感と手軽さが強み。',
      ctaLabel: 'ブックオフ宅配買取を見る',
      url: config.buyback.bookoffUrl || 'https://www.bookoffonline.co.jp/files/sell/sell_top.html',
      beaconUrl: config.buyback.bookoffBeaconUrl || undefined,
      isAffiliateActive: Boolean(config.buyback.bookoffUrl),
    },
    {
      id: 'cardbell',
      name: 'カーナベル（専門通販・買取）',
      badge: 'トレカ専門店・購入/売却',
      targetUser: '状態ランク別での購入やトレカ専門店での売却・買い替えを行いたい方',
      strength: '丁寧な状態ランク管理と迅速配送で人気のトレカ専門通販。環境デッキパーツ探しにも好適。',
      ctaLabel: 'カーナベル公式サイトを見る',
      url: config.shops.cardbellUrl || 'https://www.ka-nabell.com/',
      beaconUrl: config.shops.cardbellBeaconUrl || undefined,
      isAffiliateActive: Boolean(config.shops.cardbellUrl),
    },
  ];

  if (config.buyback.surugayaUrl) {
    offers.push({
      id: 'surugaya',
      name: '駿河屋（あんしん買取）',
      badge: '1枚高額向け',
      targetUser: 'SAR・旧裏・鑑定品などを1枚ごとの見積りで売りたい方',
      strength: '事前見積りで高額帯の買取価格を把握しやすく、高レア単品の売却比較に定番。',
      ctaLabel: '駿河屋のポケカ買取相場を見る',
      url: config.buyback.surugayaUrl,
      isAffiliateActive: true,
    });
  }

  if (config.buyback.yuyuteiUrl) {
    offers.push({
      id: 'yuyutei',
      name: '遊々亭（ポケカ買取）',
      badge: '相場基準・ポイント特典',
      targetUser: '環境カードやSR/SARをスピード現金化したい方',
      strength: '全カードの買取表が常時公開されており、メンバー登録＋ポイント受取時の上乗せ特典が強力。',
      ctaLabel: '遊々亭の最新買取表を見る',
      url: config.buyback.yuyuteiUrl,
      isAffiliateActive: true,
    });
  }

  return offers;
}

/**
 * Returns ONLY active (configured) A8.net / affiliate buyback & specialty shop offers
 * tailored to Anime, Game, or Cross-domain articles.
 */
export function getMediaBuybackAffiliateOffers(
  config: AffiliateConfig,
  domain: 'anime' | 'game' | 'cross',
): BuybackAffiliateOffer[] {
  const result: BuybackAffiliateOffer[] = [];

  if (config.buyback.bookoffUrl) {
    result.push({
      id: 'bookoff',
      name: 'ブックオフ（公式宅配買取）',
      badge: domain === 'anime' ? '漫画・アニメ円盤OK' : domain === 'game' ? 'ゲームソフト・本体OK' : '漫画・ゲーム・トレカOK',
      targetUser:
        domain === 'anime'
          ? '読み終えた原作コミック・Blu-ray/DVDをまとめて整理したい方'
          : domain === 'game'
            ? '遊び終えたSwitch/PS5ソフトやゲーム機を手軽に売りたい方'
            : 'コミック・円盤・ゲーム・トレカを一括で整理したい方',
      strength: '送料・手数料無料で自宅集荷に対応。大手ならではの安心感でジャンル横断のまとめ売りに最適。',
      ctaLabel: 'ブックオフ公式宅配買取を見る',
      url: config.buyback.bookoffUrl,
      beaconUrl: config.buyback.bookoffBeaconUrl || undefined,
      isAffiliateActive: true,
    });
  }

  if ((domain === 'anime' || domain === 'cross') && config.buyback.moetakuUrl) {
    result.push({
      id: 'moetaku',
      name: 'もえたく！（フィギュア・アニメ買取）',
      badge: 'フィギュア・グッズ特化',
      targetUser: 'アニメフィギュア・抱き枕・一番くじ・トレカを事前査定で売りたい方',
      strength: '1点からの事前査定＆価格保証に対応。愛情買取・まとめ売りボーナス等のキャンペーンが豊富。',
      ctaLabel: 'もえたく！公式買取を見る',
      url: config.buyback.moetakuUrl,
      beaconUrl: config.buyback.moetakuBeaconUrl || undefined,
      isAffiliateActive: true,
    });
  }

  if (domain === 'cross' && config.buyback.toretokuUrl) {
    result.push({
      id: 'toretoku',
      name: 'トレトク（トレカ宅配買取）',
      badge: 'トレカまとめ売り向け',
      targetUser: 'ポケカ等を仕分けせずファイル・スリーブごと整理したい方',
      strength: '無料宅配キットで一括発送可能。査定明細をマイページで確認できる。',
      ctaLabel: 'トレトクの宅配買取を見る',
      url: config.buyback.toretokuUrl,
      beaconUrl: config.buyback.toretokuBeaconUrl || undefined,
      isAffiliateActive: true,
    });
  }

  if (domain === 'cross' && config.shops.cardbellUrl) {
    result.push({
      id: 'cardbell',
      name: 'カーナベル（トレカ専門通販・買取）',
      badge: 'トレカ専門店',
      targetUser: '状態ランク別での購入や専門店での売却・買い替えを行いたい方',
      strength: '丁寧な状態管理と迅速配送で人気のトレカ専門ショップ。デッキパーツ購入にも最適。',
      ctaLabel: 'カーナベル公式サイトを見る',
      url: config.shops.cardbellUrl,
      beaconUrl: config.shops.cardbellBeaconUrl || undefined,
      isAffiliateActive: true,
    });
  }

  return result;
}

export function getProtectionGearOffers(
  config: AffiliateConfig,
  variant: 'collectible' | 'deck' = 'collectible',
): ProtectionGearOffer[] {
  const specs =
    variant === 'deck'
      ? [
          {
            id: 'inner-over-sleeve',
            name: 'トレカ インナースリーブ＋オーバースリーブ（63×88mm対応）',
            badge: 'デッキ保護の基本',
            description: '高額デッキパーツを擦れ・白欠けから守る多重スリーブ構成の必須アイテム。',
            keyword: 'ポケモンカード インナースリーブ カドまる 63×88',
          },
          {
            id: 'deck-case',
            name: '大容量ダブルデッキケース（仕切り・ダイス収納付き）',
            badge: '大会持ち運び',
            description: '多重スリーブ60枚×2デッキやダメカン・コインをまとめて安全に持ち運び可能。',
            keyword: 'トレカ ダブルデッキケース 大容量',
          },
          {
            id: 'card-binder',
            name: '9ポケット カードバインダー / ファスナーファイル',
            badge: '汎用パーツ管理',
            description: '汎用UR・SR・ACE SPECを傷つけず一覧管理でき、入れ替え時の時短に最適。',
            keyword: 'トレカ ファイル 9ポケット ファスナー',
          },
        ]
      : [
          {
            id: 'magnetic-loader',
            name: 'UVカット マグネットローダー（35pt / レギュラーサイズ対応）',
            badge: '高額カード必須',
            description: '紫外線による色褪せ（日焼け減額）と折れを防ぐ硬質保護ケースの定番。',
            keyword: 'トレカ マグネットローダー 35pt UVカット',
          },
          {
            id: 'psa-case',
            name: 'PSA / ARS 鑑定ケース用 UVカットアクリルフレーム・保護スリーブ',
            badge: '鑑定品保管',
            description: 'PSA10・ARS10+スラブのケース擦れ・ホコリを防ぎつつディスプレイ可能。',
            keyword: 'PSA 鑑定ケース UVカット フレーム スリーブ',
          },
          {
            id: 'dry-box',
            name: 'トレカ保管用 ドライボックス / 防湿庫（湿度管理）',
            badge: '湿気・反り対策',
            description: 'SR・SAR特有の湿度によるホイル反りを抑え、美品評価を維持するための保管環境。',
            keyword: 'トレカ 防湿庫 ドライボックス 乾燥剤',
          },
        ];

  return specs.map((item) => ({
    id: item.id,
    name: item.name,
    badge: item.badge,
    description: item.description,
    amazonUrl: buildAffiliateAmazonUrl(item.keyword, config),
    rakutenUrl: wrapRakutenAffiliateUrl(
      `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(item.keyword)}/`,
      config,
    ),
    yahooUrl: wrapYahooAffiliateUrl(
      `https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(item.keyword)}`,
      config,
    ),
  }));
}

export function getVodAffiliateOffers(config: AffiliateConfig): VodAffiliateOffer[] {
  const vod = config.vod ?? { dmmTvUrl: '', uNextUrl: '', dAnimeUrl: '', primeVideoUrl: '' };
  return [
    {
      id: 'unext',
      name: 'U-NEXT',
      badge: '見放題作品数トップ級',
      strength: '最新アニメから劇場版・過去名作まで幅広くカバーし、原作コミックの同時購入にも対応。',
      ctaLabel: 'U-NEXTで配信を確認',
      url: vod.uNextUrl || 'https://video.unext.jp/',
      isAffiliateActive: Boolean(vod.uNextUrl),
    },
    {
      id: 'danime',
      name: 'dアニメストア',
      badge: 'アニメ特化・コスパ',
      strength: '地上波同時・最速先行配信に強く、今期アニメの追いかけ視聴をコスパ良く楽しみたい方向け。',
      ctaLabel: 'dアニメストアで確認',
      url: vod.dAnimeUrl || 'https://animestore.docomo.ne.jp/',
      isAffiliateActive: Boolean(vod.dAnimeUrl),
    },
    {
      id: 'dmmtv',
      name: 'DMM TV',
      badge: '新作アニメ網羅・低価格',
      strength: '新作テレビアニメの見放題網羅性が高く、声優番組や2.5次元作品もまとめて視聴可能。',
      ctaLabel: 'DMM TVで配信を確認',
      url: vod.dmmTvUrl || 'https://tv.dmm.com/vod/',
      isAffiliateActive: Boolean(vod.dmmTvUrl),
    },
    {
      id: 'prime',
      name: 'Amazon Prime Video',
      badge: '独占配信あり',
      strength: '独占見放題タイトルや劇場アニメが充実し、Prime会員特典とあわせて手軽に利用可能。',
      ctaLabel: 'Prime Videoで確認',
      url: vod.primeVideoUrl || 'https://www.amazon.co.jp/Prime-Video/',
      isAffiliateActive: Boolean(vod.primeVideoUrl),
    },
  ];
}

export function hasAmazonAffiliate(config: AffiliateConfig): boolean {
  return Boolean(config.amazonAssociateTag || config.moshimoAmazonAId);
}

export function hasYahooAffiliate(config: AffiliateConfig): boolean {
  return Boolean(
    (config.valueCommerceSid && config.valueCommercePid) || config.moshimoYahooAId,
  );
}

export function hasRakutenAffiliate(config: AffiliateConfig): boolean {
  return Boolean(config.rakutenAffiliateId || config.moshimoRakutenAId);
}

export function getActiveVodAffiliateOffers(config: AffiliateConfig): VodAffiliateOffer[] {
  return getVodAffiliateOffers(config).filter((offer) => offer.isAffiliateActive);
}

export function getGamingGearOffers(config: AffiliateConfig): GamingGearOffer[] {
  const specs = [
    {
      id: 'gaming-headset',
      name: 'ゲーミングヘッドセット（定位感・軽量）',
      badge: 'FPS・配信視聴',
      description: '足音や演出音をクリアに聴き取れる定番ヘッドセット。長時間プレイでも疲れにくいモデルを比較。',
      keyword: 'ゲーミングヘッドセット 軽量 FPS',
    },
    {
      id: 'pc-controller',
      name: 'PC / Switch対応 ワイヤレスコントローラー',
      badge: 'Steam推奨',
      description: 'アクション・RPG・インディー名作を快適に遊ぶための定番ゲームパッド。',
      keyword: 'Steam コントローラー ワイヤレス',
    },
    {
      id: 'nvme-ssd',
      name: 'NVMe M.2 SSD（ゲーム容量拡張）',
      badge: 'ロード高速化',
      description: '大型新作・体験版のインストール容量不足と読み込み時間を一気に改善する高速SSD。',
      keyword: 'NVMe SSD 2TB ヒートシンク ゲーム',
    },
  ];

  return specs.map((item) => ({
    id: item.id,
    name: item.name,
    badge: item.badge,
    description: item.description,
    amazonUrl: buildAffiliateAmazonUrl(item.keyword, config),
    yahooUrl: wrapYahooAffiliateUrl(
      `https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(item.keyword)}`,
      config,
    ),
  }));
}

/**
 * Rakuten Web Service Terms Art. 10 compliant isolated product block:
 * Contains ONLY Rakuten affiliate link — NEVER mixes Amazon/Yahoo links in the same card.
 */
export function buildIsolatedRakutenSectionHtml(
  title: string,
  keyword: string,
  config: AffiliateConfig,
): string {
  const escape = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  const rakutenUrl = wrapRakutenAffiliateUrl(
    `https://search.rakuten.co.jp/search/mall/${encodeURIComponent(keyword)}/`,
    config,
  );
  return `<div data-affiliate-isolated="rakuten" style="margin:16px 0;padding:12px 14px;background:#fff5f5;border:1px solid #fecaca;border-left:4px solid #bf0000;border-radius:8px;">
  <div style="font-size:11px;font-weight:700;color:#991b1b;margin-bottom:4px;">PR / 楽天市場 専用検索枠（他社EC非混載）</div>
  <div style="font-size:13.5px;font-weight:800;color:#1e293b;margin-bottom:8px;">${escape(title)}</div>
  <a href="${escape(rakutenUrl)}" target="_blank" rel="sponsored nofollow noopener noreferrer" style="display:inline-block;padding:7px 16px;background:#bf0000;color:#ffffff;border-radius:6px;font-size:12.5px;font-weight:700;text-decoration:none;">楽天市場で「${escape(keyword)}」を探す</a>
</div>`;
}
