import {
  AffiliateConfig,
  buildAffiliateAmazonUrl,
  hasAmazonAffiliate,
  hasYahooAffiliate,
  wrapYahooAffiliateUrl,
} from '@/blog/affiliate';
import {
  OfficialVideoEmbedItem,
  renderCollapsibleYoutubeEmbed,
} from '@/blog/animeGameTemplates';
import { escapeHtml } from '@/blog/compliance';
import {
  calculateStrongestTotalScore,
  FIVE_STRENGTH_DIMENSIONS,
  FOUR_AXIS_CONCLUSIONS,
  FOUR_AXIS_POPULAR_TABLE,
  RECENT_2025_2026_TRENDS,
  resolveStrongestScoreRank,
  STRONGEST_EVALUATION_CRITERIA,
  STRONGEST_READING_CHECKPOINTS,
  StrongestCharacterProfile,
  StrongestMatchupCard,
  StrongestRankingTheme,
  THREE_DEBATE_RULES,
  VSBW_TIER_TABLE,
} from '@/data/strongestAnimeCharacters';

function buildPrimeVideoSearchUrl(workTitle: string, config: AffiliateConfig): string {
  const base = `https://www.amazon.co.jp/s?k=${encodeURIComponent(workTitle)}&i=instant-video`;
  const tag = config.amazonAssociateTag?.trim();
  return tag ? `${base}&tag=${encodeURIComponent(tag)}` : base;
}

function renderDimensionMeter(level: 1 | 2 | 3 | 4 | 5): string {
  const filled = '★'.repeat(level);
  const empty = '☆'.repeat(5 - level);
  const bg = level >= 5 ? '#7c3aed' : level === 4 ? '#4f46e5' : level === 3 ? '#0284c7' : level === 2 ? '#0d9488' : '#b45309';
  return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${bg};color:#fff;font-size:11px;font-weight:800;letter-spacing:0.5px;">${filled}${empty} Lv${level}/5</span>`;
}

function renderPowerScoreBadge(totalScore: number): string {
  const rankInfo = resolveStrongestScoreRank(totalScore);
  return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${rankInfo.color};color:#fff;font-size:11px;font-weight:900;">${totalScore}/100点（${rankInfo.rank}）</span>`;
}

function renderWorkLinksStrip(
  workTitle: string,
  searchKeyword: string,
  config: AffiliateConfig,
): string {
  const primeUrl = buildPrimeVideoSearchUrl(searchKeyword, config);
  const amazonKw = `${searchKeyword} 原作`;
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const secondary = [
    showAmazon
      ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(amazonKw, config))}" target="_blank" rel="sponsored nofollow noopener" style="color:#92400e;font-weight:700;text-decoration:none">Amazon</a>`
      : '',
    showYahoo
      ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(amazonKw)}`, config))}" target="_blank" rel="sponsored nofollow noopener" style="color:#b91c1c;font-weight:700;text-decoration:none">Yahoo!</a>`
      : '',
  ]
    .filter(Boolean)
    .join(' / ');

  return `<div style="margin-top:9px;padding-top:8px;border-top:1px solid #e2e8f0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px"><a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener" style="display:inline-block;padding:5px 10px;background:#0284c7;color:#fff;border-radius:6px;font-weight:800;text-decoration:none">▶ Prime Videoで『${escapeHtml(workTitle)}』を見る →</a>${secondary ? `<span style="font-size:10.5px;color:#64748b;margin-left:auto">[PR] 原作・関連: ${secondary}</span>` : ''}</div>`;
}

function renderRecentTrendsAndCheckpoints(): string {
  const trendsHtml = RECENT_2025_2026_TRENDS.map(
    (t) =>
      `<div style="padding:9px 11px;margin:0 0 7px;background:#fff;border:1px solid #e2e8f0;border-left:3px solid #f59e0b;border-radius:7px"><div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:2px">${escapeHtml(t.heading)}</div><div style="font-size:12px;line-height:1.6;color:#334155">${escapeHtml(t.body)}</div></div>`,
  ).join('');
  const checkHtml = STRONGEST_READING_CHECKPOINTS.map(
    (c) => `<li style="margin-bottom:3px">${escapeHtml(c)}</li>`,
  ).join('');
  return `<section data-strongest-trends="1" style="margin:18px 0 12px"><h2 style="margin:0 0 9px;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:6px;font-size:15px;font-weight:800">📈 2025〜2026年の最新動向＆最強論を読む3つの視点</h2>${trendsHtml}<div style="margin-top:9px;padding:10px 12px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:12px;line-height:1.6;color:#78350f"><div style="font-weight:800;margin-bottom:4px">✅ 「最強ランキング」を見極める3つのチェックポイント</div><ol style="margin:0;padding-left:18px">${checkHtml}</ol></div></section>`;
}

