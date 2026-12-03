import { describe, expect, it } from 'vitest';
import { generateBlogArticle, resolveAutoArticleType } from '@/blog/articleGenerator';
import { selectNextCardForValuation } from '@/blog/publishHistory';
import { buildAllFinancialProfiles } from '@/lib/financialMetrics';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';

describe('articleGenerator and publishHistory', () => {
  it('rotates article types predictably by JST day of week', () => {
    expect(resolveAutoArticleType('2026-11-30')).toBe('daily-market'); // Mon
    expect(resolveAutoArticleType('2026-12-01')).toBe('card-valuation'); // Tue
    expect(resolveAutoArticleType('2026-12-02')).toBe('grading-spread'); // Wed
    expect(resolveAutoArticleType('2026-12-03')).toBe('daily-market'); // Thu
    expect(resolveAutoArticleType('2026-12-04')).toBe('card-valuation'); // Fri
    expect(resolveAutoArticleType('2026-12-05')).toBe('exit-strategy'); // Sat
    expect(resolveAutoArticleType('2026-12-06')).toBe('card-valuation'); // Sun
  });

  it('generates all 4 article types with valid compliance checks in rule-based mode', async () => {
    const types = ['daily-market', 'card-valuation', 'grading-spread', 'exit-strategy'] as const;

    for (const articleType of types) {
      const article = await generateBlogArticle({
        articleType,
        asOfDateJst: '2026-12-03',
        geminiOptions: { enableAi: false },
      });

      expect(article.articleType).toBe(articleType);
      expect(article.compliance.valid, `${articleType} errors: ${article.compliance.errors.join('; ')}`).toBe(true);
      expect(article.htmlBody).toContain('data-compliance="pr-disclosure"');
      expect(article.htmlBody).toContain('data-compliance="financial-disclaimer"');
      expect(article.htmlBody).not.toContain('<script');
      expect(article.generatedBy).toBe('rule-based');
    }
  });

  it('selects unposted card first and falls back to oldest posted card', () => {
    const profiles = buildAllFinancialProfiles(getLogicalCards(), getPhysicalCards(), getDecks());
    const first = selectNextCardForValuation(profiles, { records: [] });
    const second = selectNextCardForValuation(profiles, {
      records: [
        {
          publishedAt: '2026-12-03T00:00:00Z',
          asOfDateJst: '2026-12-03',
          articleType: 'card-valuation',
          dedupeKey: `card-valuation:${first.physicalCard.id}:2026-12-03`,
          title: 'test',
          categoryName: '個別銘柄分析',
          postId: '100',
          postUrl: 'https://syoshinsya2525.seesaa.net/article/100.html',
          publishMode: 'publish',
          targetCardId: first.physicalCard.id,
        },
      ],
    });

    expect(second.physicalCard.id).not.toBe(first.physicalCard.id);
  });
});
