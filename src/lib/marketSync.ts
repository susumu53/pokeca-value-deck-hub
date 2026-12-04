import {
  BookoffBuybackItem,
  GradedPriceEntry,
  GradeType,
  LiveMarketSnapshotEntry,
  MarketEvidence,
  PhysicalCard,
  ShopListingOffer,
} from '@/types/domain';

export interface SelectedMarketMatch {
  shopName: string;
  minPrice: number;
  medianPrice?: number;
  maxPrice?: number;
  evidenceUrl: string;
  thumbnailUrl: string | null;
  itemCount: number;
  matchedItemName: string;
  listings?: ShopListingOffer[];
}

export type SelectedRakutenMatch = SelectedMarketMatch;

const NOISE_KEYWORDS = [
  'オリパ',
  'くじ',
  '福袋',
  'スリーブ',
  'デッキシールド',
  'プレイマット',
  '未開封',
  '1box',
  '1パック',
  'パック販売',
  '傷あり',
  'キズあり',
  '傷有',
  'キズ有',
  '傷有り',
  'キズ有り',
  '状態b',
  '状態c',
  '状態d',
  'ランクb',
  'ランクc',
  '訳あり',
  'ジャンク',
  'ダメージ品',
  'psa10',
  'ars10',
  'bgs10',
  '枚セット',
  'まとめ売り',
  '引退',
  '英語版',
  '海外版',
  '中国語',
  '韓国語',
  'プロキシ',
  'レプリカ',
  'オリカ',
  'ディスプレイフレーム',
  'アクリルフレーム',
  'ローダー',
  'マグネットホルダー',
  'カードケース',
  'デッキケース',
];

function extractThumbnailUrl(rawMediumUrls: unknown): string | null {
  if (!Array.isArray(rawMediumUrls) || rawMediumUrls.length === 0) {
    return null;
  }
  const first = rawMediumUrls[0];
  if (typeof first === 'string' && first.startsWith('http')) {
    return first;
  }
  if (first && typeof first === 'object' && 'imageUrl' in first) {
    const url = (first as { imageUrl?: unknown }).imageUrl;
    if (typeof url === 'string' && url.startsWith('http')) {
      return url;
    }
  }
  return null;
}

function extractYahooThumbnailUrl(hit: Record<string, unknown>): string | null {
  const exImage = hit.exImage as { url?: unknown } | undefined;
  if (exImage && typeof exImage.url === 'string' && exImage.url.startsWith('http')) {
    return exImage.url;
  }
  const image = hit.image as { medium?: unknown; small?: unknown } | undefined;
  if (image && typeof image.medium === 'string' && image.medium.startsWith('http')) {
    return image.medium;
  }
  if (image && typeof image.small === 'string' && image.small.startsWith('http')) {
    return image.small;
  }
  return null;
}

