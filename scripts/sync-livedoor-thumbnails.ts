import fs from 'node:fs';
import path from 'node:path';
import { loadEnvLocal } from '@/blog/envLoader';
import {
  DEFAULT_LIVEDOOR_ATOMPUB_BASE,
  DEFAULT_LIVEDOOR_BLOG_ID,
  DEFAULT_LIVEDOOR_BLOG_URL,
  LivedoorAtomPubClient,
} from '@/blog/livedoorAtomPub';
import {
  findLocalAssetFile,
  findLocalThumbnailFile,
  readThumbnailStore,
  SECTION_BANNER_KEYS,
  THUMBNAIL_ARTICLE_TYPES,
  writeThumbnailStore,
} from '@/blog/thumbnailStore';

loadEnvLocal(process.cwd());

const forceReupload = process.argv.includes('--force');
const onlyMedia = process.argv.includes('--only-media');

const MEDIA_THUMBNAIL_TYPES = new Set([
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
]);

const livedoorId = (process.env.LIVEDOOR_ID ?? '').trim();
const apiKey = (process.env.LIVEDOOR_API_KEY ?? '').trim();
const blogId =
  (process.env.LIVEDOOR_BLOG_ID ?? DEFAULT_LIVEDOOR_BLOG_ID).trim() ||
  DEFAULT_LIVEDOOR_BLOG_ID;
const blogUrl =
  (process.env.LIVEDOOR_BLOG_URL ?? DEFAULT_LIVEDOOR_BLOG_URL).trim() ||
  DEFAULT_LIVEDOOR_BLOG_URL;
const atomPubBaseUrl =
  (process.env.LIVEDOOR_ATOMPUB_BASE ?? DEFAULT_LIVEDOOR_ATOMPUB_BASE).trim() ||
  DEFAULT_LIVEDOOR_ATOMPUB_BASE;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  if (!livedoorId || !apiKey) {
    console.error('❌ LIVEDOOR_ID または LIVEDOOR_API_KEY が未設定です (.env.local を確認してください)。');
    process.exit(1);
  }

  const client = new LivedoorAtomPubClient({
    livedoorId,
    apiKey,
    blogId,
    blogUrl,
    atomPubBaseUrl,
  });

  const store = readThumbnailStore();
  const assetsDir = path.join(process.cwd(), 'assets', 'thumbnails');
  let uploadedCount = 0;

  for (const articleType of THUMBNAIL_ARTICLE_TYPES) {
    if (onlyMedia && !MEDIA_THUMBNAIL_TYPES.has(articleType)) {
      continue;
    }
    if (!forceReupload && store.urls[articleType]) {
      console.log(`⏭ [${articleType}] 既にアップロード済み: ${store.urls[articleType]}`);
      continue;
    }

    const matched = findLocalThumbnailFile(articleType);
    if (!matched) {
      console.warn(`⚠ [${articleType}] 画像ファイルが見つかりません: ${assetsDir}/${articleType}.(jpg|jpeg|png|webp)`);
      continue;
    }

    const bytes = fs.readFileSync(matched.filePath);
    const uploadedUrl = await client.uploadImage(bytes, matched.contentType);
    store.urls[articleType] = uploadedUrl;
    store.updatedAt = new Date().toISOString();
    writeThumbnailStore(store);
    uploadedCount += 1;
    console.log(`✅ [${articleType}] アップロード成功 (${path.basename(matched.filePath)}): ${uploadedUrl}`);
    await sleep(1200);
  }

  store.banners = store.banners ?? {};
  for (const bannerKey of SECTION_BANNER_KEYS) {
    if (onlyMedia && store.banners[bannerKey]) {
      continue;
    }
    if (!forceReupload && store.banners[bannerKey]) {
      console.log(`⏭ [${bannerKey}] 既にアップロード済み: ${store.banners[bannerKey]}`);
      continue;
    }

    const matched = findLocalAssetFile(bannerKey);
    if (!matched) {
      console.warn(`⚠ [${bannerKey}] バナー画像が見つかりません: ${assetsDir}/${bannerKey}.(jpg|jpeg|png|webp)`);
      continue;
    }

    const bytes = fs.readFileSync(matched.filePath);
    const uploadedUrl = await client.uploadImage(bytes, matched.contentType);
    store.banners[bannerKey] = uploadedUrl;
    store.updatedAt = new Date().toISOString();
    writeThumbnailStore(store);
    uploadedCount += 1;
    console.log(`✅ [${bannerKey}] バナーアップロード成功 (${path.basename(matched.filePath)}): ${uploadedUrl}`);
    await sleep(1200);
  }

  console.log(
    `完了: 新規アップロード ${uploadedCount} 件 / サムネイル合計 ${Object.keys(store.urls).length} 件 / バナー合計 ${Object.keys(store.banners).length} 件`,
  );
}

main().catch((err) => {
  console.error('❌ サムネイルアップロードエラー:', err instanceof Error ? err.message : err);
  process.exit(1);
});
