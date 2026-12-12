import { describe, expect, it } from 'vitest';
import { generateBlogArticle } from '@/blog/articleGenerator';
import { selectNextDeckForGuide } from '@/blog/publishHistory';
import { DECK_GUIDE_BLUEPRINTS, getDeckGuideBlueprint } from '@/data/deckGuides';
import { DECK_ARCHETYPES } from '@/data/decks';
import {
  buildCopyProbabilityStats,
  computeDeckMulliganStats,
  probAtLeastK,
  probAtLeastOne,
  probBothInDraw,
} from '@/lib/deckProbability';

describe('deckProbability & 5-step deck-guide', () => {
  it('matches exact hypergeometric probabilities from the deck guide manual', () => {
    // 1 copy prized in 6 cards = 10.00%
    expect(buildCopyProbabilityStats(1, 60).atLeastOnePrizedPct).toBe(10);

    // 2 copies: 1+ prized = 19.15%, all prized = 0.85%
    const two = buildCopyProbabilityStats(2, 60);
    expect(two.atLeastOnePrizedPct).toBe(19.15);
    expect(two.allPrizedPct).toBe(0.85);

    // 3 copies: 8-card draw = 35.42%, all prized = 0.06%
    const three = buildCopyProbabilityStats(3, 60);
    expect(three.opening8Pct).toBe(35.42);
    expect(three.allPrizedPct).toBe(0.06);

    // 4 copies: 7-card = 39.95%, 8-card = 44.48%, 1+ prized = 35.15%, 2+ prized = 4.63%
    const four = buildCopyProbabilityStats(4, 60);
    expect(four.opening7Pct).toBe(39.95);
    expect(four.opening8Pct).toBe(44.48);
    expect(four.atLeastOnePrizedPct).toBe(35.15);
    expect(probAtLeastK(60, 4, 6, 2)).toBe(4.63);

    // Mulligan / hit-card totals: 8 -> 65.36%, 10 -> 74.14%, 12 -> 80.94%
    expect(probAtLeastOne(60, 8, 7)).toBe(65.36);
    expect(computeDeckMulliganStats(10, 60).hasBasicOpening7Pct).toBe(74.14);
    expect(computeDeckMulliganStats(10, 60).mulliganPct).toBe(25.86);
    expect(probAtLeastOne(60, 12, 7)).toBe(80.94);

    // 4+4 2-card combo in 7 cards = 14.54%
    expect(probBothInDraw(60, 4, 4, 7)).toBe(14.54);
  });

  it('provides valid 5-step blueprints referencing real cards in every deck', () => {
    for (const deck of DECK_ARCHETYPES) {
      const bp = getDeckGuideBlueprint(deck.slug);
      expect(bp, `Missing blueprint for ${deck.slug}`).toBeDefined();
      const cardIdsInDeck = new Set(deck.cards.map((c) => c.logicalCardId));

      for (const hitId of bp!.hitCardIds) {
        expect(cardIdsInDeck.has(hitId), `${deck.slug} hitCardId ${hitId} missing`).toBe(true);
      }
      for (const group of bp!.roleGroups) {
        for (const cid of group.cardIds) {
          expect(cardIdsInDeck.has(cid), `${deck.slug} roleGroup cardId ${cid} missing`).toBe(true);
        }
      }
      expect(bp!.excludedCards.length).toBeGreaterThanOrEqual(2);
      expect(bp!.matchups.length).toBeGreaterThanOrEqual(3);
    }
    expect(Object.keys(DECK_GUIDE_BLUEPRINTS)).toHaveLength(DECK_ARCHETYPES.length);
  });

  it('rotates through unposted decks before repeating oldest in selectNextDeckForGuide', () => {
    const first = selectNextDeckForGuide(DECK_ARCHETYPES, { records: [] });
    const second = selectNextDeckForGuide(DECK_ARCHETYPES, {
      records: [
        {
          publishedAt: '2026-12-07T00:00:00Z',
          asOfDateJst: '2026-12-07',
          articleType: 'deck-guide',
          dedupeKey: `deck-guide:${first.slug}:2026-12-07`,
          title: 'test',
          categoryName: 'デッキ解説・構築ガイド',
          postId: '200',
          postUrl: 'https://pokmon.doorblog.jp/archives/200.html',
          publishMode: 'publish',
          targetDeckSlug: first.slug,
        },
      ],
    });
    expect(second.slug).not.toBe(first.slug);
  });

  it('generates compliant 5-step deck-guide articles with full 60-card buy links for all 6 decks', async () => {
    for (const deck of DECK_ARCHETYPES) {
      const article = await generateBlogArticle({
        articleType: 'deck-guide',
        targetDeckSlug: deck.slug,
        asOfDateJst: '2026-12-07',
        geminiOptions: { enableAi: false },
      });

      expect(
        article.compliance.valid,
        `${deck.slug} compliance errors: ${article.compliance.errors.join('; ')}`,
      ).toBe(true);
      expect(article.targetDeckSlug).toBe(deck.slug);
      expect(article.htmlBody).toContain('STEP 1.');
      expect(article.htmlBody).toContain('STEP 2.');
      expect(article.htmlBody).toContain('STEP 3.');
      expect(article.htmlBody).toContain('STEP 4.');
      expect(article.htmlBody).toContain('STEP 5.');
      expect(article.htmlBody).toContain('優先度A');
      expect(article.htmlBody).toContain('全60枚 通常版合計目安');
      expect(article.htmlBody).toContain('ck.jp.ap.valuecommerce.com/servlet/referral?sid=3791170&amp;pid=892765216');
      expect(article.htmlBody).toContain('tag=blogseesaa090-22&amp;linkCode=ll2&amp;ref_=as_li_ss_tl');
      expect(article.htmlBody).toContain('px.a8.net/svt/ejp?a8mat=4BIINW+9K4S5E+49YI+BZGEQ');
      expect(article.htmlBody).not.toContain('楽天で探す');
      expect(article.htmlBody).not.toContain('>楽天<');
      expect(article.htmlBody).not.toContain('<script');
    }
  });
});
