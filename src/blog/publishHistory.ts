import fs from 'node:fs';
import path from 'node:path';
import { BlogArticleType } from '@/blog/types';
import { HistoricalAssetCaseStudy } from '@/data/historicalAssets';
import { CardFinancialProfile } from '@/lib/financialMetrics';
import { DeckArchetype } from '@/types/domain';

export interface PublishRecord {
  publishedAt: string;
  asOfDateJst: string;
  articleType: BlogArticleType;
  dedupeKey: string;
  title: string;
  categoryName: string;
  postId: string;
  postUrl: string;
  publishMode: 'publish' | 'draft';
  targetCardId?: string;
  targetHistoryId?: string;
  targetDeckSlug?: string;
  targetAnimeKey?: string;
}

export interface PublishHistory {
  records: PublishRecord[];
}

export const DEFAULT_HISTORY_PATH = path.join(process.cwd(), 'data', 'publish-history.json');

export function readPublishHistory(filePath: string = DEFAULT_HISTORY_PATH): PublishHistory {
  if (!fs.existsSync(filePath)) {
    return { records: [] };
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PublishHistory>;
    return {
      records: Array.isArray(parsed.records) ? parsed.records : [],
    };
  } catch {
    return { records: [] };
  }
}

export function writePublishHistory(
  history: PublishHistory,
  filePath: string = DEFAULT_HISTORY_PATH,
): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
}

export function hasAlreadyPublished(history: PublishHistory, dedupeKey: string): boolean {
  return history.records.some((record) => record.dedupeKey === dedupeKey);
}

export function appendPublishRecord(
  history: PublishHistory,
  record: PublishRecord,
): PublishHistory {
  return {
    records: [record, ...history.records],
  };
}

export function removePublishRecordsByPostIds(
  history: PublishHistory,
  postIds: Iterable<string>,
): { history: PublishHistory; removedCount: number } {
  const normalizedIds = new Set<string>();
  for (const id of postIds) {
    const trimmed = id.trim();
    if (trimmed) {
      normalizedIds.add(trimmed);
    }
  }
  const remaining = history.records.filter(
    (record) => !normalizedIds.has(record.postId),
  );
  return {
    history: { records: remaining },
    removedCount: history.records.length - remaining.length,
  };
}

export function selectNextCardForValuation(
  profiles: CardFinancialProfile[],
  history: PublishHistory,
): CardFinancialProfile {
  const candidates = profiles
    .filter((p) => (p.midPrice ?? p.askPrice ?? 0) >= 1500)
    .sort((a, b) => {
      if (a.isLiveQuote !== b.isLiveQuote) {
        return a.isLiveQuote ? -1 : 1;
      }
      return (b.midPrice ?? b.askPrice ?? 0) - (a.midPrice ?? a.askPrice ?? 0);
    });

  const pool = candidates.length > 0 ? candidates : profiles;
  if (pool.length === 0) {
    throw new Error('分析対象のカードプロファイルが存在しません。');
  }

  const lastPublishedAtByCard = new Map<string, string>();
  for (const rec of history.records) {
    if (rec.articleType !== 'card-valuation' || !rec.targetCardId) continue;
    const prev = lastPublishedAtByCard.get(rec.targetCardId);
    if (!prev || rec.publishedAt > prev) {
      lastPublishedAtByCard.set(rec.targetCardId, rec.publishedAt);
    }
  }

  const neverPublished = pool.find((p) => !lastPublishedAtByCard.has(p.physicalCard.id));
  if (neverPublished) {
    return neverPublished;
  }

  const sortedByOldest = [...pool].sort((a, b) => {
    const timeA = lastPublishedAtByCard.get(a.physicalCard.id) ?? '';
    const timeB = lastPublishedAtByCard.get(b.physicalCard.id) ?? '';
    return timeA.localeCompare(timeB);
  });

  return sortedByOldest[0];
}

export function selectNextHistoricalAsset(
  cases: HistoricalAssetCaseStudy[],
  history: PublishHistory,
): HistoricalAssetCaseStudy {
  if (cases.length === 0) {
    throw new Error('歴史ケーススタディデータが存在しません。');
  }

  const lastPublishedById = new Map<string, string>();
  for (const rec of history.records) {
    if (rec.articleType !== 'asset-history' || !rec.targetHistoryId) continue;
    const prev = lastPublishedById.get(rec.targetHistoryId);
    if (!prev || rec.publishedAt > prev) {
      lastPublishedById.set(rec.targetHistoryId, rec.publishedAt);
    }
  }

  const unposted = cases.find((item) => !lastPublishedById.has(item.id));
  if (unposted) {
    return unposted;
  }

  return [...cases].sort((a, b) => {
    const timeA = lastPublishedById.get(a.id) ?? '';
    const timeB = lastPublishedById.get(b.id) ?? '';
    return timeA.localeCompare(timeB);
  })[0];
}