export function renderStrongestCharacterDeepDive(
  char: StrongestCharacterProfile,
  config: AffiliateConfig,
  options?: {
    coverImageUrl?: string | null;
    coverYahooUrl?: string | null;
    pv?: OfficialVideoEmbedItem | null;
    relatedCharacters?: StrongestCharacterProfile[];
  },
): string {
  const ev = char.powerEvaluation;
  const totalScore = calculateStrongestTotalScore(ev);
  const rankInfo = resolveStrongestScoreRank(totalScore);

  const coverHref = options?.coverYahooUrl
    ? wrapYahooAffiliateUrl(options.coverYahooUrl, config)
    : buildPrimeVideoSearchUrl(char.workSearchKeyword, config);
  const coverHtml = options?.coverImageUrl
    ? `<a href="${escapeHtml(coverHref)}" target="_blank" rel="sponsored nofollow noopener" style="display:block;flex-shrink:0;width:128px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:6px;"><img src="${escapeHtml(options.coverImageUrl)}" alt="${escapeHtml(char.workTitle)}" width="116" height="160" loading="lazy" style="width:116px;height:160px;object-fit:contain;display:block;margin:0 auto;" /></a>`
    : '';

  const scorecardHtml = STRONGEST_EVALUATION_CRITERIA.map((criterion) => {
    const item = ev[criterion.key];
    const pct = Math.max(0, Math.min(100, Math.round((item.score / 20) * 100)));
    return `<div style="padding:10px 12px;margin:0 0 8px;background:#fff;border:1px solid #e2e8f0;border-left:4px solid ${criterion.color};border-radius:8px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px;">
        <div style="font-size:13px;font-weight:900;color:#0f172a;">${escapeHtml(criterion.label)} <span style="font-size:10.5px;font-weight:600;color:#64748b;">${escapeHtml(criterion.enLabel)}</span></div>
        <div style="font-size:13.5px;font-weight:900;color:${criterion.color};">${item.score}<span style="font-size:11px;color:#64748b;font-weight:700;"> / 20点</span></div>
      </div>
      <div style="width:100%;height:8px;background:#f1f5f9;border-radius:999px;overflow:hidden;margin-bottom:5px;">
        <div style="width:${pct}%;height:100%;background:${criterion.color};border-radius:999px;"></div>
      </div>
      <div style="font-size:12px;line-height:1.6;color:#334155;">${escapeHtml(item.comment)}</div>
    </div>`;
  }).join('');

  const axes = [
    { label: '🇯🇵 国内一般投票', value: char.axisEvaluations.jpGeneralVote, color: '#be123c' },
    { label: '🌐 海外一般投票', value: char.axisEvaluations.globalGeneralVote, color: '#0369a1' },
    { label: '⚔️ 日本最強議論スレ', value: char.axisEvaluations.jpStrictDebate, color: '#4338ca' },
    { label: '📐 海外VSBW / Tier', value: char.axisEvaluations.globalStrictTier, color: '#6d28d9' },
  ];
  const axesHtml = axes
    .map(
      (a) =>
        `<div style="padding:10px 11px;background:#fff;border:1px solid #e2e8f0;border-top:3px solid ${a.color};border-radius:8px;min-width:140px;flex:1;"><div style="font-size:10.5px;font-weight:800;color:${a.color};margin-bottom:3px;">${escapeHtml(a.label)}</div><div style="font-size:12px;line-height:1.5;color:#0f172a;font-weight:700;">${escapeHtml(a.value)}</div></div>`,
    )
    .join('');

  const abilitiesHtml = char.signatureAbilities
    .map(
      (ab, idx) =>
        `<div style="padding:11px 13px;margin:0 0 9px;background:#fff;border:1px solid #cbd5e1;border-left:4px solid #6366f1;border-radius:8px;"><div style="font-size:13.5px;font-weight:900;color:#0f172a;margin-bottom:3px;">${idx + 1}. ${escapeHtml(ab.name)}</div><div style="font-size:12.5px;line-height:1.65;color:#334155;">${escapeHtml(ab.description)}</div></div>`,
    )
    .join('');

  const weakHtml = char.weaknessesAndLimits
    .map((w) => `<li style="margin-bottom:4px;">${escapeHtml(w)}</li>`)
    .join('');

  const pvHtml = options?.pv ? renderCollapsibleYoutubeEmbed(options.pv) : '';

  const relatedHtml =
    options?.relatedCharacters && options.relatedCharacters.length > 0
      ? `<div style="margin:14px 0 0;padding:11px 13px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;"><div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">🔄 同世代・比較されやすい最強候補</div><div style="display:flex;gap:8px;flex-wrap:wrap;">${options.relatedCharacters
          .slice(0, 3)
          .map(
            (rc) =>
              `<span style="display:inline-block;padding:4px 9px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;font-size:11.5px;font-weight:700;color:#1e293b;">${escapeHtml(rc.name)}（${calculateStrongestTotalScore(rc.powerEvaluation)}点）</span>`,
          )
          .join('')}</div></div>`
      : '';

  return `<article data-strongest-character="1" style="margin:8px 0 18px;">
    <div style="padding:16px;background:#fff;border:1px solid #cbd5e1;border-top:4px solid ${rankInfo.color};border-radius:12px;margin-bottom:16px;">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
        ${renderDimensionMeter(char.dimensionLevel)}
        <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#eef2ff;color:#3730a3;font-size:11px;font-weight:800;">${escapeHtml(char.archetype)}</span>
        <span style="font-size:11.5px;color:#64748b;font-weight:700;">出典：『${escapeHtml(char.workTitle)}』</span>
      </div>
      <h2 style="margin:0 0 8px;font-size:19px;font-weight:900;color:#0f172a;">${escapeHtml(char.name)} <span style="font-size:12px;font-weight:600;color:#64748b;">（${escapeHtml(char.reading)}）</span></h2>
      <div style="margin:0 0 12px;padding:11px 14px;background:#0f172a;color:#f8fafc;border-radius:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <div style="font-size:10.5px;color:#cbd5e1;font-weight:700;">最強アニメキャラ 5軸総合評価（独自採点）</div>
          <div style="font-size:24px;font-weight:900;line-height:1.2;">${totalScore}<span style="font-size:13px;color:#cbd5e1;font-weight:700;"> / 100点</span></div>
        </div>
        <div style="text-align:right;">
          <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:${rankInfo.color};color:#fff;font-size:13px;font-weight:900;">Rank ${rankInfo.rank}</span>
          <div style="font-size:11px;color:#f8fafc;margin-top:3px;font-weight:700;">${escapeHtml(rankInfo.label)}</div>
        </div>
      </div>
      <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">
        ${coverHtml}
        <div style="flex:1;min-width:210px;font-size:13.5px;line-height:1.75;color:#1e293b;">
          <p style="margin:0 0 8px;">${escapeHtml(char.overviewSummary)}</p>
          <div style="padding:8px 11px;background:#f8fafc;border-left:3px solid #6366f1;border-radius:6px;font-size:12px;color:#334155;"><strong>📌 強さの階層：</strong>${escapeHtml(char.dimensionLabel)}</div>
        </div>
      </div>
      ${pvHtml}
      ${renderWorkLinksStrip(char.workTitle, char.workSearchKeyword, config)}
    </div>

    <section data-strongest-scorecard="1" style="margin:0 0 18px;">
      <h2 style="margin:0 0 8px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #7c3aed;border-radius:6px;font-size:15.5px;font-weight:800;">📊 5軸スコア内訳（各20点・計100点満点）</h2>
      <div style="font-size:11px;color:#64748b;margin:0 0 9px 2px;">※破壊規模・異能・防御・戦闘技術・実績の再現性の5軸で編集部独自に採点した非公式考察です。</div>
      ${scorecardHtml}
    </section>

    <section data-strongest-judge-verdict="1" style="margin:0 0 18px;">
      <div style="padding:12px 14px;margin:0 0 9px;background:#eef2ff;border:1px solid #c7d2fe;border-left:4px solid #4f46e5;border-radius:8px;">
        <div style="font-size:13px;font-weight:900;color:#312e81;margin-bottom:3px;">⚖️ 総合査定コメント</div>
        <div style="font-size:12.5px;line-height:1.7;color:#1e1b4b;">${escapeHtml(ev.judgeVerdict)}</div>
      </div>
      <div style="padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-left:4px solid #d97706;border-radius:8px;">
        <div style="font-size:13px;font-weight:900;color:#92400e;margin-bottom:3px;">📝 厳格査定での減点ポイント・課題</div>
        <div style="font-size:12.5px;line-height:1.7;color:#78350f;">${escapeHtml(ev.deductionPoint)}</div>
      </div>
    </section>

    <section data-strongest-axes="1" style="margin:0 0 18px;">
      <h2 style="margin:0 0 10px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #0284c7;border-radius:6px;font-size:15.5px;font-weight:800;">🌐 4つの評価軸で見る『${escapeHtml(char.name)}』の立ち位置</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">${axesHtml}</div>
    </section>

    <section data-strongest-abilities="1" style="margin:0 0 18px;">
      <h2 style="margin:0 0 10px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #6366f1;border-radius:6px;font-size:15.5px;font-weight:800;">⚡ 代表能力＆強さの根拠（3大ポイント）</h2>
      ${abilitiesHtml}
    </section>

    <section data-strongest-gap="1" style="margin:0 0 18px;padding:13px 15px;background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #0d9488;border-radius:9px;">
      <h2 style="margin:0 0 8px;font-size:15px;font-weight:800;color:#0f172a;">📺 TVアニメ版 vs 原作最終盤の戦力ギャップ</h2>
      <div style="font-size:12.5px;line-height:1.7;color:#1e293b;">
        <div style="margin-bottom:4px;"><strong>アニメ時点：</strong>${escapeHtml(char.animeVsOriginalGap.animeStatus)}</div>
        <div style="margin-bottom:4px;"><strong>原作最大戦力：</strong>${escapeHtml(char.animeVsOriginalGap.originalPeak)}</div>
        <div style="padding:7px 10px;background:#ecfdf5;border-radius:6px;color:#065f46;font-weight:700;margin-top:6px;">💡 ${escapeHtml(char.animeVsOriginalGap.gapSummary)}</div>
      </div>
    </section>

    <section data-strongest-weakness="1" style="margin:0 0 18px;padding:13px 15px;background:#fff;border:1px solid #fecaca;border-left:4px solid #ef4444;border-radius:9px;">
      <h2 style="margin:0 0 8px;font-size:15px;font-weight:800;color:#7f1d1d;">🛡️ 弱点・制約＆相性マトリクス</h2>
      <ul style="margin:0 0 10px;padding-left:18px;font-size:12.5px;line-height:1.7;color:#334155;">${weakHtml}</ul>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <tr style="border-bottom:1px solid #e2e8f0;"><th style="padding:6px 8px;text-align:left;background:#ecfdf5;color:#065f46;width:82px;">有利</th><td style="padding:6px 8px;color:#1e293b;">${escapeHtml(char.matchupNotes.favorable)}</td></tr>
          <tr style="border-bottom:1px solid #e2e8f0;"><th style="padding:6px 8px;text-align:left;background:#f1f5f9;color:#334155;">互角</th><td style="padding:6px 8px;color:#1e293b;">${escapeHtml(char.matchupNotes.even)}</td></tr>
          <tr><th style="padding:6px 8px;text-align:left;background:#fef2f2;color:#991b1b;">不利・課題</th><td style="padding:6px 8px;color:#1e293b;">${escapeHtml(char.matchupNotes.unfavorable)}</td></tr>
        </table>
      </div>
    </section>

    <div style="padding:11px 13px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:12.5px;line-height:1.65;color:#78350f;">
      <strong>🗓️ 2025〜2026年の最新トピック：</strong>${escapeHtml(char.latest2025To2026Topic)}
    </div>
    ${relatedHtml}
  </article>`;
}

