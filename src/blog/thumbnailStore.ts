import fs from 'node:fs';
import path from 'node:path';
import { BlogArticleType } from '@/blog/types';

export const SECTION_BANNER_KEYS = [
  'banner-anime-ranking',
  'banner-anime-goods',
  'banner-game-radar',
  'banner-buyback-guide',
] as const;

export type SectionBannerKey = (typeof SECTION_BANNER_KEYS)[number];

export interface LivedoorThumbnailStore {
  updatedAt: string | null;
  urls: Partial<Record<BlogArticleType, string>>;
  banners?: Partial<Record<SectionBannerKey, string>>;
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
  'anime-work-spotlight',
  'anime-morning-digest',
  'anime-composite-ranking',
  'anime-vod-broadcast-guide',
  'upcoming-anime-watchlist',
  'anime-niconico-netflix-trend',
  'game-streamer-popular',
  'game-hidden-gems-and-sales',
  'game-want-to-play-radar',
  'game-streamer-buzz-digest',
  'weekly-anime-game-wrapup',
] as const;

export const LOCAL_THUMBNAIL_CANDIDATES: ReadonlyArray<{
  ext: string;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
}> = [
  { ext: '.jpg', contentType: 'image/jpeg' },
  { ext: '.jpeg', contentType: 'image/jpeg' },
  { ext: '.png', contentType: 'image/png' },
  { ext: '.webp', contentType: 'image/webp' },
];

export function findLocalAssetFile(
  baseName: string,
  rootDir: string = process.cwd(),
): { filePath: string; contentType: 'image/jpeg' | 'image/png' | 'image/webp' } | null {
  const assetsDir = path.join(rootDir, 'assets', 'thumbnails');
  for (const candidate of LOCAL_THUMBNAIL_CANDIDATES) {
    const candidatePath = path.join(assetsDir, `${baseName}${candidate.ext}`);
    if (fs.existsSync(candidatePath)) {
      return { filePath: candidatePath, contentType: candidate.contentType };
    }
  }
  return null;
}

export function findLocalThumbnailFile(
  articleType: BlogArticleType,
  rootDir: string = process.cwd(),
): { filePath: string; contentType: 'image/jpeg' | 'image/png' | 'image/webp' } | null {
  return findLocalAssetFile(articleType, rootDir);
}

function isAnimeArticleType(articleType: BlogArticleType): boolean {
  return articleType.startsWith('anime-') || articleType === 'upcoming-anime-watchlist';
}

function isStreamerGameArticleType(articleType: BlogArticleType): boolean {
  return (
    articleType === 'game-streamer-popular' ||
    articleType === 'game-hidden-gems-and-sales' ||
    articleType === 'game-want-to-play-radar' ||
    articleType === 'game-streamer-buzz-digest'
  );
}

export function readThumbnailStore(
  filePath: string = DEFAULT_THUMBNAILS_PATH,
): LivedoorThumbnailStore {
  if (!fs.existsSync(filePath)) {
    return { updatedAt: null, urls: {}, banners: {} };
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LivedoorThumbnailStore>;
    return {
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      urls: parsed.urls && typeof parsed.urls === 'object' ? parsed.urls : {},
      banners: parsed.banners && typeof parsed.banners === 'object' ? parsed.banners : {},
    };
  } catch {
    return { updatedAt: null, urls: {}, banners: {} };
  }
}

export function getSectionBannerUrl(
  bannerKey: SectionBannerKey,
  store: LivedoorThumbnailStore = readThumbnailStore(),
): string | null {
  return store.banners?.[bannerKey] ?? null;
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
  if (isAnimeArticleType(articleType)) {
    return (
      store.urls['anime-composite-ranking'] ??
      store.urls['anime-morning-digest'] ??
      null
    );
  }
  if (isStreamerGameArticleType(articleType)) {
    return (
      store.urls['game-streamer-popular'] ??
      store.urls['game-hidden-gems-and-sales'] ??
      null
    );
  }
  if (articleType === 'weekly-anime-game-wrapup') {
    return (
      store.urls['anime-composite-ranking'] ??
      store.urls['game-streamer-popular'] ??
      null
    );
  }
  return store.urls['daily-market'] ?? null;
}
