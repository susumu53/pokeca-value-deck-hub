import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateBlogArticle } from '@/blog/articleGenerator';
import { PublishHistory } from '@/blog/publishHistory';
import {
  addBeautyCharacterToFile,
  calculateBeautyTotalScore,
  loadBeautyCharacterRegistry,
  resolveBeautyScoreRank,
} from '@/data/beautyAnimeCharacters';
import {
  addStrongestCharacterToFile,
  loadStrongestCharacterRegistry,
} from '@/data/strongestAnimeCharacters';

describe('extensible JSON character registries and beauty anime pillar', () => {
  it('loads JSON registries and appends new characters while rejecting duplicates', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'char-reg-'));
    try {
      const strongestFile = path.join(tmpDir, 'strongest.json');
      fs.copyFileSync(
        path.join(process.cwd(), 'data', 'strongest-anime-characters.json'),
        strongestFile,
      );
      const sBefore = loadStrongestCharacterRegistry(strongestFile);
      expect(sBefore.characters.length).toBeGreaterThanOrEqual(16);

      const newStrongest = {
        ...sBefore.characters[0],
        id: 'test-new-strongest',
        name: 'テスト最強キャラ',
      };
      const sAdded = addStrongestCharacterToFile(newStrongest, strongestFile);
      expect(sAdded.totalCount).toBe(sBefore.characters.length + 1);
      expect(
        loadStrongestCharacterRegistry(strongestFile).characters.some(
          (c) => c.id === 'test-new-strongest',
        ),
      ).toBe(true);
      expect(() => addStrongestCharacterToFile(newStrongest, strongestFile)).toThrow(/すでに登録/);

      const beautyFile = path.join(tmpDir, 'beauty.json');
      fs.copyFileSync(
        path.join(process.cwd(), 'data', 'beauty-anime-characters.json'),
        beautyFile,
      );
      const bBefore = loadBeautyCharacterRegistry(beautyFile);
      expect(bBefore.characters.length).toBeGreaterThanOrEqual(12);

      const newBeauty = {
        ...bBefore.characters[0],
        id: 'test-new-beauty',
        name: 'テスト美人キャラ',
      };
      const bAdded = addBeautyCharacterToFile(newBeauty, beautyFile);
      expect(bAdded.totalCount).toBe(bBefore.characters.length + 1);
      expect(
        loadBeautyCharacterRegistry(beautyFile).characters.some((c) => c.id === 'test-new-beauty'),
      ).toBe(true);
      expect(() => addBeautyCharacterToFile(newBeauty, beautyFile)).toThrow(/すでに登録/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('generates both beauty article types with compliance, microdata, and non-repeating rotation', async () => {
    const emptyHistory: PublishHistory = { records: [] };

    const beautyAll = loadBeautyCharacterRegistry().characters;
    expect(beautyAll.length).toBeGreaterThanOrEqual(12);
    for (const c of beautyAll) {
      const ev = c.pageantEvaluation;
      for (const score of [
        ev.intellect.score,
        ev.sensibility.score,
        ev.humanity.score,
        ev.innerBeauty.score,
        ev.confidence.score,
      ]) {
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(20);
      }
      const total = calculateBeautyTotalScore(ev);
      expect(total).toBe(
        ev.intellect.score +
          ev.sensibility.score +
          ev.humanity.score +
          ev.innerBeauty.score +
          ev.confidence.score,
      );
    }
    expect(resolveBeautyScoreRank(94).rank).toBe('S+');
    expect(resolveBeautyScoreRank(88).rank).toBe('S');
    expect(resolveBeautyScoreRank(84).rank).toBe('A+');
    expect(resolveBeautyScoreRank(75).rank).toBe('A');
    expect(resolveBeautyScoreRank(70).rank).toBe('B');

    const charArticle = await generateBlogArticle({
      articleType: 'anime-beauty-character',
      asOfDateJst: '2027-01-01',
      history: emptyHistory,
      geminiOptions: { enableAi: false },
    });
    expect(charArticle.compliance.valid).toBe(true);
    expect(charArticle.categoryName).toBe('美人アニメキャラ特集');
    expect(charArticle.targetAnimeKey).toBe('maomao');
    expect(charArticle.title).toContain('88点（S）');
    expect(charArticle.htmlBody).toContain('data-beauty-character="1"');
    expect(charArticle.htmlBody).toContain('data-beauty-scorecard="1"');
    expect(charArticle.htmlBody).toContain('data-beauty-judge-verdict="1"');
    expect(charArticle.htmlBody).toContain('/ 100点');
    for (const label of ['知性', '感性', '人間性', '内面', '自信']) {
      expect(charArticle.htmlBody).toContain(label);
    }
    expect(charArticle.htmlBody).toContain('https://schema.org/Article');
    expect(charArticle.htmlBody).toContain('https://schema.org/FAQPage');
    expect(charArticle.htmlBody).not.toMatch(/<script\b/i);
    expect(Buffer.byteLength(charArticle.htmlBody, 'utf8')).toBeLessThan(130000);

    const rankingArticle = await generateBlogArticle({
      articleType: 'anime-beauty-ranking',
      asOfDateJst: '2027-01-08',
      history: emptyHistory,
      geminiOptions: { enableAi: false },
    });
    expect(rankingArticle.compliance.valid).toBe(true);
    expect(rankingArticle.categoryName).toBe('美人アニメキャラ特集');
    expect(rankingArticle.targetAnimeKey).toBe('beauty-all-time-icons');
    expect(rankingArticle.htmlBody).toContain('data-beauty-ranking="1"');
    expect(rankingArticle.htmlBody).toContain('data-beauty-score-table="1"');
    expect(rankingArticle.htmlBody).toContain('https://schema.org/ItemList');
    expect(rankingArticle.htmlBody).toContain('https://schema.org/FAQPage');
    expect(rankingArticle.htmlBody).not.toMatch(/<script\b/i);
    expect(Buffer.byteLength(rankingArticle.htmlBody, 'utf8')).toBeLessThan(130000);

    const secondChar = await generateBlogArticle({
      articleType: 'anime-beauty-character',
      asOfDateJst: '2027-01-15',
      history: {
        records: [
          {
            publishedAt: '2027-01-01T00:00:00Z',
            asOfDateJst: '2027-01-01',
            articleType: 'anime-beauty-character',
            dedupeKey: charArticle.dedupeKey,
            title: charArticle.title,
            categoryName: charArticle.categoryName,
            postId: '10',
            postUrl: 'https://pokmon.doorblog.jp/archives/10.html',
            publishMode: 'publish',
            targetAnimeKey: 'maomao',
          },
        ],
      },
      geminiOptions: { enableAi: false },
    });
    expect(secondChar.targetAnimeKey).toBe('yor-forger');
  });
});
