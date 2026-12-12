import path from 'node:path';
import { readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';
import { dedupeFeedItems, FEED_SOURCES, parseFeedXml } from '../src/lib/feedParserCore.mjs';

const rootDir = process.cwd();
const snapshotPath = path.join(rootDir, 'src', 'data', 'liveFeedsSnapshot.json');
const USER_AGENT = 'PokecaAssetResearchBlog/1.0 (+https://pokmon.doorblog.jp/)';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchFeedText(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.httpStatus = res.status;
    throw err;
  }
  const text = await res.text();
  return { status: res.status, text };
}

console.log(`国内外ポケカ情報源 (${FEED_SOURCES.length}ソース) RSS/Atom 同期開始...`);

const collected = [];
const sourceStatuses = [];

for (const source of FEED_SOURCES) {
  let items = [];
  let status = 'ok';
  let httpStatus = undefined;
  let note = undefined;

  try {
    const primary = await fetchFeedText(source.url);
    httpStatus = primary.status;
    items = parseFeedXml(primary.text, source);

    if (items.length === 0 && source.fallbackUrl) {
      const fb = await fetchFeedText(source.fallbackUrl);
      httpStatus = fb.status;
      items = parseFeedXml(fb.text, source);
      if (items.length > 0) {
        status = 'fallback';
        note = 'Primary returned 0 matching items; used fallback feed';
      }
    }

    if (items.length === 0) {
      status = 'empty';
    }
  } catch (primaryErr) {
    httpStatus = primaryErr.httpStatus;
    if (source.fallbackUrl) {
      try {
        const fb = await fetchFeedText(source.fallbackUrl);
        httpStatus = fb.status;
        items = parseFeedXml(fb.text, source);
        status = items.length > 0 ? 'fallback' : 'empty';
        note = `Primary failed (${primaryErr.message}); used fallback feed`;
      } catch (fbErr) {
        status = 'error';
        httpStatus = fbErr.httpStatus ?? httpStatus;
        note = `Primary: ${primaryErr.message}; Fallback: ${fbErr.message}`;
      }
    } else {
      status = 'error';
      note = primaryErr.message;
    }
  }

  sourceStatuses.push({
    sourceId: source.sourceId,
    sourceName: source.sourceName,
    sourceCategory: source.sourceCategory,
    status,
    itemCount: items.length,
    ...(httpStatus !== undefined ? { httpStatus } : {}),
    ...(note ? { note } : {}),
  });

  if (status === 'ok' || status === 'fallback') {
    const tag = status === 'fallback' ? ' (fallback)' : '';
    console.log(`✓ [${source.sourceCategory}] ${source.sourceName}${tag}: ${items.length}件取得`);
    collected.push(...items);
  } else if (status === 'empty') {
    console.log(`- [${source.sourceCategory}] ${source.sourceName}: 該当記事 0件`);
  } else {
    console.warn(`✗ [${source.sourceCategory}] ${source.sourceName} 取得失敗: ${note}`);
  }

  await sleep(250);
}

const deduped = dedupeFeedItems(collected);

if (deduped.length === 0) {
  const prev = readSnapshot(snapshotPath);
  const prevItems = Array.isArray(prev.items) ? prev.items : [];
  console.warn(
    `⚠ 全ソース取得が0件だったため、既存スナップショット (${prevItems.length}件) を保持します。`,
  );
  writeSnapshot(snapshotPath, {
    updatedAt: prev.updatedAt ?? new Date().toISOString(),
    sources: sourceStatuses,
    items: prevItems,
  });
} else {
  writeSnapshot(snapshotPath, {
    updatedAt: new Date().toISOString(),
    sources: sourceStatuses,
    items: deduped,
  });
  const activeCount = sourceStatuses.filter((s) => s.itemCount > 0).length;
  console.log(
    `RSS/Atom 同期完了: 有効ソース ${activeCount}/${FEED_SOURCES.length} 媒体 / 重複除去後 ${deduped.length} 件`,
  );
}
