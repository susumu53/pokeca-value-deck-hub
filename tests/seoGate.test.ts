import { describe, expect, it } from 'vitest';
import { getLogicalCardById, getPhysicalCardById } from '@/lib/repository';
import { buildCardJsonLd, shouldIndexCardPage, shouldUpdateLastMod } from '@/lib/seoGate';

describe('seoGate', () => {
  it('returns false for thin cards with null prices and empty history, and true for rich cards', () => {
    const thinCard = getPhysicalCardById('sv-p-999-thin-promo-sample')!;
    const richCard = getPhysicalCardById('sv8a-217-umbreon-sar')!;

    expect(shouldIndexCardPage(thinCard)).toBe(false);
    expect(shouldIndexCardPage(richCard)).toBe(true);
  });

  it('only updates lastmod when price moves >= 3% or adopting deck count changes', () => {
    expect(shouldUpdateLastMod(10000, 10200, 2, 2)).toBe(false); // +2.0%
    expect(shouldUpdateLastMod(10000, 10350, 2, 2)).toBe(true); // +3.5%
    expect(shouldUpdateLastMod(10000, 10000, 2, 3)).toBe(true); // deck adoption changed
  });

  it('builds unified @graph JSON-LD containing WebPage, BreadcrumbList, and Product with JPY AggregateOffer', () => {
    const card = getPhysicalCardById('m2-116-mega-charizard-mur')!;
    const logical = getLogicalCardById(card.logicalCardId)!;
    const jsonLd = buildCardJsonLd(card, logical, 'https://example.com/pokeca');

    const graph = jsonLd['@graph'] as Record<string, unknown>[];
    expect(graph).toHaveLength(3);
    expect(graph.some((node) => node['@type'] === 'WebPage')).toBe(true);
    expect(graph.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true);

    const product = graph.find((node) => node['@type'] === 'Product') as Record<string, unknown>;
    expect(product).toBeDefined();
    const offers = product.offers as Record<string, unknown>;
    expect(offers['@type']).toBe('AggregateOffer');
    expect(offers.priceCurrency).toBe('JPY');
    expect(offers.lowPrice).toBe(card.ungraded.shopMinPrice);
  });
});
