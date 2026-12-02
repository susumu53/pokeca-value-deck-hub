import type { MetadataRoute } from 'next';
import { getDecks, getPhysicalCards } from '@/lib/repository';
import { shouldIndexCardPage } from '@/lib/seoGate';

export const dynamic = 'force-static';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://susumu53.github.io/pokeca-value-deck-hub';

export default function sitemap(): MetadataRoute.Sitemap {
  const cleanBase = SITE_URL.replace(/\/+$/, '');

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${cleanBase}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${cleanBase}/ranking/`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${cleanBase}/decks/`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${cleanBase}/calculator/`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${cleanBase}/legal/`, changeFrequency: 'monthly', priority: 0.4 },
  ];

  // SEO Principle #1: Data Sufficiency Gate — exclude thin card pages from sitemap.xml
  const cardRoutes: MetadataRoute.Sitemap = getPhysicalCards()
    .filter(shouldIndexCardPage)
    .map((card) => ({
      url: `${cleanBase}/cards/${card.id}/`,
      lastModified: card.updatedAt,
      changeFrequency: 'daily',
      priority: 0.7,
    }));

  const deckRoutes: MetadataRoute.Sitemap = getDecks().map((deck) => ({
    url: `${cleanBase}/decks/${deck.slug}/`,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...deckRoutes, ...cardRoutes];
}
