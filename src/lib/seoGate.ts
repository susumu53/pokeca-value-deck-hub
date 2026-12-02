import { LogicalCard, PhysicalCard } from '@/types/domain';

/**
 * Programmatic SEO Principle #1: Data Sufficiency Gate
 * Prevents thin pages (no price axes and insufficient history) from being indexed
 * or listed in sitemap.xml.
 */
export function shouldIndexCardPage(card: PhysicalCard): boolean {
  const { shopMinPrice, fleaMarketMedian, buybackMaxPrice } = card.ungraded;
  const hasAnyPrice =
    (shopMinPrice !== null && shopMinPrice > 0) ||
    (fleaMarketMedian !== null && fleaMarketMedian > 0) ||
    (buybackMaxPrice !== null && buybackMaxPrice > 0);

  const hasEnoughHistory = card.priceHistory30d.length >= 3;
  return hasAnyPrice && hasEnoughHistory;
}

/**
 * Programmatic SEO Principle #3: Honest lastmod Management
 * Only mark updated_at as changed when price moved >= 3% or deck adoption count changed.
 */
export function shouldUpdateLastMod(
  oldPrice: number | null,
  newPrice: number | null,
  oldDeckCount: number,
  newDeckCount: number,
): boolean {
  if (oldDeckCount !== newDeckCount) {
    return true;
  }
  if (oldPrice === null || newPrice === null) {
    return oldPrice !== newPrice;
  }
  if (oldPrice === 0) {
    return newPrice !== 0;
  }
  const pctDiff = Math.abs((newPrice - oldPrice) / oldPrice);
  return pctDiff >= 0.03;
}

/**
 * Programmatic SEO Principle #4: Unified @graph JSON-LD Output
 */
export function buildCardJsonLd(
  card: PhysicalCard,
  logicalCard: LogicalCard,
  siteUrl: string,
): Record<string, unknown> {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '');
  const pageUrl = `${cleanSiteUrl}/cards/${card.id}/`;

  const offerPrices = [
    card.ungraded.shopMinPrice,
    card.ungraded.fleaMarketMedian,
  ].filter((p): p is number => p !== null && p > 0);

  const lowPrice =
    card.ungraded.shopMinPrice ?? (offerPrices.length > 0 ? Math.min(...offerPrices) : 0);
  const highPrice = offerPrices.length > 0 ? Math.max(lowPrice, ...offerPrices) : lowPrice;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${logicalCard.name}（${card.setCode} ${card.cardNumber} ${card.rarity}）最新相場・買取価格・採用デッキ`,
        dateModified: card.updatedAt,
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'トップ',
            item: `${cleanSiteUrl}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: '高額・高騰ランキング',
            item: `${cleanSiteUrl}/ranking/`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `${logicalCard.name}（${card.rarity}）`,
            item: pageUrl,
          },
        ],
      },
      {
        '@type': 'Product',
        '@id': `${pageUrl}#product`,
        name: `${logicalCard.name} [${card.setCode} ${card.cardNumber}] (${card.rarity})`,
        sku: card.id,
        category: 'Trading Card Game',
        description: `${logicalCard.roleSummary} ${card.priceDriverNote}`,
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'JPY',
          lowPrice,
          highPrice,
          offerCount: card.ungraded.stockCount > 0 ? card.ungraded.stockCount : 1,
          availability:
            card.ungraded.stockCount > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      },
    ],
  };
}
