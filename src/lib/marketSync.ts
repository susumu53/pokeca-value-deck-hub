import {
  LiveMarketSnapshotEntry,
  MarketEvidence,
  PhysicalCard,
} from '@/types/domain';

export interface SelectedRakutenMatch {
  shopName: string;
  minPrice: number;
  evidenceUrl: string;
  thumbnailUrl: string | null;
  itemCount: number;
  matchedItemName: string;
}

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
  '訳あり',
  'ジャンク',
  'ダメージ品',
  'psa10',
  'ars10',
  'bgs10',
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

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

export function selectBestRakutenItem(
  rawItems: unknown[],
  expectedCardName: string,
  expectedCardNumber: string,
): SelectedRakutenMatch | null {
  const normalizedName = normalizeText(expectedCardName);
  const normalizedNumber = normalizeText(expectedCardNumber);

  const candidates: SelectedRakutenMatch[] = [];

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

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => a.minPrice - b.minPrice);
  return {
    ...candidates[0],
    itemCount: candidates.length,
  };
}

export function mergePhysicalCardWithSnapshot(
  card: PhysicalCard,
  snapshotEntry?: LiveMarketSnapshotEntry,
): PhysicalCard {
  if (!snapshotEntry) {
    const demoEvidence: MarketEvidence = {
      isLive: false,
      sourceType: 'demo_seed',
      shopName: null,
      evidenceUrl: null,
      thumbnailUrl: null,
      fetchedAt: null,
      note: 'MVPデモ試算値（楽天APIまたはCSV同期を実行すると実測価格・画像・根拠リンクへ自動切替されます）',
    };

    return {
      ...card,
      marketEvidence: demoEvidence,
    };
  }

  const nextShopMin =
    snapshotEntry.shopMinPrice !== undefined ? snapshotEntry.shopMinPrice : card.ungraded.shopMinPrice;
  const nextFleaMedian =
    snapshotEntry.fleaMarketMedian !== undefined
      ? snapshotEntry.fleaMarketMedian
      : card.ungraded.fleaMarketMedian;
  const nextBuybackMax =
    snapshotEntry.buybackMaxPrice !== undefined
      ? snapshotEntry.buybackMaxPrice
      : card.ungraded.buybackMaxPrice;
  const nextStock =
    snapshotEntry.stockCount !== undefined ? snapshotEntry.stockCount : card.ungraded.stockCount;

  const liveEvidence: MarketEvidence = {
    isLive: true,
    sourceType: snapshotEntry.sourceType,
    shopName: snapshotEntry.shopName,
    evidenceUrl: snapshotEntry.evidenceUrl,
    thumbnailUrl: snapshotEntry.thumbnailUrl,
    fetchedAt: snapshotEntry.fetchedAt,
    note: snapshotEntry.note,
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
