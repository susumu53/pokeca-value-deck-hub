import { describe, expect, it } from 'vitest';
import {
  buildFinancialDisclaimerHtml,
  buildMediaDisclaimerHtml,
  buildPrDisclosureHtml,
  containsForbiddenClaims,
  validateArticleCompliance,
} from '@/blog/compliance';
import {
  buildRuleBasedAnimeNewsDigest,
  buildRuleBasedSpotlightDeepDive,
  generateAnimeNewsDigest,
  generateEditorialCommentary,
  generateSpotlightDeepDive,
} from '@/blog/geminiEnhancer';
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

  it('produces honest 2-sided viewerReceptionAnalysis and characterBlurbs in spotlight deep dives', async () => {
    const input = {
      asOfDateJst: '2026-12-27',
      title: 'テストコメディ学園',
      genres: ['コメディ', '学園'],
      episodeInfo: 'TV・全12話',
      dossier: {
        studios: ['テストスタジオ'],
        mainStaff: ['監督：山田太郎'],
        characters: [{ name: '主人公A', voiceActor: '声優A', role: 'MAIN' as const, description: null }],
        themeSongs: [],
        seriesRelations: [],
        viewerReception: {
          averageScore: 74,
          scoredVotersCount: 5000,
          favouritesCount: 1200,
          popularityCount: 60000,
          tier90To100Pct: 35,
          tier80sPct: 30,
          tier70sPct: 18,
          tier60OrBelowPct: 17,
          activeViewersCount: 4000,
          completedCount: 1200,
          watchingCount: 2400,
          planningCount: 5000,
          droppedCount: 200,
          completionOrContinuePct: 90,
          dropRatePct: 5,
          viewerTags: [
            { label: 'お色気・下ネタ要素', agreementPct: 82 },
            { label: 'ドタバタコメディ', agreementPct: 94 },
          ],
          notableRankings: [],
          niconicoTopEpisodes: [
            {
              contentId: 'so123456',
              episodeLabel: '第1話「開幕」',
              viewCounter: 300000,
              commentCounter: 30000,
              likeCounter: 5000,
              commentRatioPct: 10,
              watchUrl: 'https://www.nicovideo.jp/watch/so123456',
            },
          ],
        },
        fetchedAt: '2026-12-27T00:00:00Z',
      },
      metrics: { watchersCount: 2900 },
    };

    const ruleBased = buildRuleBasedSpotlightDeepDive(input);
    expect(ruleBased.viewerReceptionAnalysis.overallVerdict).toContain('74/100点');
    expect(ruleBased.viewerReceptionAnalysis.overallVerdict).toContain('合う・合わないがはっきり分かれる');
    expect(ruleBased.viewerReceptionAnalysis.praisedPoints).toHaveLength(3);
    expect(ruleBased.viewerReceptionAnalysis.divisiveOrCautionPoints[0]).toContain('お色気・下ネタ');
    expect(ruleBased.worldKeywords.length).toBeGreaterThanOrEqual(2);
    expect(ruleBased.productionHighlights.length).toBeGreaterThanOrEqual(1);
    expect(ruleBased.sourceGuide.continuationHint.length).toBeGreaterThan(20);
    expect(ruleBased.episodeHighlights?.['so123456']).toContain('30,000コメント');

    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      leadParagraph: 'テンポの良い学園ギャグとして好みがはっきり分かれる1作です。',
                      storyOverview: '平凡な高校生が生徒会に入り、癖の強い仲間とドタバタを繰り広げる物語です。',
                      deepPoints: [
                        { heading: '一話完結で笑えるギャグ構成', body: '短いテンポでボケとツッコミが畳み掛けられ、肩の力を抜いて観られるのが最大の強みです。学園コメディならではの軽快な空気感を序盤からしっかり楽しめます。' },
                        { heading: '声優陣の振り切った演技力', body: 'テストスタジオの軽快な演出に合わせ、声優Aらの振り切った演技がキャラクターの勢いを一段と引き立て、会話のテンポ感そのものが笑いを生み出します。' },
                        { heading: 'ニコニコ実況での高い盛り上がり', body: '第1話から30,000コメントを集めるほど実況適性が高く、画面の勢いに合わせてツッコミながら観ると面白さが倍増するタイプの作品に仕上がっています。' },
                      ],
                      characterFocus: '主人公A（CV: 声優A）のツッコミが全体のテンポを握っています。',
                      watchingGuide: '1話完結寄りで気軽に第1話から試しやすい構成です。',
                      recommendedAudience: '勢いのある学園ギャグが好きな人',
                      viewerReceptionAnalysis: {
                        overallVerdict: '平均74/100点・60点以下が17%と、刺さる層には熱狂される一方でノリの合う・合わないがはっきり出る評価傾向です。',
                        praisedPoints: [
                          '投票タグ「ドタバタコメディ」合意率94%が示す通り、ギャグの勢いとテンポの良さが強く支持されています。',
                          'ニコニコ公式配信の第1話が30,000コメント（コメ率10%）を記録し、実況視聴での盛り上がりが際立っています。',
                          'テストスタジオの演出と声優陣の掛け合いが噛み合い、キャラの勢いがそのまま笑いにつながっています。',
                        ],
                        divisiveOrCautionPoints: [
                          'お色気・下ネタ要素の合意率が82%と高く、家族視聴や爽やかな学園ドラマを期待する人には不向きです。',
                          '勢い重視のコメディ寄りのため、重厚なストーリー展開やシリアスな人間ドラマを求めると物足りなく感じる場合があります。',
                        ],
                      },
                      characterBlurbs: {
                        主人公A: '常識人ポジションで生徒会メンバーの暴走にツッコミを入れ続ける主人公。',
                      },
                      analystInsight: '実況向きの勢いがあるコメディなので、まず第1話でノリが合うか試すのが確実です。',
                      riskNote: '配信状況は各公式サイトでご確認ください。',
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );

    const aiResult = await generateSpotlightDeepDive(input, {
      apiKey: 'dummy-key',
      fetchImpl: mockFetch,
    });
    expect(aiResult.generatedBy).toBe('gemini');
    expect(aiResult.viewerReceptionAnalysis.praisedPoints).toHaveLength(3);
    expect(aiResult.viewerReceptionAnalysis.divisiveOrCautionPoints).toHaveLength(2);
    expect(aiResult.characterBlurbs?.['主人公A']).toContain('ツッコミ');
  });

  it('builds and parses anime news digests while stripping third-party outlet names', async () => {
    const input = {
      asOfDateJst: '2026-12-27',
      nextSeasonLabelJa: '2027年冬',
      clusteredTopics: [
        {
          topicKey: 'gundam',
          categoryBadge: '新作・制作決定',
          coverageCount: 9,
          representativeHeadline: 'ガンダム新作『RG XARX-ZERO』来年4月放送決定',
          factualHeadlines: [
            'ガンダム新作『RG XARX-ZERO』来年4月放送決定',
            '27年ぶりにフジテレビ系でTVシリーズ放送へ',
          ],
        },
      ],
      recentPvs: [
        {
          videoId: 'r9DnqHnNDh4',
          title: 'シャンフロ3期メインPV',
          channelTitle: '公式チャンネル',
          matchedTitle: 'シャングリラ・フロンティア',
          publishedAt: '2026-12-26T10:00:00Z',
        },
      ],
      nextSeasonWorks: [
        {
          nativeTitle: 'マッシュル 最終試験編',
          popularity: 52411,
          startDateLabel: '2027年1月10日〜',
          studioName: 'A-1 Pictures',
          sourceLabel: '漫画原作',
          genres: ['アクション'],
        },
      ],
    };

    const fb = buildRuleBasedAnimeNewsDigest(input);
    expect(fb.topics).toHaveLength(1);
    expect(fb.leadParagraph).toContain('2027年冬');
    expect(fb.nextSeasonNotes['マッシュル 最終試験編']).toContain('A-1 Pictures');

    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      leadParagraph: '今週はガンダム新作『RG XARX-ZERO』の2027年4月放送決定が最大のニュース。2027年冬アニメ期待1位『マッシュル 最終試験編』の最新情報もあわせて整理します。',
                      topics: [
                        {
                          topicKey: 'gundam',
                          headline: '完全新作ガンダムが27年ぶりにフジテレビ系で放送決定',
                          whatHappened: '完全新作TVシリーズ『機動戦士ガンダムRG XARX-ZERO』が2027年4月より放送開始されると発表されました。Yahoo!ニュース',
                          whyItMatters: '長年のシリーズファンにとっても大きな節目であり、今後の追加キャストや続報PVが注目されます。',
                        },
                      ],
                      pvNotes: {
                        r9DnqHnNDh4: '新シーズンのアクション作画と主題歌の勢いを一足先に確認できるメインPVです。',
                      },
                      nextSeasonNotes: {
                        'マッシュル 最終試験編': '2027年1月10日放送開始予定。A-1 Pictures制作で、期待登録52,411人を集める注目続編です。',
                      },
                      analystInsight: '大型新作の発表と来期スタート作のPV公開が重なった充実の一週間です。',
                      riskNote: '放送日や配信予定は変更される場合があります。',
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );

    const res = await generateAnimeNewsDigest(input, {
      apiKey: 'dummy-key',
      fetchImpl: mockFetch,
    });
    expect(res.generatedBy).toBe('gemini');
    expect(res.topics[0].whatHappened).not.toContain('Yahoo!ニュース');
    expect(res.pvNotes['r9DnqHnNDh4']).toContain('メインPV');
  });
});
