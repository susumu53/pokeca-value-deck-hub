export interface MarketplacePayout {
  id: 'yahoo-fleamarket' | 'magi' | 'snkrdunk' | 'rakuma' | 'yahoo-auction' | 'mercari';
  name: string;
  feeRatePct: number;
  feeRateNote: string;
  feeAmount: number;
  shippingCost: number;
  transferFee: number;
  netPayout: number;
}

export interface BuybackChannelGuide {
  id: string;
  name: string;
  targetUser: string;
  strength: string;
}

export interface PayoutSimulationResult {
  salePrice: number;
  buybackMaxPrice: number;
  platforms: MarketplacePayout[];
  bestFleaPlatform: MarketplacePayout;
  worstFleaPlatform: MarketplacePayout;
  spreadBetweenBestAndWorstFlea: number;
  differenceVsBuyback: number;
  recommendationType: 'flea' | 'buyback';
  recommendationReason: string;
  buybackGuides: BuybackChannelGuide[];
}

interface MarketplaceRule {
  id: MarketplacePayout['id'];
  name: string;
  feeRatePct: number;
  feeRateNote: string;
  defaultShipping: number;
  transferFee: number;
}

const MARKETPLACE_RULES: readonly MarketplaceRule[] = [
  {
    id: 'yahoo-fleamarket',
    name: 'Yahoo!フリマ',
    feeRatePct: 5.0,
    feeRateNote: '販売手数料 5%（2026年10月確認基準）',
    defaultShipping: 210,
    transferFee: 0,
  },
  {
    id: 'rakuma',
    name: '楽天ラクマ',
    feeRatePct: 6.0,
    feeRateNote: '販売手数料 4.5〜10%（販売回数実績により変動・試算値6%）',
    defaultShipping: 180,
    transferFee: 210,
  },
  {
    id: 'magi',
    name: 'magi（トレカ特化）',
    feeRatePct: 7.0,
    feeRateNote: '販売手数料 7%',
    defaultShipping: 210,
    transferFee: 220,
  },
  {
    id: 'snkrdunk',
    name: 'スニーカーダンク',
    feeRatePct: 7.5,
    feeRateNote: '販売手数料 7.0〜9.5%（会員ランク等により変動・試算値7.5%）',
    defaultShipping: 660,
    transferFee: 250,
  },
  {
    id: 'yahoo-auction',
    name: 'ヤフオク!',
    feeRatePct: 10.0,
    feeRateNote: '落札システム利用料 10%',
    defaultShipping: 210,
    transferFee: 0,
  },
  {
    id: 'mercari',
    name: 'メルカリ',
    feeRatePct: 10.0,
    feeRateNote: '販売手数料 10%',
    defaultShipping: 210,
    transferFee: 200,
  },
] as const;

export const BUYBACK_GUIDES: BuybackChannelGuide[] = [
  {
    id: 'toretoku',
    name: 'トレトク（宅配買取）',
    targetUser: '汎用カードやノーマルを仕分けせずまとめて整理したい方',
    strength: '無料宅配キットでスリーブ・ファイルごと送付でき、大量処分に好適（PR）',
  },
  {
    id: 'moetaku',
    name: 'もえたく！（宅配買取）',
    targetUser: 'ポケモンカード1点から事前査定・価格保証付きで売りたい方',
    strength: '減額根拠の確認や愛情買取キャンペーン等、納得して売却しやすい（PR）',
  },
  {
    id: 'bookoff',
    name: 'ブックオフ（公式宅配買取）',
    targetUser: '大手サービスの宅配買取でトレカや周辺品を手軽に整理したい方',
    strength: '送料・手数料無料で自宅から発送でき、大手ならではの安心感がある（PR）',
  },
  {
    id: 'cardbell',
    name: 'カーナベル（専門通販・買取）',
    targetUser: '美品ランク別購入や専門店での買取・買い替えを行いたい方',
    strength: '丁寧な状態ランク管理とスピード発送で人気のトレカ専門ショップ（PR）',
  },
];

export function simulatePayouts(
  rawSalePrice: number,
  rawBuybackMaxPrice: number,
  shippingOverride?: number,
): PayoutSimulationResult {
  const salePrice = Number.isFinite(rawSalePrice) ? Math.max(0, Math.round(rawSalePrice)) : 0;
  const buybackMaxPrice = Number.isFinite(rawBuybackMaxPrice)
    ? Math.max(0, Math.round(rawBuybackMaxPrice))
    : 0;

  const platforms: MarketplacePayout[] = MARKETPLACE_RULES.map((rule) => {
    const feeAmount = Math.round((salePrice * rule.feeRatePct) / 100);
    const shipping =
      salePrice === 0
        ? 0
        : shippingOverride !== undefined
          ? Math.max(0, Math.round(shippingOverride))
          : rule.defaultShipping;
    const transferFee = salePrice === 0 ? 0 : rule.transferFee;
    const netPayout = Math.max(0, salePrice - feeAmount - shipping - transferFee);

    return {
      id: rule.id,
      name: rule.name,
      feeRatePct: rule.feeRatePct,
      feeRateNote: rule.feeRateNote,
      feeAmount,
      shippingCost: shipping,
      transferFee,
      netPayout,
    };
  }).sort((a, b) => b.netPayout - a.netPayout);

  const bestFleaPlatform = platforms[0];
  const worstFleaPlatform = platforms[platforms.length - 1];
  const spreadBetweenBestAndWorstFlea = bestFleaPlatform.netPayout - worstFleaPlatform.netPayout;
  const differenceVsBuyback = bestFleaPlatform.netPayout - buybackMaxPrice;

  const buybackAdvantageThreshold = Math.max(100, Math.round(salePrice * 0.08));
  const recommendationType =
    buybackMaxPrice > 0 && differenceVsBuyback <= buybackAdvantageThreshold ? 'buyback' : 'flea';

  const recommendationReason =
    recommendationType === 'buyback'
      ? `店舗最高買取（${buybackMaxPrice.toLocaleString()}円）とフリマ最高手取り（${bestFleaPlatform.netPayout.toLocaleString()}円）の差が小さいため、出品・梱包・クレーム対応の手間がない宅配・店舗買取が合理的です。`
      : `最安手数料の${bestFleaPlatform.name}なら店舗買取より${differenceVsBuyback.toLocaleString()}円多く手元に残るため、手取り最大化を優先する場合はフリマ出品が有利です。`;

  return {
    salePrice,
    buybackMaxPrice,
    platforms,
    bestFleaPlatform,
    worstFleaPlatform,
    spreadBetweenBestAndWorstFlea,
    differenceVsBuyback,
    recommendationType,
    recommendationReason,
    buybackGuides: BUYBACK_GUIDES,
  };
}
