import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  findLocalAssetFile,
  findLocalThumbnailFile,
  getSectionBannerUrl,
  getThumbnailUrlForArticleType,
  LivedoorThumbnailStore,
  readThumbnailStore,
  SECTION_BANNER_KEYS,
  THUMBNAIL_ARTICLE_TYPES,
} from '@/blog/thumbnailStore';
import {
  detectImageContentType,
  resolveThumbnailInput,
  validateThumbnailUrl,
} from '@/blog/thumbnailUploader';
import { AnimeGameArticleType } from '@/blog/types';

const ALL_ANIME_GAME_TYPES: AnimeGameArticleType[] = [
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
];

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-thumb-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('thumbnailStore and thumbnailUploader', () => {
  it('registers all 10 anime/game/cross article types in THUMBNAIL_ARTICLE_TYPES', () => {
    for (const type of ALL_ANIME_GAME_TYPES) {
      expect(THUMBNAIL_ARTICLE_TYPES).toContain(type);
      const localFile = findLocalThumbnailFile(type);
      expect(localFile, `Missing local asset for ${type}`).not.toBeNull();
      expect(fs.existsSync(localFile!.filePath)).toBe(true);
    }
  });

  it('never falls back to Pokeca daily-market thumbnail for anime, game, or cross types', () => {
    const pokecaOnlyStore: LivedoorThumbnailStore = {
      updatedAt: '2026-12-24T00:00:00Z',
      urls: {
        'daily-market': 'https://livedoor.blogimg.jp/test/pokeca-daily.png',
        'spread-exit': 'https://livedoor.blogimg.jp/test/pokeca-spread.png',
      },
    };

    for (const type of ALL_ANIME_GAME_TYPES) {
      expect(getThumbnailUrlForArticleType(type, pokecaOnlyStore)).toBeNull();
    }

    // Legacy Pokeca types retain existing fallback behavior
    expect(getThumbnailUrlForArticleType('exit-strategy', pokecaOnlyStore)).toBe(
      'https://livedoor.blogimg.jp/test/pokeca-spread.png',
    );
    expect(getThumbnailUrlForArticleType('high-value-report', pokecaOnlyStore)).toBe(
      'https://livedoor.blogimg.jp/test/pokeca-daily.png',
    );
  });

  it('uses domain-scoped fallbacks within anime, game, and cross pillars', () => {
    const store: LivedoorThumbnailStore = {
      updatedAt: '2026-12-24T00:00:00Z',
      urls: {
        'daily-market': 'https://livedoor.blogimg.jp/test/pokeca-daily.png',
        'anime-composite-ranking': 'https://livedoor.blogimg.jp/test/anime-top.png',
        'game-streamer-popular': 'https://livedoor.blogimg.jp/test/game-top.png',
      },
    };

    expect(getThumbnailUrlForArticleType('anime-morning-digest', store)).toBe(
      'https://livedoor.blogimg.jp/test/anime-top.png',
    );
    expect(getThumbnailUrlForArticleType('upcoming-anime-watchlist', store)).toBe(
      'https://livedoor.blogimg.jp/test/anime-top.png',
    );
    expect(getThumbnailUrlForArticleType('game-hidden-gems-and-sales', store)).toBe(
      'https://livedoor.blogimg.jp/test/game-top.png',
    );
    expect(getThumbnailUrlForArticleType('weekly-anime-game-wrapup', store)).toBe(
      'https://livedoor.blogimg.jp/test/anime-top.png',
    );
  });

  it('validates custom URLs and rejects forbidden copyright-risk domains', () => {
    expect(validateThumbnailUrl('https://livedoor.blogimg.jp/ranking000/imgs/a.png')).toBe(
      'https://livedoor.blogimg.jp/ranking000/imgs/a.png',
    );
    expect(() => validateThumbnailUrl('https://cdn.annict.com/works/123.jpg')).toThrow();
    expect(() =>
      validateThumbnailUrl('https://www.pokemon-card.com/assets/images/card_images/large/SV8/123.jpg'),
    ).toThrow();
    expect(() => validateThumbnailUrl('ftp://example.com/a.png')).toThrow();
    expect(detectImageContentType('foo/bar.webp')).toBe('image/webp');
    expect(() => detectImageContentType('foo/bar.bmp')).toThrow();
  });

  it('resolves external URLs, dry-run local files, custom uploads, and auto-uploads missing defaults', async () => {
    const tmpDir = createTempDir();
    const assetsDir = path.join(tmpDir, 'assets', 'thumbnails');
    fs.mkdirSync(assetsDir, { recursive: true });
    const samplePng = path.join(assetsDir, 'anime-composite-ranking.png');
    fs.writeFileSync(samplePng, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const storePath = path.join(tmpDir, 'livedoor-thumbnails.json');

    const mockUpload = vi.fn(async () => 'https://livedoor.blogimg.jp/test/uploaded.png');
    const mockClient = { uploadImage: mockUpload };

    // 1. External URL
    const extRes = await resolveThumbnailInput({
      thumbnailArg: 'https://livedoor.blogimg.jp/test/external.jpg',
      articleType: 'anime-composite-ranking',
      client: mockClient,
      isDryRun: false,
      rootDir: tmpDir,
      storePath,
    });
    expect(extRes).toEqual({
      eyecatchUrl: 'https://livedoor.blogimg.jp/test/external.jpg',
      uploaded: false,
      note: 'external-url',
    });
    expect(mockUpload).not.toHaveBeenCalled();

    // 2. Dry-run local file skips upload
    const dryRes = await resolveThumbnailInput({
      thumbnailArg: samplePng,
      articleType: 'anime-composite-ranking',
      client: mockClient,
      isDryRun: true,
      rootDir: tmpDir,
      storePath,
    });
    expect(dryRes).toEqual({
      eyecatchUrl: null,
      uploaded: false,
      note: 'dry-run-local-file',
    });
    expect(mockUpload).not.toHaveBeenCalled();

    // 3. Custom local file upload
    const customRes = await resolveThumbnailInput({
      thumbnailArg: samplePng,
      articleType: 'anime-composite-ranking',
      client: mockClient,
      isDryRun: false,
      rootDir: tmpDir,
      storePath,
    });
    expect(customRes).toEqual({
      eyecatchUrl: 'https://livedoor.blogimg.jp/test/uploaded.png',
      uploaded: true,
      note: 'uploaded-custom-file',
    });
    expect(mockUpload).toHaveBeenCalledTimes(1);

    // 4. Auto-upload missing default asset & persist to store
    mockUpload.mockClear();
    mockUpload.mockResolvedValueOnce('https://livedoor.blogimg.jp/test/auto-anime.png');
    const autoRes = await resolveThumbnailInput({
      articleType: 'anime-composite-ranking',
      client: mockClient,
      isDryRun: false,
      rootDir: tmpDir,
      storePath,
    });
    expect(autoRes).toEqual({
      eyecatchUrl: 'https://livedoor.blogimg.jp/test/auto-anime.png',
      uploaded: true,
      note: 'auto-uploaded-default',
    });
    const saved = readThumbnailStore(storePath);
    expect(saved.urls['anime-composite-ranking']).toBe(
      'https://livedoor.blogimg.jp/test/auto-anime.png',
    );
  });

  it('registers all 4 wide editorial section banners and reads them via getSectionBannerUrl', () => {
    for (const bannerKey of SECTION_BANNER_KEYS) {
      const local = findLocalAssetFile(bannerKey);
      expect(local, `Missing local banner PNG for ${bannerKey}`).not.toBeNull();
      expect(fs.existsSync(local!.filePath)).toBe(true);
    }

    const store: LivedoorThumbnailStore = {
      updatedAt: '2026-12-24T00:00:00Z',
      urls: {},
      banners: {
        'banner-anime-ranking': 'https://livedoor.blogimg.jp/test/banner-anime.png',
      },
    };
    expect(getSectionBannerUrl('banner-anime-ranking', store)).toBe(
      'https://livedoor.blogimg.jp/test/banner-anime.png',
    );
    expect(getSectionBannerUrl('banner-game-radar', store)).toBeNull();
  });
});
