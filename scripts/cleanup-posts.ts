import { getArgValue, loadEnvLocal } from '@/blog/envLoader';
import {
  DEFAULT_LIVEDOOR_ATOMPUB_BASE,
  DEFAULT_LIVEDOOR_BLOG_ID,
  DEFAULT_LIVEDOOR_BLOG_URL,
  LivedoorAtomPubClient,
} from '@/blog/livedoorAtomPub';
import {
  PublishRecord,
  readPublishHistory,
  removePublishRecordsByPostIds,
  writePublishHistory,
} from '@/blog/publishHistory';

loadEnvLocal(process.cwd());

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const deleteAllDrafts = args.includes('--delete-all-drafts');
const deleteIdsArg = getArgValue(args, '--delete-ids=');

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
  if (!deleteIdsArg && !deleteAllDrafts) {
    console.error('❌ --delete-ids=... または --delete-all-drafts を指定してください。');
    process.exit(1);
  }

  const history = readPublishHistory();
  const recordByPostId = new Map<string, PublishRecord>();
  for (const rec of history.records) {
    if (!recordByPostId.has(rec.postId)) {
      recordByPostId.set(rec.postId, rec);
    }
  }

  const targetIdSet = new Set<string>();
  if (deleteIdsArg) {
    for (const rawId of deleteIdsArg.split(',')) {
      const trimmed = rawId.trim();
      if (trimmed) targetIdSet.add(trimmed);
    }
  }
  if (deleteAllDrafts) {
    for (const rec of history.records) {
      if (rec.publishMode === 'draft' && rec.postId.trim()) {
        targetIdSet.add(rec.postId.trim());
      }
    }
  }

  const targetIds = Array.from(targetIdSet);
  if (targetIds.length === 0) {
    console.log('削除対象の記事IDがありません。');
    return;
  }

  console.log(
    `${isDryRun ? '🧪 DRY-RUN' : '🗑️ 削除実行'}: 対象 ${targetIds.length} 件`,
  );

  let publishCount = 0;
  let draftCount = 0;
  let unknownCount = 0;

  for (const postId of targetIds) {
    const rec = recordByPostId.get(postId);
    if (rec) {
      if (rec.publishMode === 'publish') publishCount += 1;
      else draftCount += 1;
      console.log(
        `  - [${rec.publishMode}] [${rec.categoryName}] ID=${postId} ${rec.title}`,
      );
    } else {
      unknownCount += 1;
      console.log(`  - [unknown] [履歴なし] ID=${postId}`);
    }
  }

  console.log(
    `内訳: publish=${publishCount}, draft=${draftCount}, unknown=${unknownCount}`,
  );

  if (isDryRun) {
    console.log('🧪 DRY-RUNのため、Livedoor API呼び出しと履歴更新は行いませんでした。');
    return;
  }

  if (!livedoorId || !apiKey) {
    console.error('❌ LIVEDOOR_ID または LIVEDOOR_API_KEY が未設定です。');
    process.exit(1);
  }

  const client = new LivedoorAtomPubClient({
    livedoorId,
    apiKey,
    blogId,
    blogUrl,
    atomPubBaseUrl,
  });

  const succeededIds: string[] = [];
  const failedIds: string[] = [];
  let deletedCount = 0;
  let alreadyGoneCount = 0;

  for (let i = 0; i < targetIds.length; i += 1) {
    const postId = targetIds[i];
    const rec = recordByPostId.get(postId);
    const label = rec
      ? `[${rec.publishMode}] [${rec.categoryName}] ID=${postId}`
      : `[unknown] ID=${postId}`;

    try {
      const result = await client.deleteArticle(postId);
      if (result.alreadyGone) {
        alreadyGoneCount += 1;
        console.log(`ℹ️ 削除済み(404/410) ${label}`);
      } else {
        deletedCount += 1;
        console.log(`✅ 削除成功 ${label}`);
      }
      succeededIds.push(postId);
    } catch (err) {
      failedIds.push(postId);
      console.error(
        `❌ 削除失敗 ${label}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    if (i < targetIds.length - 1) {
      await sleep(1000);
    }
  }

  const { history: updatedHistory, removedCount } = removePublishRecordsByPostIds(
    history,
    succeededIds,
  );
  if (removedCount > 0) {
    writePublishHistory(updatedHistory);
  }

  console.log('--- 削除結果サマリー ---');
  console.log(`削除成功: ${deletedCount} 件`);
  console.log(`削除済み(404): ${alreadyGoneCount} 件`);
  console.log(`失敗: ${failedIds.length} 件`);
  console.log(`履歴から削除: ${removedCount} 件`);
  console.log(`履歴更新後レコード数: ${updatedHistory.records.length} 件`);

  if (failedIds.length > 0) {
    console.error(`❌ 失敗した記事ID: ${failedIds.join(', ')}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('❌ 記事整理エラー:', err instanceof Error ? err.message : err);
  process.exit(1);
});
