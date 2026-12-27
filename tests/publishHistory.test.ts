import { describe, expect, it } from 'vitest';
import {
  PublishHistory,
  PublishRecord,
  removePublishRecordsByPostIds,
} from '@/blog/publishHistory';

function makeRecord(postId: string, publishMode: 'publish' | 'draft' = 'publish'): PublishRecord {
  return {
    publishedAt: '2026-12-24T11:09:41.399Z',
    asOfDateJst: '2026-12-24',
    articleType: 'anime-composite-ranking',
    dedupeKey: `2026-12-24:morning:anime-composite-ranking:${postId}`,
    title: `テスト記事 ${postId}`,
    categoryName: '今期アニメランキング',
    postId,
    postUrl: `https://pokmon.doorblog.jp/archives/${postId}.html`,
    publishMode,
  };
}

describe('publishHistory', () => {
  it('removePublishRecordsByPostIds removes exact matching postIds and preserves order of remaining records', () => {
    const history: PublishHistory = {
      records: [
        makeRecord('18546873', 'publish'),
        makeRecord('18519211', 'publish'),
        makeRecord('18543731', 'publish'),
        makeRecord('18543713', 'draft'),
        makeRecord('18519211', 'publish'),
        makeRecord('18542816', 'publish'),
      ],
    };

    const result = removePublishRecordsByPostIds(history, [' 18519211 ', '18543713', '', '99999999']);

    expect(result.removedCount).toBe(3);
    expect(result.history.records.map((r) => r.postId)).toEqual([
      '18546873',
      '18543731',
      '18542816',
    ]);
    // 元のオブジェクトは破壊しない
    expect(history.records).toHaveLength(6);
  });
});
