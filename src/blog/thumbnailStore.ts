import fs from 'node:fs';
import path from 'node:path';
import { BlogArticleType } from '@/blog/types';

export interface LivedoorThumbnailStore {
  updatedAt: string | null;
  urls: Partial<Record<BlogArticleType, string>>;
}

export const DEFAULT_THUMBNAILS_PATH = path.join(
  process.cwd(),
  'data',
  'livedoor-thumbnails.json',
);

export const THUMBNAIL_ARTICLE_TYPES: readonly BlogArticleType[] = [
  'high-value-ranking',
  'spread-exit',
  'grading-spread',
  'catalyst-watchlist',
  'deck-cost-analysis',
  'card-valuation',
  'asset-history',
  'daily-market',
] as const;

export function readThumbnailStore(
  filePath: string = DEFAULT_THUMBNAILS_PATH,
): LivedoorThumbnailStore {
  if (!fs.existsSync(filePath)) {
    return { updatedAt: null, urls: {} };
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LivedoorThumbnailStore>;
    return {
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      urls: parsed.urls && typeof parsed.urls === 'object' ? parsed.urls : {},
    };
  } catch {
    return { updatedAt: null, urls: {} };
  }
}

export function writeThumbnailStore(
  store: LivedoorThumbnailStore,
  filePath: string = DEFAULT_THUMBNAILS_PATH,
): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, `${JSON.stringify(store, null, 2)}\n`, 'utf8');
}

export function getThumbnailUrlForArticleType(
  articleType: BlogArticleType,
  store: LivedoorThumbnailStore = readThumbnailStore(),
): string | null {
  if (store.urls[articleType]) {
    return store.urls[articleType] ?? null;
  }
  if (articleType === 'exit-strategy' && store.urls['spread-exit']) {
    return store.urls['spread-exit'] ?? null;
  }
  return store.urls['daily-market'] ?? null;
}
