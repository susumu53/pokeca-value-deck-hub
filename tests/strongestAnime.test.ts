import { describe, expect, it } from 'vitest';
import { generateBlogArticle } from '@/blog/articleGenerator';
import { PublishHistory, selectNextByArticleTypeKey } from '@/blog/publishHistory';
import {
  calculateStrongestTotalScore,
  getStrongestCharacterById,
  resolveStrongestScoreRank,
  STRONGEST_ANIME_CHARACTERS,
  STRONGEST_DREAM_MATCHUPS,
  STRONGEST_RANKING_THEMES,
} from '@/data/strongestAnimeCharacters';

describe('strongest anime character knowledge base and article generators', () => {
  it('contains at least 16 valid characters, 6 ranking themes, and 12 matchups with valid cross-references', () => {
    expect(STRONGEST_ANIME_CHARACTERS.length).toBeGreaterThanOrEqual(16);
    expect(STRONGEST_RANKING_THEMES).toHaveLength(6);
    expect(STRONGEST_DREAM_MATCHUPS.length).toBeGreaterThanOrEqual(12);

    const charIds = new Set(STRONGEST_ANIME_CHARACTERS.map((c) => c.id));
    expect(charIds.size).toBe(STRONGEST_ANIME_CHARACTERS.length);

    for (const theme of STRONGEST_RANKING_THEMES) {
      expect(theme.featuredCharacterIds.length).toBeGreaterThanOrEqual(8);
      for (const cid of theme.featuredCharacterIds) {
        expect(getStrongestCharacterById(cid)).toBeDefined();
      }
    }

    for (const match of STRONGEST_DREAM_MATCHUPS) {
      expect(charIds.has(match.leftId)).toBe(true);
      expect(charIds.has(match.rightId)).toBe(true);
      expect(match.leftId).not.toBe(match.rightId);
    }
  });

  it('rotates unposted items deterministically and supports explicit id/label queries', () => {
    const emptyHistory: PublishHistory = { records: [] };
    const first = selectNextByArticleTypeKey(
      STRONGEST_ANIME_CHARACTERS.map((c) => ({ ...c, label: c.name })),
      emptyHistory,
      'anime-strongest-character',
    );
    expect(first.id).toBe('rimuru-tempest');

    const explicit = selectNextByArticleTypeKey(
      STRONGEST_ANIME_CHARACTERS.map((c) => ({ ...c, label: c.name })),
      emptyHistory,
      'anime-strongest-character',
      '五条悟',
    );
    expect(explicit.id).toBe('gojo-satoru');

    const withFirst: PublishHistory = {
      records: [
        {
          publishedAt: '2026-12-28T00:00:00Z',
          asOfDateJst: '2026-12-28',
          articleType: 'anime-strongest-character',
          dedupeKey: '2026-12-28:morning:anime-strongest-character:rimuru-tempest',
          title: 'test',
          categoryName: '最強アニメキャラ考察',
          postId: '1',
          postUrl: 'https://pokmon.doorblog.jp/archives/1.html',
          publishMode: 'publish',
          targetAnimeKey: 'rimuru-tempest',
        },
      ],
    };
    const second = selectNextByArticleTypeKey(
      STRONGEST_ANIME_CHARACTERS.map((c) => ({ ...c, label: c.name })),
      withFirst,
      'anime-strongest-character',
    );
    expect(second.id).toBe('saitama');
  });

  it('generates all 3 strongest-anime article types with compliance, microdata, and non-repeating rotation', async () => {
    const emptyHistory: PublishHistory = { records: [] };

    for (const c of STRONGEST_ANIME_CHARACTERS) {
      const ev = c.powerEvaluation;
      for (const s of [
        ev.scale.score,
        ev.hax.score,
        ev.defense.score,
        ev.combatIq.score,
        ev.consistency.score,
      ]) {
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(20);
      }
      expect(calculateStrongestTotalScore(ev)).toBe(
        ev.scale.score + ev.hax.score + ev.defense.score + ev.combatIq.score + ev.consistency.score,
      );
    }
    expect(resolveStrongestScoreRank(95).rank).toBe('S+');
    expect(resolveStrongestScoreRank(91).rank).toBe('S');
    expect(resolveStrongestScoreRank(87).rank).toBe('A+');
    expect(resolveStrongestScoreRank(79).rank).toBe('A');
    expect(resolveStrongestScoreRank(68).rank).toBe('B+');
    expect(resolveStrongestScoreRank(60).rank).toBe('B');

    const charArticle = await generateBlogArticle({
      articleType: 'anime-strongest-character',
      asOfDateJst: '2026-12-28',
      history: emptyHistory,
      geminiOptions: { enableAi: false },
    });
    expect(charArticle.compliance.valid).toBe(true);
    expect(charArticle.categoryName).toBe('最強アニメキャラ考察');
    expect(charArticle.targetAnimeKey).toBe('rimuru-tempest');
    expect(charArticle.title).toContain('95点（S+）');
    expect(charArticle.htmlBody).toContain('data-strongest-character="1"');
    expect(charArticle.htmlBody).toContain('data-strongest-scorecard="1"');
    expect(charArticle.htmlBody).toContain('data-strongest-judge-verdict="1"');
    for (const label of ['破壊・影響規模', '異能・法則干渉', '防御・耐性・生存力', '速度・戦闘技術・対応力', '実績の再現性・普遍性']) {
      expect(charArticle.htmlBody).toContain(label);
    }
    expect(charArticle.htmlBody).toContain('https://schema.org/Article');
    expect(charArticle.htmlBody).toContain('https://schema.org/FAQPage');
    expect(charArticle.htmlBody).not.toMatch(/<script\b/i);
    expect(Buffer.byteLength(charArticle.htmlBody, 'utf8')).toBeLessThan(130000);

    const rankingArticle = await generateBlogArticle({
      articleType: 'anime-strongest-ranking',
      asOfDateJst: '2026-12-30',
      history: emptyHistory,
      geminiOptions: { enableAi: false },
    });
    expect(rankingArticle.compliance.valid).toBe(true);
    expect(rankingArticle.categoryName).toBe('最強アニメキャラ考察');
    expect(rankingArticle.targetAnimeKey).toBe('four-axis-2026-master');
    expect(rankingArticle.htmlBody).toContain('data-strongest-ranking="1"');
    expect(rankingArticle.htmlBody).toContain('data-strongest-score-table="1"');
    expect(rankingArticle.htmlBody).toContain('data-strongest-popular-table="1"');
    expect(rankingArticle.htmlBody).toContain('data-strongest-vsbw-table="1"');
    expect(rankingArticle.htmlBody).toContain('https://schema.org/ItemList');
    expect(rankingArticle.htmlBody).toContain('https://schema.org/FAQPage');
    expect(rankingArticle.htmlBody).not.toMatch(/<script\b/i);
    expect(Buffer.byteLength(rankingArticle.htmlBody, 'utf8')).toBeLessThan(130000);

    const matchupArticle = await generateBlogArticle({
      articleType: 'anime-strongest-matchup',
      asOfDateJst: '2027-01-01',
      history: emptyHistory,
      geminiOptions: { enableAi: false },
    });
    expect(matchupArticle.compliance.valid).toBe(true);
    expect(matchupArticle.categoryName).toBe('最強アニメキャラ考察');
    expect(matchupArticle.targetAnimeKey).toBe('rimuru-vs-anos');
    expect(matchupArticle.htmlBody).toContain('data-strongest-matchup="1"');
    expect(matchupArticle.htmlBody).toContain('data-matchup-score-compare="1"');
    expect(matchupArticle.htmlBody).toContain('data-matchup-verdicts="1"');
    expect(matchupArticle.htmlBody).toContain('https://schema.org/Article');
    expect(matchupArticle.htmlBody).toContain('https://schema.org/FAQPage');
    expect(matchupArticle.htmlBody).not.toMatch(/<script\b/i);
    expect(Buffer.byteLength(matchupArticle.htmlBody, 'utf8')).toBeLessThan(130000);

    // Rotation skips already published ranking theme
    const nextRanking = await generateBlogArticle({
      articleType: 'anime-strongest-ranking',
      asOfDateJst: '2027-01-06',
      history: {
        records: [
          {
            publishedAt: '2026-12-30T00:00:00Z',
            asOfDateJst: '2026-12-30',
            articleType: 'anime-strongest-ranking',
            dedupeKey: rankingArticle.dedupeKey,
            title: rankingArticle.title,
            categoryName: rankingArticle.categoryName,
            postId: '2',
            postUrl: 'https://pokmon.doorblog.jp/archives/2.html',
            publishMode: 'publish',
            targetAnimeKey: rankingArticle.targetAnimeKey,
          },
        ],
      },
      geminiOptions: { enableAi: false },
    });
    expect(nextRanking.targetAnimeKey).not.toBe(rankingArticle.targetAnimeKey);
  });
});
