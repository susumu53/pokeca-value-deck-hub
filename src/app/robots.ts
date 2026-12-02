import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://susumu53.github.io/pokeca-value-deck-hub';

export default function robots(): MetadataRoute.Robots {
  const cleanBase = SITE_URL.replace(/\/+$/, '');
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${cleanBase}/sitemap.xml`,
  };
}