export function renderStrongestRankingShowcase(
  theme: StrongestRankingTheme,
  characters: StrongestCharacterProfile[],
  config: AffiliateConfig,
): string {
  const sortedByScore = [...characters].sort(
    (a, b) =>
      calculateStrongestTotalScore(b.powerEvaluation) -
      calculateStrongestTotalScore(a.powerEvaluation),
  );
  const showFourAxisTables =
    theme.focusMode === 'four-axis' || theme.focusMode === 'jp-vs-global-gap';
  const showDimensions =
    theme.focusMode === 'five-dimensions' ||
    theme.focusMode === 'four-axis' ||
    theme.focusMode === 'hax';

  const scoreRows = sortedByScore
    .map((c, idx) => {
      const ev = c.powerEvaluation;
      const total = calculateStrongestTotalScore(ev);
      const rankInfo = resolveStrongestScoreRank(total);
      return `<tr style="border-bottom:1px solid #e2e8f0"><td>${idx + 1}</td><td style="text-align:left;font-weight:800;color:#0f172a">${escapeHtml(c.name)}</td><td style="font-weight:900;color:${rankInfo.color}">${total}点</td><td>${ev.scale.score}</td><td>${ev.hax.score}</td><td>${ev.defense.score}</td><td>${ev.combatIq.score}</td><td>${ev.consistency.score}</td><td><span style="padding:1px 6px;background:${rankInfo.color};color:#fff;border-radius:4px;font-size:10px;font-weight:800">${rankInfo.rank}</span></td></tr>`;
    })
    .join('');

  const scoreTableHtml = `<section data-strongest-score-table="1" style="margin:0 0 18px"><h2 style="margin:0 0 8px;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:5px solid #7c3aed;border-radius:6px;font-size:15px;font-weight:800">📊 5軸100点満点スコア比較一覧表（独自P4P査定）</h2><div style="font-size:11px;color:#64748b;margin:0 0 6px">※破壊規模・異能・防御・技術・普遍性の各20点満点。ギャグ補正・解釈依存・アニメ未登場は普遍性等で厳格査定。</div><div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px"><table style="width:100%;border-collapse:collapse;background:#fff;min-width:560px;font-size:11.5px;text-align:center;color:#334155"><thead><tr style="background:#312e81;color:#fff"><th>順位</th><th style="text-align:left">キャラ名</th><th>合計</th><th>規模</th><th>異能</th><th>防御</th><th>技術</th><th>普遍性</th><th>ランク</th></tr></thead><tbody>${scoreRows}</tbody></table></div></section>`;

  const conclusionCards = FOUR_AXIS_CONCLUSIONS.map(
    (c) =>
      `<div style="padding:8px 10px;background:#fff;border:1px solid #cbd5e1;border-left:3px solid #6366f1;border-radius:7px;margin-bottom:6px"><div style="font-size:11px;font-weight:800;color:#3730a3">${escapeHtml(c.axis)} <span style="font-weight:600;color:#64748b">（${escapeHtml(c.updated)}）</span></div><div style="font-size:11.5px;line-height:1.55;color:#1e293b;margin-top:2px">${escapeHtml(c.summary)}</div></div>`,
  ).join('');

  const conclusionBox = `<div data-strongest-conclusion="1" style="margin:6px 0 16px;padding:12px 14px;background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #0284c7;border-radius:9px"><div style="font-size:13px;font-weight:900;color:#0f172a;margin-bottom:7px">📌 結論：4つの評価軸で見る「2026年最新の最強像」</div>${conclusionCards}</div>`;

  const popularTableHtml = showFourAxisTables
    ? `<section data-strongest-popular-table="1" style="margin:0 0 18px"><h2 style="margin:0 0 8px;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:5px solid #e11d48;border-radius:6px;font-size:15px;font-weight:800">🗳️ 日米の一般投票＆海外メディア比較TOP10</h2><div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px"><table style="width:100%;border-collapse:collapse;background:#fff;min-width:560px;font-size:11px;text-align:left"><thead><tr style="background:#1e293b;color:#f8fafc"><th style="text-align:center">順位</th><th>日本：みんなのランキング</th><th>海外：Ranker</th><th>海外：HowStuffWorks</th></tr></thead><tbody>${FOUR_AXIS_POPULAR_TABLE.map(
        (r) =>
          `<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:5px 6px;text-align:center;font-weight:800">${escapeHtml(r.rank)}</td><td style="padding:5px 6px">${escapeHtml(r.jpPopular)}</td><td style="padding:5px 6px">${escapeHtml(r.globalRanker)}</td><td style="padding:5px 6px">${escapeHtml(r.howStuffWorks)}</td></tr>`,
      ).join('')}</tbody></table></div></section>`
    : '';

  const vsbwTableHtml = showFourAxisTables
    ? `<section data-strongest-vsbw-table="1" style="margin:0 0 18px"><h2 style="margin:0 0 8px;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:5px solid #7c3aed;border-radius:6px;font-size:15px;font-weight:800">📐 海外VS Battles Wiki（2024年改訂後）階層表</h2><div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px"><table style="width:100%;border-collapse:collapse;background:#fff;min-width:540px;font-size:11px;text-align:left"><thead><tr style="background:#312e81;color:#f8fafc"><th>階層（Tier）</th><th>定義の概要</th><th>主な該当・議論対象</th></tr></thead><tbody>${VSBW_TIER_TABLE.map(
        (r) =>
          `<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:5px 6px;font-weight:800;color:#312e81">${escapeHtml(r.tierLabel)}</td><td style="padding:5px 6px">${escapeHtml(r.definition)}</td><td style="padding:5px 6px">${escapeHtml(r.examples)}</td></tr>`,
      ).join('')}</tbody></table></div></section>`
    : '';

  const dimensionsHtml = showDimensions
    ? `<section data-strongest-dimensions="1" style="margin:0 0 18px"><h2 style="margin:0 0 8px;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:5px solid #0d9488;border-radius:6px;font-size:15px;font-weight:800">🪜 強さを測る「5つの次元」早見表</h2>${FIVE_STRENGTH_DIMENSIONS.map(
        (d) =>
          `<div style="padding:8px 11px;margin:0 0 6px;background:#fff;border:1px solid #e2e8f0;border-radius:7px;font-size:11.5px;line-height:1.55"><div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:2px">${renderDimensionMeter(d.level)}<strong style="color:#0f172a">${escapeHtml(d.label)}</strong></div><div style="color:#334155">${escapeHtml(d.description)}</div></div>`,
      ).join('')}${
        theme.focusMode === 'five-dimensions'
          ? `<div style="margin-top:8px">${THREE_DEBATE_RULES.map(
              (r) =>
                `<div style="padding:9px 11px;margin:0 0 6px;background:#f8fafc;border-left:3px solid #0d9488;border-radius:6px;font-size:12px;line-height:1.6"><strong>${escapeHtml(r.title)}</strong><br/>${escapeHtml(r.body)}</div>`,
            ).join('')}</div>`
          : ''
      }</section>`
    : '';

  const characterCardsHtml = sortedByScore
    .map((c, idx) => {
      const rank = idx + 1;
      const ev = c.powerEvaluation;
      const total = calculateStrongestTotalScore(ev);
      const rankInfo = resolveStrongestScoreRank(total);
      return `<article itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem" style="margin:0 0 11px;padding:12px 14px;background:#fff;border:1px solid #cbd5e1;border-left:4px solid ${rankInfo.color};border-radius:9px"><meta itemprop="position" content="${rank}"/><meta itemprop="name" content="${escapeHtml(c.name)}"/><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="padding:2px 7px;background:${rankInfo.color};color:#fff;border-radius:5px;font-size:11.5px;font-weight:900">${rank}位</span><h3 style="margin:0;font-size:15.5px;font-weight:900;color:#0f172a">${escapeHtml(c.name)}</h3><span style="font-size:10.5px;color:#64748b">（${escapeHtml(c.workTitle)}）</span></div>${renderPowerScoreBadge(total)}</div><div style="font-size:11px;font-weight:800;color:#312e81;margin-bottom:4px">規模 ${ev.scale.score} ／ 異能 ${ev.hax.score} ／ 防御 ${ev.defense.score} ／ 技術 ${ev.combatIq.score} ／ 普遍性 ${ev.consistency.score}</div><div style="font-size:12px;line-height:1.6;color:#1e293b;margin-bottom:4px">${escapeHtml(ev.judgeVerdict)}</div><div style="font-size:11px;line-height:1.55;color:#78350f;padding:5px 9px;background:#fffbeb;border-radius:5px"><strong>減点・課題：</strong>${escapeHtml(ev.deductionPoint)}</div>${renderWorkLinksStrip(c.workTitle, c.workSearchKeyword, config)}</article>`;
    })
    .join('');

  const pointsHtml = theme.editorialPoints
    .map(
      (p) =>
        `<div style="padding:9px 11px;margin:0 0 7px;background:#eef2ff;border-left:4px solid #4f46e5;border-radius:7px;font-size:12px;line-height:1.6;color:#1e1b4b"><strong>${escapeHtml(p.heading)}</strong><br/>${escapeHtml(p.body)}</div>`,
    )
    .join('');

  return `<div data-strongest-ranking="1">${scoreTableHtml}${conclusionBox}${pointsHtml}${popularTableHtml}${dimensionsHtml}${vsbwTableHtml}<section itemscope itemtype="https://schema.org/ItemList" style="margin:12px 0 16px"><meta itemprop="name" content="${escapeHtml(theme.heroTitle)}"/><h2 style="margin:0 0 10px;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:6px;font-size:15.5px;font-weight:800">🏆 厳選ピックアップ ${sortedByScore.length}選（5軸スコア順）</h2>${characterCardsHtml}</section>${renderRecentTrendsAndCheckpoints()}</div>`;
}