export function selectNextDeckForGuide(
  decks: DeckArchetype[],
  history: PublishHistory,
): DeckArchetype {
  if (decks.length === 0) {
    throw new Error('解説対象のデッキデータが存在しません。');
  }

  const lastPublishedBySlug = new Map<string, string>();
  for (const rec of history.records) {
    if (rec.articleType !== 'deck-guide' || !rec.targetDeckSlug) continue;
    const prev = lastPublishedBySlug.get(rec.targetDeckSlug);
    if (!prev || rec.publishedAt > prev) {
      lastPublishedBySlug.set(rec.targetDeckSlug, rec.publishedAt);
    }
  }

  const unposted = decks.find((deck) => !lastPublishedBySlug.has(deck.slug));
  if (unposted) {
    return unposted;
  }

  return [...decks].sort((a, b) => {
    const timeA = lastPublishedBySlug.get(a.slug) ?? '';
    const timeB = lastPublishedBySlug.get(b.slug) ?? '';
    return timeA.localeCompare(timeB);
  })[0];
}

export function selectNextAnimeForSpotlight<
  T extends { workKey: string; displayTitle: string },
>(
  candidates: T[],
  history: PublishHistory,
  explicitQuery?: string,
): T | null {
  if (candidates.length === 0) return null;

  const trimmed = explicitQuery?.trim() ?? '';
  if (trimmed) {
    const qLower = trimmed.normalize('NFKC').toLowerCase();
    const exact = candidates.find((c) => c.workKey.toLowerCase() === qLower);
    if (exact) return exact;
    const partial = candidates.find((c) =>
      c.displayTitle.normalize('NFKC').toLowerCase().includes(qLower),
    );
    if (partial) return partial;
  }

  const lastPublishedByKey = new Map<string, string>();
  for (const rec of history.records) {
    if (rec.articleType !== 'anime-work-spotlight' || !rec.targetAnimeKey) continue;
    const prev = lastPublishedByKey.get(rec.targetAnimeKey);
    if (!prev || rec.publishedAt > prev) {
      lastPublishedByKey.set(rec.targetAnimeKey, rec.publishedAt);
    }
  }

  const unposted = candidates.find((c) => !lastPublishedByKey.has(c.workKey));
  if (unposted) return unposted;

  return [...candidates].sort((a, b) => {
    const timeA = lastPublishedByKey.get(a.workKey) ?? '';
    const timeB = lastPublishedByKey.get(b.workKey) ?? '';
    return timeA.localeCompare(timeB);
  })[0];
}

export function selectNextByArticleTypeKey<T extends { id: string; label?: string }>(
  items: readonly T[],
  history: PublishHistory,
  articleType: BlogArticleType,
  explicitQuery?: string,
): T {
  if (items.length === 0) {
    throw new Error(`ローテーション対象データが存在しません (${articleType})`);
  }

  const trimmed = explicitQuery?.trim() ?? '';
  if (trimmed) {
    const qLower = trimmed.normalize('NFKC').toLowerCase();
    const exact = items.find((item) => item.id.toLowerCase() === qLower);
    if (exact) return exact;
    const partial = items.find((item) =>
      (item.label ?? item.id).normalize('NFKC').toLowerCase().includes(qLower),
    );
    if (partial) return partial;
  }

  const lastPublishedByKey = new Map<string, string>();
  for (const rec of history.records) {
    if (rec.articleType !== articleType || !rec.targetAnimeKey) continue;
    const prev = lastPublishedByKey.get(rec.targetAnimeKey);
    if (!prev || rec.publishedAt > prev) {
      lastPublishedByKey.set(rec.targetAnimeKey, rec.publishedAt);
    }
  }

  const unposted = items.find((item) => !lastPublishedByKey.has(item.id));
  if (unposted) return unposted;

  return [...items].sort((a, b) => {
    const timeA = lastPublishedByKey.get(a.id) ?? '';
    const timeB = lastPublishedByKey.get(b.id) ?? '';
    return timeA.localeCompare(timeB);
  })[0];
}
