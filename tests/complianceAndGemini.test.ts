import { describe, expect, it } from 'vitest';
import {
  buildFinancialDisclaimerHtml,
  buildPrDisclosureHtml,
  containsForbiddenClaims,
  validateArticleCompliance,
} from '@/blog/compliance';
import { generateEditorialCommentary } from '@/blog/geminiEnhancer';
import { EditorialContext } from '@/blog/types';

const SAMPLE_CONTEXT: EditorialContext = {
  articleType: 'daily-market',
  asOfDateJst: '2026-12-03',
  headline: '2026-12-03 ポケカ資産市場サマリー',
  metricsSummary: {
    trackedAssetCount: 30,
    avgLiquidationRatioPct: 74.2,
  },
  highlights: ['高額SAR枠の平均換金率は74%台を維持'],
  riskFactors: ['Hレギュ落ち接近に伴う汎用カードの流動性変動に注意'],
};

describe('compliance and geminiEnhancer', () => {
  it('validates compliant articles and blocks missing disclosures or forbidden hype phrases', () => {
    const pr = buildPrDisclosureHtml();
    const disclaimer = buildFinancialDisclaimerHtml({
      asOfDateJst: '2026-12-03',
      liveVerifiedCount: 12,
      trackedAssetCount: 30,
      sourceNotes: ['Yahoo!ショッピングAPI実測'],
      generatedBy: 'rule-based',
    });

    const ok = validateArticleCompliance({
      title: '【2026-12-03】ポケカ資産・流動性レポート',
      categoryName: '市況レポート',
      htmlBody: `${pr}<p>分析本文</p>${disclaimer}`,
    });
    expect(ok.valid).toBe(true);
    expect(ok.errors).toEqual([]);

    const bad = validateArticleCompliance({
      title: 'テスト',
      categoryName: '市況レポート',
      htmlBody: '<p>このカードは必ず儲かる！オンラインオリパで狙おう</p><script>alert(1)</script>',
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(4);
    expect(containsForbiddenClaims('必ず儲かる')).toContain('必ず儲かる');
  });

  it('uses rule-based fallback when GEMINI_API_KEY is unset and parses valid Gemini JSON when provided', async () => {
    const ruleBased = await generateEditorialCommentary(SAMPLE_CONTEXT, {
      apiKey: '',
    });
    expect(ruleBased.generatedBy).toBe('rule-based');
    expect(ruleBased.leadParagraph.length).toBeGreaterThan(20);

    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      leadParagraph: '高額SAR枠の換金率は74%台で推移しています。',
                      analystInsight: 'スプレッド縮小銘柄を中心に流動性が改善しています。',
                      riskNote: 'Hレギュレーション改定の影響に留意が必要です。',
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );

    const aiResult = await generateEditorialCommentary(SAMPLE_CONTEXT, {
      apiKey: 'dummy-key',
      model: 'gemini-2.5-flash',
      fetchImpl: mockFetch,
    });
    expect(aiResult.generatedBy).toBe('gemini');
    expect(aiResult.model).toBe('gemini-2.5-flash');
    expect(aiResult.leadParagraph).toContain('74%');

    const unsafeAiFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      leadParagraph: 'この銘柄は必ず儲かるため今すぐ買うべきです。',
                      analystInsight: '元本保証に近い安定性があります。',
                      riskNote: 'リスクはありません。',
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      );

    const safeFallback = await generateEditorialCommentary(SAMPLE_CONTEXT, {
      apiKey: 'dummy-key',
      fetchImpl: unsafeAiFetch,
    });
    expect(safeFallback.generatedBy).toBe('rule-based');
  });
});