export function renderStrongestMatchupShowcase(
  matchup: StrongestMatchupCard,
  left: StrongestCharacterProfile,
  right: StrongestCharacterProfile,
  config: AffiliateConfig,
  options?: {
    leftPv?: OfficialVideoEmbedItem | null;
    rightPv?: OfficialVideoEmbedItem | null;
  },
): string {
  const leftEv = left.powerEvaluation;
  const rightEv = right.powerEvaluation;
  const leftTotal = calculateStrongestTotalScore(leftEv);
  const rightTotal = calculateStrongestTotalScore(rightEv);

  const compareRows = STRONGEST_EVALUATION_CRITERIA.map((c) => {
    const ls = leftEv[c.key].score;
    const rs = rightEv[c.key].score;
    const lColor = ls > rs ? '#0284c7' : '#334155';
    const rColor = rs > ls ? '#e11d48' : '#334155';
    const badge = ls > rs ? `${left.name.split('（')[0]} +${ls - rs}` : rs > ls ? `${right.name.split('（')[0]} +${rs - ls}` : '互角';
    return `<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:6px;font-weight:800;color:#0f172a;text-align:left">${escapeHtml(c.label)}</td><td style="padding:6px;font-weight:900;color:${lColor}">${ls}</td><td style="padding:6px;font-weight:900;color:${rColor}">${rs}</td><td style="padding:6px;font-size:10.5px;font-weight:700;color:#475569">${escapeHtml(badge)}</td></tr>`;
  }).join('');

  const scoreCompareTable = `<section data-matchup-score-compare="1" style="margin:0 0 16px"><h2 style="margin:0 0 9px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #7c3aed;border-radius:6px;font-size:15px;font-weight:800">📊 5軸スコア直接対比（計100点満点）</h2><div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:8px"><table style="width:100%;border-collapse:collapse;background:#fff;font-size:12px;text-align:center"><thead><tr style="background:#1e293b;color:#fff"><th style="padding:7px;text-align:left">評価軸</th><th style="padding:7px;color:#7dd3fc">${escapeHtml(left.name)}</th><th style="padding:7px;color:#fda4af">${escapeHtml(right.name)}</th><th style="padding:7px">優位差</th></tr></thead><tbody>${compareRows}<tr style="background:#f8fafc;font-weight:900"><td style="padding:7px;text-align:left">合計（100点）</td><td style="padding:7px;color:#0284c7;font-size:13.5px">${leftTotal}点</td><td style="padding:7px;color:#e11d48;font-size:13.5px">${rightTotal}点</td><td style="padding:7px;font-size:11px">${leftTotal === rightTotal ? '同点' : leftTotal > rightTotal ? `+${leftTotal - rightTotal}点` : `+${rightTotal - leftTotal}点`}</td></tr></tbody></table></div></section>`;

  const verdictRows = [
    { rule: '① 一般ファン投票視点', verdict: matchup.verdictsByRule.jpPopularVote, color: '#be123c' },
    { rule: '② TVアニメ版のみ限定', verdict: matchup.verdictsByRule.tvAnimeOnly, color: '#0284c7' },
    { rule: '③ 原作最大戦力（日本最強議論スレ基準）', verdict: matchup.verdictsByRule.jpStrictDebate, color: '#4338ca' },
    { rule: '④ 海外VSBW / Cosmology基準', verdict: matchup.verdictsByRule.globalVsbwTier, color: '#6d28d9' },
  ];

  const miniCard = (c: StrongestCharacterProfile, accent: string, total: number, pv?: OfficialVideoEmbedItem | null) =>
    `<div style="flex:1;min-width:220px;padding:13px;background:#fff;border:1px solid #cbd5e1;border-top:4px solid ${accent};border-radius:10px;"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px;">${renderDimensionMeter(c.dimensionLevel)}${renderPowerScoreBadge(total)}</div><div style="font-size:16px;font-weight:900;color:#0f172a;">${escapeHtml(c.name)}</div><div style="font-size:11px;color:#64748b;margin-bottom:6px;">『${escapeHtml(c.workTitle)}』／${escapeHtml(c.archetype)}</div><div style="font-size:12px;line-height:1.6;color:#334155;margin-bottom:6px;"><strong>代表能力：</strong>${escapeHtml(c.signatureAbilities.map((a) => a.name).join('・'))}</div><div style="font-size:11.5px;color:#475569;"><strong>減点・課題：</strong>${escapeHtml(c.powerEvaluation.deductionPoint)}</div>${pv ? renderCollapsibleYoutubeEmbed(pv) : ''}${renderWorkLinksStrip(c.workTitle, c.workSearchKeyword, config)}</div>`;

  return `<article data-strongest-matchup="1" style="margin:8px 0 18px;"><div style="padding:14px;background:#0f172a;color:#f8fafc;border-radius:12px;margin-bottom:14px;text-align:center;"><div style="font-size:11px;font-weight:800;color:#fbbf24;letter-spacing:1px;margin-bottom:4px;">DREAM MATCHUP VERIFICATION</div><div style="font-size:18px;font-weight:900;line-height:1.4;">${escapeHtml(left.name)}（${leftTotal}点） <span style="color:#f43f5e;">VS</span> ${escapeHtml(right.name)}（${rightTotal}点）</div><div style="font-size:12px;color:#cbd5e1;margin-top:4px;">${escapeHtml(matchup.tagline)}</div></div><div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;">${miniCard(left, '#0284c7', leftTotal, options?.leftPv)}${miniCard(right, '#e11d48', rightTotal, options?.rightPv)}</div>${scoreCompareTable}<section data-matchup-verdicts="1" style="margin:0 0 16px;"><h2 style="margin:0 0 10px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:6px;font-size:15.5px;font-weight:800;">⚖️ 4ルール別・勝敗判定ボード</h2>${verdictRows
    .map(
      (v) =>
        `<div style="padding:10px 13px;margin:0 0 8px;background:#fff;border:1px solid #cbd5e1;border-left:4px solid ${v.color};border-radius:8px;"><div style="font-size:11.5px;font-weight:800;color:${v.color};margin-bottom:2px;">${escapeHtml(v.rule)}</div><div style="font-size:13px;font-weight:700;line-height:1.55;color:#0f172a;">${escapeHtml(v.verdict)}</div></div>`,
    )
    .join('')}</section><section data-matchup-factors="1" style="margin:0 0 16px;padding:13px 15px;background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #6366f1;border-radius:9px;"><h2 style="margin:0 0 8px;font-size:15px;font-weight:800;color:#0f172a;">🔑 勝敗を分ける3つの決定的ポイント</h2><div style="font-size:12px;color:#4338ca;font-weight:700;margin-bottom:6px;">最大の争点：${escapeHtml(matchup.keyBattlePoint)}</div><ul style="margin:0 0 10px;padding-left:18px;font-size:12.5px;line-height:1.7;color:#1e293b;">${matchup.decisiveFactors.map((f) => `<li style="margin-bottom:4px;">${escapeHtml(f)}</li>`).join('')}</ul><div style="padding:9px 11px;background:#eef2ff;border-radius:6px;font-size:12.5px;line-height:1.65;color:#1e1b4b;"><strong>🏁 総合結論：</strong>${escapeHtml(matchup.conclusionSummary)}</div></section></article>`;
}
