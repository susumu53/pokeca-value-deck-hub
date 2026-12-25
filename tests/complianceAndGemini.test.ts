import { describe, expect, it } from 'vitest';
import {
  buildFinancialDisclaimerHtml,
  buildMediaDisclaimerHtml,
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

  it('validates media-domain articles, blocks Annict image hotlinks, and enforces standalone YouTube sections', () => {
    const pr = buildPrDisclosureHtml();
    const mediaDisclaimer = buildMediaDisclaimerHtml({
      asOfDateJst: '2026-12-24',
      domain: 'game',
      sourceNotes: ['Steam公式API', 'Twitch Helix匿名集計'],
      generatedBy: 'rule-based',
      includesYoutubeStandalone: true,
    });

    const ok = validateArticleCompliance({
      title: '【2026-12-24】配信者で人気のゲームTOP10まとめ',
      categoryName: '配信人気ゲーム',
      domain: 'game',
      htmlBody: `${pr}<div data-youtube-section="standalone" data-youtube-items="1">YouTube枠</div>${mediaDisclaimer}`,
    });
    expect(ok.valid).toBe(true);

    const annictHotlink = validateArticleCompliance({
      title: '【2026-12-24】今期アニメランキングTOP10',
      categoryName: '今期アニメランキング',
      domain: 'anime',
      htmlBody: `${pr}<img src="https://cdn.annict.com/test.jpg" />${mediaDisclaimer}`,
    });
    expect(annictHotlink.valid).toBe(false);
    expect(annictHotlink.errors.some((e) => e.includes('Annict'))).toBe(true);

    const mixedYoutube = validateArticleCompliance({
      title: '【2026-12-24】配信人気ゲームまとめ',
      categoryName: '配信人気ゲーム',
      domain: 'game',
      htmlBody: `${pr}<div data-youtube-items="1">混在</div>${mediaDisclaimer}`,
    });
    expect(mixedYoutube.valid).toBe(false);
    expect(mixedYoutube.errors.some((e) => e.includes('standalone'))).toBe(true);

    const animePr = buildPrDisclosureHtml('anime');
    expect(animePr).not.toContain('相場・流動性');
    expect(animePr).not.toContain('価格変動');
    expect(animePr).toContain('動画配信サービス');

    const gamePr = buildPrDisclosureHtml('game');
    expect(gamePr).not.toContain('相場・流動性');
    expect(gamePr).not.toContain('価格変動');
    expect(gamePr).toContain('公式ストア');
  });

  it('parses structured media itemReviews and spotlightPoints from Gemini while filtering forbidden text and filling missing keys', async () => {
    const mediaContext: EditorialContext = {
      articleType: 'anime-work-spotlight',
      asOfDateJst: '2026-12-25',
      headline: '『テスト作品』注目特集',
      domain: 'anime',
      metricsSummary: { animeCount: 2 },
      highlights: ['無料公式PV公開中'],
      riskFactors: ['配信状況は変動する場合があります'],
      featuredItems: [
        {
          key: 'work-a',
          title: 'テスト作品A',
          meta: 'コメント率25% / TOKYO MX',
          tags: ['公式PV'],
        },
        {
          key: 'work-b',
          title: 'テスト作品B',
          meta: 'Netflix日本3位',
          tags: ['一挙'],
        },
      ],
    };

    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      leadParagraph: '今週じっくり観たい『テスト作品A』をピックアップ！',
                      analystInsight: '実況の盛り上がりも高く、今追いかけやすい1本です。',
                      riskNote: '配信状況は各公式サイトでご確認ください。',
                      spotlightPoints: [
                        '無料公式PVでテンポの良さをまずチェック',
                        'コメント率25%の実況熱をSNSと一緒に楽しむ',
                        '気になったら原作コミックで心理描写を深掘り',
                      ],
                      itemReviews: {
                        'work-a': {
                          summary: 'テンポの良い掛け合いが光る話題作。',
                          whyHot: 'コメント率25%で実況が白熱中。',
                          recommendedFor: 'みんなで盛り上がりたい人',
                        },
                        'work-b': {
                          summary: '必ず儲かるオンラインオリパ！',
                          whyHot: 'NGテキストテスト',
                          recommendedFor: '除外されるべき',
                        },
                      },
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );

    const result = await generateEditorialCommentary(mediaContext, {
      apiKey: 'dummy-key',
      fetchImpl: mockFetch,
    });
    expect(result.generatedBy).toBe('gemini');
    expect(result.spotlightPoints).toHaveLength(3);
    expect(result.itemReviews?.['work-a']?.summary).toBe('テンポの良い掛け合いが光る話題作。');
    // work-b had forbidden phrases so rule-based fallback must be kept safely
    expect(result.itemReviews?.['work-b']?.summary).not.toContain('必ず儲かる');
    expect(result.itemReviews?.['work-b']?.summary).toContain('テスト作品B');
  });
});