function normalizeText(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesYahooCardNumber(
  normalizedTitle: string,
  expectedCardNumber: string,
  setCode?: string,
): boolean {
  const normalizedNumber = normalizeText(expectedCardNumber);
  if (!normalizedNumber) return true;
  if (normalizedTitle.includes(normalizedNumber)) {
    return true;
  }

  const normalizedSet = setCode ? normalizeText(setCode) : '';
  if (!normalizedSet || !normalizedTitle.includes(normalizedSet)) {
    return false;
  }

  const leftRaw = normalizedNumber.split('/')[0] ?? '';
  if (!leftRaw) return false;
  const trimmed = leftRaw.replace(/^0+/, '') || '0';
  const padded3 = trimmed.padStart(3, '0');
  const variants = Array.from(new Set([leftRaw, trimmed, padded3]));
  const pattern = new RegExp(`(?:^|[^0-9])(?:${variants.map(escapeRegExp).join('|')})(?:[^0-9]|$)`);
  return pattern.test(normalizedTitle);
}

function finalizeMatchedCandidates(candidates: SelectedMarketMatch[]): SelectedMarketMatch | null {
  if (candidates.length === 0) {
    return null;
  }
  candidates.sort((a, b) => a.minPrice - b.minPrice);
  const prices = candidates.map((c) => c.minPrice);
  const midIdx = Math.floor(prices.length / 2);
  const medianPrice =
    prices.length % 2 === 1
      ? prices[midIdx]
      : Math.round((prices[midIdx - 1] + prices[midIdx]) / 2);
  const maxPrice = prices[prices.length - 1];

  const seenShops = new Set<string>();
  const listings: ShopListingOffer[] = [];
  for (const c of candidates) {
    const key = normalizeText(c.shopName);
    if (seenShops.has(key)) continue;
    seenShops.add(key);
    listings.push({
      shopName: c.shopName,
      price: c.minPrice,
      url: c.evidenceUrl,
      matchedItemName: c.matchedItemName,
    });
    if (listings.length >= 5) break;
  }

  return {
    ...candidates[0],
    medianPrice,
    maxPrice,
    itemCount: candidates.length,
    listings,
  };
}

export function selectBestRakutenItem(
  rawItems: unknown[],
  expectedCardName: string,
  expectedCardNumber: string,
): SelectedMarketMatch | null {
  const normalizedName = normalizeText(expectedCardName);
  const normalizedNumber = normalizeText(expectedCardNumber);

  const candidates: SelectedMarketMatch[] = [];

  for (const wrapper of rawItems) {
    if (!wrapper || typeof wrapper !== 'object') continue;
    const item =
      'Item' in wrapper && wrapper.Item && typeof wrapper.Item === 'object'
        ? (wrapper.Item as Record<string, unknown>)
        : (wrapper as Record<string, unknown>);

    const itemName = typeof item.itemName === 'string' ? item.itemName : '';
    const itemPrice = typeof item.itemPrice === 'number' ? item.itemPrice : Number(item.itemPrice);
    const availability = item.availability === undefined ? 1 : Number(item.availability);
    const shopName = typeof item.shopName === 'string' ? item.shopName : '楽天市場ショップ';
    const itemUrl = typeof item.itemUrl === 'string' ? item.itemUrl : '';
    const affiliateUrl = typeof item.affiliateUrl === 'string' ? item.affiliateUrl : '';

    if (!itemName || !Number.isFinite(itemPrice) || itemPrice <= 0 || availability !== 1) {
      continue;
    }

    const normalizedTitle = normalizeText(itemName);
    if (NOISE_KEYWORDS.some((kw) => normalizedTitle.includes(kw))) {
      continue;
    }

    if (!normalizedTitle.includes(normalizedName)) {
      continue;
    }

    // 型番指定がある場合、別型番の誤混入を防ぐため型番または無記載チェック
    if (normalizedNumber && !normalizedTitle.includes(normalizedNumber)) {
      continue;
    }

    const evidenceUrl = affiliateUrl || itemUrl;
    if (!evidenceUrl) continue;

    candidates.push({
      shopName,
      minPrice: Math.round(itemPrice),
      evidenceUrl,
      thumbnailUrl: extractThumbnailUrl(item.mediumImageUrls),
      itemCount: 1,
      matchedItemName: itemName,
    });
  }

  return finalizeMatchedCandidates(candidates);
}

export function selectBestYahooItem(
  rawHits: unknown[],
  expectedCardName: string,
  expectedCardNumber: string,
  options?: { setCode?: string; rarity?: string; isBasicEnergy?: boolean },
): SelectedMarketMatch | null {
  const normalizedName = normalizeText(expectedCardName);
  const candidates: SelectedMarketMatch[] = [];

  for (const raw of rawHits) {
    if (!raw || typeof raw !== 'object') continue;
    const hit = raw as Record<string, unknown>;

    const itemName = typeof hit.name === 'string' ? hit.name : '';
    const itemPrice = typeof hit.price === 'number' ? hit.price : Number(hit.price);
    const inStock = hit.inStock !== false;
    const itemUrl = typeof hit.url === 'string' ? hit.url : '';
    const sellerObj = hit.seller as { name?: unknown } | undefined;
    const shopName =
      sellerObj && typeof sellerObj.name === 'string' && sellerObj.name.trim()
        ? sellerObj.name.trim()
        : 'Yahoo!ショッピング';

    if (!itemName || !Number.isFinite(itemPrice) || itemPrice <= 0 || !inStock || !itemUrl) {
      continue;
    }

    const normalizedTitle = normalizeText(itemName);
    if (NOISE_KEYWORDS.some((kw) => normalizedTitle.includes(kw))) {
      continue;
    }

    if (!normalizedTitle.includes(normalizedName)) {
      continue;
    }

    const hasMasterBallWord =
      normalizedTitle.includes('マスターボール') || normalizedTitle.includes('マスボ');
    if (options?.rarity === 'MASTER_BALL') {
      if (!hasMasterBallWord) continue;
    } else if (hasMasterBallWord) {
      continue;
    }

    if (!options?.isBasicEnergy && !matchesYahooCardNumber(normalizedTitle, expectedCardNumber, options?.setCode)) {
      continue;
    }

    candidates.push({
      shopName,
      minPrice: Math.round(itemPrice),
      evidenceUrl: itemUrl,
      thumbnailUrl: extractYahooThumbnailUrl(hit),
      itemCount: 1,
      matchedItemName: itemName,
    });
  }

  return finalizeMatchedCandidates(candidates);
}

export function mergePhysicalCardWithSnapshot(
  card: PhysicalCard,
  snapshotEntry?: LiveMarketSnapshotEntry,
  bookoffMatch?: BookoffBuybackItem | null,
): PhysicalCard {
  const validBookoffPrice = (shopMin: number | null): number | null => {
    if (!bookoffMatch || !(bookoffMatch.buybackPrice > 0)) return null;
    if (shopMin !== null && shopMin > 0 && bookoffMatch.buybackPrice >= shopMin * 1.15) {
      return null;
    }
    return bookoffMatch.buybackPrice;
  };

  if (!snapshotEntry) {
    const bookoffBid = validBookoffPrice(card.ungraded.shopMinPrice);
    const demoEvidence: MarketEvidence = {
      isLive: false,
      sourceType: 'demo_seed',
      shopName: null,
      evidenceUrl: null,
      thumbnailUrl: null,
      fetchedAt: null,
      note: 'MVPデモ試算値（Yahoo!ショッピング・楽天APIまたはCSV同期を実行すると実測価格・画像・根拠リンクへ自動切替されます）',
      ...(bookoffBid !== null
        ? {
            buybackSource: 'BOOKOFF公式高価買取リスト',
            buybackEvidenceUrl: 'https://www.bookoff.co.jp/selllist/tcg/index.html',
          }
        : {}),
    };

    return {
      ...card,
      ungraded: {
        ...card.ungraded,
        buybackMaxPrice: bookoffBid ?? card.ungraded.buybackMaxPrice,
      },
      marketEvidence: demoEvidence,
    };
  }

  const hasLiveShopMin =
    snapshotEntry.shopMinPrice !== undefined &&
    snapshotEntry.shopMinPrice !== null &&
    snapshotEntry.shopMinPrice > 0;

  const nextShopMin =
    snapshotEntry.shopMinPrice !== undefined ? snapshotEntry.shopMinPrice : card.ungraded.shopMinPrice;

  let nextFleaMedian =
    snapshotEntry.fleaMarketMedian !== undefined
      ? snapshotEntry.fleaMarketMedian
      : card.ungraded.fleaMarketMedian;

  if (snapshotEntry.fleaMarketMedian === undefined && hasLiveShopMin && nextShopMin !== null) {
    const seedFlea = card.ungraded.fleaMarketMedian;
    if (seedFlea === null || seedFlea > nextShopMin * 1.3 || seedFlea < nextShopMin * 0.45) {
      nextFleaMedian = snapshotEntry.shopMedianPrice ?? null;
    }
  }

  let nextBuybackMax =
    snapshotEntry.buybackMaxPrice !== undefined
      ? snapshotEntry.buybackMaxPrice
      : card.ungraded.buybackMaxPrice;

  if (snapshotEntry.buybackMaxPrice === undefined && hasLiveShopMin && nextShopMin !== null) {
    const seedBid = card.ungraded.buybackMaxPrice;
    if (seedBid !== null && (seedBid >= nextShopMin * 0.92 || seedBid < nextShopMin * 0.25)) {
      nextBuybackMax = null;
    }
  }

  const bookoffBid = validBookoffPrice(nextShopMin);
  if (bookoffBid !== null && snapshotEntry.buybackMaxPrice === undefined) {
    nextBuybackMax = bookoffBid;
  }

  const nextStock =
    snapshotEntry.stockCount !== undefined ? snapshotEntry.stockCount : card.ungraded.stockCount;

  let nextGraded: Partial<Record<GradeType, GradedPriceEntry>> = card.graded;
  if (hasLiveShopMin && nextShopMin !== null) {
    const filtered: Partial<Record<GradeType, GradedPriceEntry>> = {};
    for (const [gradeKey, entry] of Object.entries(card.graded) as [GradeType, GradedPriceEntry][]) {
      const refPrice = entry.fleaMarketMedian ?? entry.shopMinPrice;
      if (refPrice !== null && refPrice > nextShopMin * 1.05) {
        filtered[gradeKey] = entry;
      }
    }
    nextGraded = filtered;
  }

  const liveEvidence: MarketEvidence = {
    isLive: true,
    sourceType: snapshotEntry.sourceType,
    shopName: snapshotEntry.shopName,
    evidenceUrl: snapshotEntry.evidenceUrl,
    thumbnailUrl: snapshotEntry.thumbnailUrl,
    fetchedAt: snapshotEntry.fetchedAt,
    note: snapshotEntry.note,
    shopMedianPrice: snapshotEntry.shopMedianPrice ?? null,
    shopMaxPrice: snapshotEntry.shopMaxPrice ?? null,
    shopListings: snapshotEntry.shopListings,
    ...(bookoffBid !== null && snapshotEntry.buybackMaxPrice === undefined
      ? {
          buybackSource: 'BOOKOFF公式高価買取リスト',
          buybackEvidenceUrl: 'https://www.bookoff.co.jp/selllist/tcg/index.html',
        }
      : {}),
  };

  return {
    ...card,
    updatedAt: snapshotEntry.fetchedAt,
    ungraded: {
      ...card.ungraded,
      shopMinPrice: nextShopMin,
      fleaMarketMedian: nextFleaMedian,
      buybackMaxPrice: nextBuybackMax,
      stockCount: nextStock,
    },
    graded: nextGraded,
    marketEvidence: liveEvidence,
  };
}

export function buildAmazonSearchUrl(
  logicalName: string,
  setCode: string,
  cardNumber: string,
  associateTag?: string,
): string {
  const query = encodeURIComponent(`ポケモンカード ${logicalName} ${setCode} ${cardNumber}`);
  const cleanTag = associateTag?.trim();
  if (cleanTag) {
    return `https://www.amazon.co.jp/s?k=${query}&tag=${encodeURIComponent(cleanTag)}`;
  }
  return `https://www.amazon.co.jp/s?k=${query}`;
}

export function buildRakutenSearchUrl(
  logicalName: string,
  setCode: string,
  cardNumber: string,
): string {
  const query = encodeURIComponent(`ポケモンカード ${logicalName} ${setCode} ${cardNumber}`);
  return `https://search.rakuten.co.jp/search/mall/${query}/`;
}

export function buildYahooSearchUrl(
  logicalName: string,
  setCode: string,
  cardNumber: string,
): string {
  const query = encodeURIComponent(`ポケモンカード ${logicalName} ${setCode} ${cardNumber}`);
  return `https://shopping.yahoo.co.jp/search?p=${query}`;
}
