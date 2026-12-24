import fs from 'node:fs';
import path from 'node:path';
import { LivedoorAtomPubClient } from '@/blog/livedoorAtomPub';
import {
  DEFAULT_THUMBNAILS_PATH,
  findLocalThumbnailFile,
  getThumbnailUrlForArticleType,
  readThumbnailStore,
  writeThumbnailStore,
} from '@/blog/thumbnailStore';
import { BlogArticleType } from '@/blog/types';

export type SupportedThumbnailContentType =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'image/gif';

const FORBIDDEN_THUMBNAIL_PATTERNS: readonly RegExp[] = [
  /cdn\.annict\.com/i,
  /pokemon-card\.com\/assets\/images\/card_images/i,
];

export function detectImageContentType(filePath: string): SupportedThumbnailContentType {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    default:
      throw new Error(
        `未対応のサムネイル画像形式です: "${ext}"（.png / .jpg / .jpeg / .webp / .gif のみ対応）`,
      );
  }
}

export function validateThumbnailUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`サムネイルURLの形式が不正です: "${trimmed}"`);
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`サムネイルURLは http:// または https:// のみ対応しています: "${trimmed}"`);
  }
  for (const pattern of FORBIDDEN_THUMBNAIL_PATTERNS) {
    if (pattern.test(trimmed)) {
      throw new Error(`著作権・API規約により使用禁止の画像URLが指定されました: "${trimmed}"`);
    }
  }
  return trimmed;
}

export interface ResolveThumbnailInputParams {
  thumbnailArg?: string;
  articleType: BlogArticleType;
  client?: Pick<LivedoorAtomPubClient, 'uploadImage'>;
  isDryRun: boolean;
  rootDir?: string;
  storePath?: string;
}

export interface ResolveThumbnailInputResult {
  eyecatchUrl: string | null;
  uploaded: boolean;
  note:
    | 'external-url'
    | 'uploaded-custom-file'
    | 'dry-run-local-file'
    | 'store-hit'
    | 'auto-uploaded-default'
    | 'fallback-or-none';
}

export async function resolveThumbnailInput(
  input: ResolveThumbnailInputParams,
): Promise<ResolveThumbnailInputResult> {
  const rootDir = input.rootDir ?? process.cwd();
  const storePath = input.storePath ?? DEFAULT_THUMBNAILS_PATH;
  const trimmedArg = input.thumbnailArg?.trim() ?? '';

  if (trimmedArg) {
    if (/^https?:\/\//i.test(trimmedArg)) {
      return {
        eyecatchUrl: validateThumbnailUrl(trimmedArg),
        uploaded: false,
        note: 'external-url',
      };
    }

    const resolvedPath = path.isAbsolute(trimmedArg)
      ? trimmedArg
      : path.resolve(rootDir, trimmedArg);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`指定されたサムネイル画像が見つかりません: ${resolvedPath}`);
    }
    const contentType = detectImageContentType(resolvedPath);
    if (input.isDryRun || !input.client) {
      return {
        eyecatchUrl: null,
        uploaded: false,
        note: 'dry-run-local-file',
      };
    }
    const bytes = fs.readFileSync(resolvedPath);
    const uploadedUrl = await input.client.uploadImage(bytes, contentType);
    return {
      eyecatchUrl: validateThumbnailUrl(uploadedUrl),
      uploaded: true,
      note: 'uploaded-custom-file',
    };
  }

  const store = readThumbnailStore(storePath);
  const directHit = store.urls[input.articleType];
  if (directHit) {
    return {
      eyecatchUrl: directHit,
      uploaded: false,
      note: 'store-hit',
    };
  }

  if (!input.isDryRun && input.client) {
    const localAsset = findLocalThumbnailFile(input.articleType, rootDir);
    if (localAsset) {
      const bytes = fs.readFileSync(localAsset.filePath);
      const uploadedUrl = await input.client.uploadImage(bytes, localAsset.contentType);
      const safeUrl = validateThumbnailUrl(uploadedUrl);
      store.urls[input.articleType] = safeUrl;
      store.updatedAt = new Date().toISOString();
      writeThumbnailStore(store, storePath);
      return {
        eyecatchUrl: safeUrl,
        uploaded: true,
        note: 'auto-uploaded-default',
      };
    }
  }

  return {
    eyecatchUrl: getThumbnailUrlForArticleType(input.articleType, store),
    uploaded: false,
    note: 'fallback-or-none',
  };
}
