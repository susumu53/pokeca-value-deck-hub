import { describe, expect, it } from 'vitest';
import { generateBlogArticle, resolveAutoArticleType } from '@/blog/articleGenerator';
import {
  selectNextCardForValuation,
  selectNextHistoricalAsset,
} from '@/blog/publishHistory';
import { BlogArticleType } from '@/blog/types';
import { HISTORICAL_ASSET_CASE_STUDIES } from '@/data/historicalAssets';
import { buildAllFinancialProfiles } from '@/lib/financialMetrics';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';

describe('articleGenerator and publishHistory', () => {
  it('rotates all 7 weekly article types across Mon-Sun in JST', () => {
    expect(resolveAutoArticleType('2026-11-30')).toBe('high-value-ranking'); // Mon
    expect(resolveAutoArticleType('2026-12-01')).toBe('spread-exit'); // Tue
    expect(resolveAutoArticleType('2026-12-02')).toBe('grading-spread'); // Wed
    expect(resolveAutoArticleType('2026-12-03')).toBe('catalyst-watchlist'); // Thu
    expect(resolveAutoArticleType('2026-12-04')).toBe('deck-cost-analysis'); // Fri
    expect(resolveAutoArticleType('2026-12-05')).toBe('card-valuation'); // Sat
    expect(resolveAutoArticleType('2026-12-06')).toBe('asset-history'); // Sun
  });

  it('generates all 9 supported article types with valid compliance checks and cross-check links', async () => {
    const types: BlogArticleType[] = [
      'high-value-ranking',
      'spread-exit',
      'grading-spread',
      'catalyst-watchlist',
      'deck-cost-analysis',
      'card-valuation',
      'asset-history',
      'daily-market',
      'exit-strategy',
      'intel-digest',
      'deck-guide',
      'high-value-report',
    ];

    for (const articleType of types) {
      const article = await generateBlogArticle({
        articleType,
        asOfDateJst: '2026-12-03',
        geminiOptions: { enableAi: false },
      });

      expect(article.articleType).toBe(articleType);
      expect(
        article.compliance.valid,
        `${articleType} errors: ${article.compliance.errors.join('; ')}`,
      ).toBe(true);
      expect(article.htmlBody).toContain('data-compliance="pr-disclosure"');
      expect(article.htmlBody).toContain('data-compliance="financial-disclaimer"');
      expect(article.htmlBody).toContain('30秒でわかる');
      expect(article.htmlBody).toContain('この記事のもくじ');
      expect(article.htmlBody).toContain('かんたん用語ガイド');
      expect(article.htmlBody).toContain('rel="sponsored nofollow noopener noreferrer"');
      expect(article.htmlBody).toContain('pk-lead-card-thumb');
      expect(article.htmlBody).toContain('item-shopping.c.yimg.jp');
      expect(article.htmlBody).not.toContain('width:84px');
      expect(article.htmlBody).not.toContain('<script');
      expect(article.generatedBy).toBe('rule-based');

      if (articleType === 'deck-cost-analysis') {
        expect(article.htmlBody).toContain('ポケカ飯');
        expect(article.htmlBody).toContain('ポケカ入賞デッキ');
      }
      if (articleType === 'high-value-ranking' || articleType === 'card-valuation') {
        expect(article.htmlBody).toContain('トレチャート');
        expect(article.htmlBody).toContain('PriceCharting');
      }
      if (articleType === 'card-valuation') {
        expect(article.htmlBody).toContain('FEATURED CARD ANALYTICS');
      }
      if (articleType === 'intel-digest') {
        expect(article.htmlBody).toContain('国内外ポケカ多系統ニュースレーダー');
        expect(article.htmlBody).toContain('情報源横断トレンドキーワード');
      }
      if (articleType === 'deck-guide') {
        expect(article.htmlBody).toContain('STEP 1.');
        expect(article.htmlBody).toContain('全60枚 通常版合計目安');
      }
      if (articleType === 'high-value-report') {
        expect(article.htmlBody).toContain('ミュウ（R）RGB');
        expect(article.htmlBody).toContain('メガリザードンYex');
        expect(article.htmlBody).toContain('ハドウシーカー');
        expect(article.htmlBody).toContain('30th CELEBRATION');
        expect(article.htmlBody).toContain('item-shopping.c.yimg.jp');
        expect(article.htmlBody).not.toContain('pokemon-card.com/assets/images/card_images');
        expect(article.htmlBody).not.toContain('楽天で探す');
        expect(article.htmlBody).not.toContain('>楽天<');
      }
    }

    const withThumb = await generateBlogArticle({
      articleType: 'high-value-ranking',
      asOfDateJst: '2026-12-03',
      eyecatchUrl: 'https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/test/eyecatch.png',
      geminiOptions: { enableAi: false },
    });
    expect(withThumb.compliance.valid).toBe(true);
    expect(withThumb.htmlBody).toContain('pk-card-eyecatch');
    expect(withThumb.htmlBody).toContain('pk-lead-card-thumb');
    expect(withThumb.htmlBody).toContain('pk-category-footer-banner');
    expect(withThumb.htmlBody).toContain(
      'src="https://livedoor.blogimg.jp/ranking000-kmxqorh8/imgs/test/eyecatch.png"',
    );
    const firstImgMatch = withThumb.htmlBody.match(/<img\b[^>]*src="([^"]+)"/i);
    expect(firstImgMatch?.[1]).toContain('item-shopping.c.yimg.jp');
    expect(withThumb.htmlBody).toMatch(/width:(185px|180px|100%;max-width:210px|230px)/);
    expect(withThumb.htmlBody).toContain(
      'ck.jp.ap.valuecommerce.com/servlet/referral?sid=3791170&amp;pid=892765216',
    );
    expect(withThumb.htmlBody).toContain(
      'ad.jp.ap.valuecommerce.com/servlet/gifbanner?sid=3791170&amp;pid=892765216',
    );
    expect(withThumb.htmlBody).toContain('tag=blogseesaa090-22&amp;linkCode=ll2&amp;ref_=as_li_ss_tl');
    expect(withThumb.htmlBody).not.toContain('楽天で探す');
    expect(withThumb.htmlBody).not.toContain('>楽天<');
    // Regression guard: never emit >100% fake liquidation ratios or mismatched 236 yen Gengar MB
    expect(withThumb.htmlBody).not.toMatch(/高換金\s*(?:1\d\d|[2-9]\d\d)\.\d%/);
    expect(withThumb.htmlBody).not.toContain('>236円<');

    for (const articleType of ['high-value-ranking', 'spread-exit', 'card-valuation'] as const) {
      const a8Article = await generateBlogArticle({
        articleType,
        asOfDateJst: '2026-12-03',
        geminiOptions: { enableAi: false },
      });
      expect(a8Article.htmlBody).toContain('https://px.a8.net/svt/ejp?a8mat=4BIINW+9ERVPE+2QOI+1BUE6A');
      expect(a8Article.htmlBody).toContain('https://px.a8.net/svt/ejp?a8mat=4BIINW+9HR1QA+1SOW+2HFQHU');
      expect(a8Article.htmlBody).toContain('https://px.a8.net/svt/ejp?a8mat=4BIINW+8FNB0I+3NFE+626XU');
      expect(a8Article.htmlBody).toContain('https://px.a8.net/svt/ejp?a8mat=4BIINW+9K4S5E+49YI+BZGEQ');
      expect(a8Article.htmlBody).toContain('https://www13.a8.net/0.gif?a8mat=4BIINW+9ERVPE+2QOI+1BUE6A');
      expect(a8Article.htmlBody).toContain('https://www12.a8.net/0.gif?a8mat=4BIINW+9HR1QA+1SOW+2HFQHU');
      expect(a8Article.htmlBody).toContain('https://www10.a8.net/0.gif?a8mat=4BIINW+8FNB0I+3NFE+626XU');
      expect(a8Article.htmlBody).toContain('https://www10.a8.net/0.gif?a8mat=4BIINW+9K4S5E+49YI+BZGEQ');
    }
  });

  it('selects unposted card and unposted historical case first, then rotates oldest', () => {
    const profiles = buildAllFinancialProfiles(getLogicalCards(), getPhysicalCards(), getDecks());
    const firstCard = selectNextCardForValuation(profiles, { records: [] });
    const secondCard = selectNextCardForValuation(profiles, {
      records: [
        {
          publishedAt: '2026-12-03T00:00:00Z',
          asOfDateJst: '2026-12-03',
          articleType: 'card-valuation',
          dedupeKey: `card-valuation:${firstCard.physicalCard.id}:2026-12-03`,
          title: 'test',
          categoryName: '個別銘柄分析',
          postId: '100',
          postUrl: 'https://pokmon.doorblog.jp/archives/100.html',
          publishMode: 'publish',
          targetCardId: firstCard.physicalCard.id,
        },
      ],
    });
    expect(secondCard.physicalCard.id).not.toBe(firstCard.physicalCard.id);

    const firstCase = selectNextHistoricalAsset(HISTORICAL_ASSET_CASE_STUDIES, { records: [] });
    const secondCase = selectNextHistoricalAsset(HISTORICAL_ASSET_CASE_STUDIES, {
      records: [
        {
          publishedAt: '2026-12-03T00:00:00Z',
          asOfDateJst: '2026-12-03',
          articleType: 'asset-history',
          dedupeKey: `asset-history:${firstCase.id}:2026-12-03`,
          title: 'test',
          categoryName: '高額カード史・解説',
          postId: '101',
          postUrl: 'https://pokmon.doorblog.jp/archives/101.html',
          publishMode: 'publish',
          targetHistoryId: firstCase.id,
        },
      ],
    });
    expect(secondCase.id).not.toBe(firstCase.id);
  });
});
