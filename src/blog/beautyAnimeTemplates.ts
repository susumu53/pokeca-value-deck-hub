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
  BEAUTY_PAGEANT_CRITERIA,
  BeautyCharacterProfile,
  BeautyRankingTheme,
  calculateBeautyTotalScore,
  resolveBeautyScoreRank,
} from '@/data/beautyAnimeCharacters';

function buildPrimeVideoSearchUrl(workTitle: string, config: AffiliateConfig): string {
  const base = `https://www.amazon.co.jp/s?k=${encodeURIComponent(workTitle)}&i=instant-video`;
  const tag = config.amazonAssociateTag?.trim();
  return tag ? `${base}&tag=${encodeURIComponent(tag)}` : base;
}

function renderBeautyWorkLinksStrip(
  workTitle: string,
  searchKeyword: string,
  charName: string,
  config: AffiliateConfig,
): string {
  const primeUrl = buildPrimeVideoSearchUrl(searchKeyword, config);
  const goodsKw = `${searchKeyword} ${charName.replace(/（[^）]*）/g, '').trim()} フィギュア グッズ`;
  const showAmazon = hasAmazonAffiliate(config);
  const showYahoo = hasYahooAffiliate(config);
  const secondary = [
    showAmazon
      ? `<a href="${escapeHtml(buildAffiliateAmazonUrl(goodsKw, config))}" target="_blank" rel="sponsored nofollow noopener" style="color:#9d174d;font-weight:700;text-decoration:none;">Amazon</a>`
      : '',
    showYahoo
      ? `<a href="${escapeHtml(wrapYahooAffiliateUrl(`https://shopping.yahoo.co.jp/search?p=${encodeURIComponent(goodsKw)}`, config))}" target="_blank" rel="sponsored nofollow noopener" style="color:#be123c;font-weight:700;text-decoration:none;">Yahoo!</a>`
      : '',
  ]
    .filter(Boolean)
    .join(' / ');

  return `<div style="margin-top:10px;padding-top:9px;border-top:1px solid #fce7f3;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;">
    <a href="${escapeHtml(primeUrl)}" target="_blank" rel="sponsored nofollow noopener" style="display:inline-block;padding:5px 11px;background:#0284c7;color:#fff;border-radius:6px;font-weight:800;text-decoration:none;">▶ Prime Videoで『${escapeHtml(workTitle)}』を見る →</a>
    ${secondary ? `<span style="font-size:10.5px;color:#64748b;margin-left:auto;">[PR] 原作・グッズ: ${secondary}</span>` : ''}
  </div>`;
}

function renderScoreBadge(totalScore: number): string {
  const rankInfo = resolveBeautyScoreRank(totalScore);
  return `<span style="display:inline-block;padding:3px 9px;border-radius:999px;background:${rankInfo.color};color:#fff;font-size:11.5px;font-weight:900;">${totalScore} / 100点（${rankInfo.rank}）</span>`;
}

export function renderBeautyCharacterDeepDive(
  char: BeautyCharacterProfile,
  config: AffiliateConfig,
  options?: {
    coverImageUrl?: string | null;
    coverYahooUrl?: string | null;
    pv?: OfficialVideoEmbedItem | null;
    relatedCharacters?: BeautyCharacterProfile[];
  },
): string {
  const ev = char.pageantEvaluation;
  const totalScore = calculateBeautyTotalScore(ev);
  const rankInfo = resolveBeautyScoreRank(totalScore);

  const coverHref = options?.coverYahooUrl
    ? wrapYahooAffiliateUrl(options.coverYahooUrl, config)
    : buildPrimeVideoSearchUrl(char.workSearchKeyword, config);
  const coverHtml = options?.coverImageUrl
    ? `<a href="${escapeHtml(coverHref)}" target="_blank" rel="sponsored nofollow noopener" style="display:block;flex-shrink:0;width:128px;background:#fdf2f8;border:1px solid #fbcfe8;border-radius:10px;padding:6px;"><img src="${escapeHtml(options.coverImageUrl)}" alt="${escapeHtml(char.workTitle)}" width="116" height="160" loading="lazy" style="width:116px;height:160px;object-fit:contain;display:block;margin:0 auto;" /></a>`
    : '';

  const tagsHtml = char.charmTags
    .slice(0, 4)
    .map(
      (tag) =>
        `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fdf2f8;color:#9d174d;border:1px solid #fbcfe8;font-size:10.5px;font-weight:700;">#${escapeHtml(tag)}</span>`,
    )
    .join('');

  const axisRowsHtml = BEAUTY_PAGEANT_CRITERIA.map((criterion) => {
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

  const pvHtml = options?.pv ? renderCollapsibleYoutubeEmbed(options.pv) : '';

  const relatedHtml =
    options?.relatedCharacters && options.relatedCharacters.length > 0
      ? `<div style="margin:14px 0 0;padding:11px 13px;background:#fdf2f8;border:1px solid #fbcfe8;border-radius:8px;"><div style="font-size:12.5px;font-weight:800;color:#831843;margin-bottom:6px;">💐 あわせてチェックしたい美人キャラ</div><div style="display:flex;gap:8px;flex-wrap:wrap;">${options.relatedCharacters
          .slice(0, 3)
          .map(
            (rc) =>
              `<span style="display:inline-block;padding:4px 9px;background:#fff;border:1px solid #f9a8d4;border-radius:6px;font-size:11.5px;font-weight:700;color:#831843;">${escapeHtml(rc.name)}（${calculateBeautyTotalScore(rc.pageantEvaluation)}点）</span>`,
          )
          .join('')}</div></div>`
      : '';

  return `<article data-beauty-character="1" style="margin:8px 0 18px;">
    <div style="padding:16px;background:#fff;border:1px solid #fbcfe8;border-top:4px solid ${rankInfo.color};border-radius:12px;margin-bottom:16px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
        <span style="display:inline-block;padding:2px 9px;border-radius:999px;background:#be185d;color:#fff;font-size:11px;font-weight:800;">✨ ${escapeHtml(char.beautyType)}</span>
        ${tagsHtml}
        <span style="font-size:11.5px;color:#64748b;font-weight:700;margin-left:auto;">出典：『${escapeHtml(char.workTitle)}』</span>
      </div>
      <h2 style="margin:0 0 8px;font-size:19px;font-weight:900;color:#0f172a;">${escapeHtml(char.name)} <span style="font-size:12px;font-weight:600;color:#64748b;">（${escapeHtml(char.reading)}）</span></h2>
      <div style="margin:0 0 12px;padding:11px 14px;background:#0f172a;color:#f8fafc;border-radius:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <div style="font-size:10.5px;color:#cbd5e1;font-weight:700;">ミス・ユニバース・ジャパン基準 独自採点</div>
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
          <div style="padding:8px 11px;background:#fdf2f8;border-left:3px solid #ec4899;border-radius:6px;font-size:12px;color:#831843;"><strong>🎯 こんな人に刺さる：</strong>${escapeHtml(char.recommendedFor)}</div>
        </div>
      </div>
      ${pvHtml}
      ${renderBeautyWorkLinksStrip(char.workTitle, char.workSearchKeyword, char.name, config)}
    </div>

    <section data-beauty-scorecard="1" style="margin:0 0 18px;">
      <h2 style="margin:0 0 8px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #db2777;border-radius:6px;font-size:15.5px;font-weight:800;">📊 5軸スコア内訳（各20点・計100点満点）</h2>
      <div style="font-size:11px;color:#64748b;margin:0 0 9px 2px;">※ミス・ユニバース・ジャパンが掲げる5大審査要素（知性・感性・人間性・内面・自信）を参考に、当ブログ編集部が独自採点した非公式批評です。</div>
      ${axisRowsHtml}
    </section>

    <section data-beauty-judge-verdict="1" style="margin:0 0 18px;">
      <div style="padding:12px 14px;margin:0 0 9px;background:#eef2ff;border:1px solid #c7d2fe;border-left:4px solid #4f46e5;border-radius:8px;">
        <div style="font-size:13px;font-weight:900;color:#312e81;margin-bottom:3px;">🎤 審査員総評（もし国際大会の舞台に立ったら）</div>
        <div style="font-size:12.5px;line-height:1.7;color:#1e1b4b;">${escapeHtml(ev.judgeVerdict)}</div>
      </div>
      <div style="padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-left:4px solid #d97706;border-radius:8px;">
        <div style="font-size:13px;font-weight:900;color:#92400e;margin-bottom:3px;">📝 現実基準での課題・減点ポイント（伸びしろ）</div>
        <div style="font-size:12.5px;line-height:1.7;color:#78350f;">${escapeHtml(ev.improvementPoint)}</div>
      </div>
    </section>

    <section data-beauty-charm-points="1" style="margin:0 0 18px;">
      <h2 style="margin:0 0 10px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #ec4899;border-radius:6px;font-size:15.5px;font-weight:800;">💎 造形美・ギャップ・作中での輝き</h2>
      <div style="padding:11px 13px;margin:0 0 8px;background:#fff;border:1px solid #fbcfe8;border-left:4px solid #db2777;border-radius:8px;font-size:12.5px;line-height:1.65;color:#334155;"><strong style="color:#831843;">1. ビジュアル・造形美：</strong>${escapeHtml(char.visualHighlights)}</div>
      <div style="padding:11px 13px;margin:0 0 8px;background:#fff;border:1px solid #fbcfe8;border-left:4px solid #ec4899;border-radius:8px;font-size:12.5px;line-height:1.65;color:#334155;"><strong style="color:#831843;">2. 性格・ギャップの魅力：</strong>${escapeHtml(char.personalityAndGap)}</div>
      <div style="padding:11px 13px;background:#fff;border:1px solid #fbcfe8;border-left:4px solid #f472b6;border-radius:8px;font-size:12.5px;line-height:1.65;color:#334155;"><strong style="color:#831843;">3. 作中での印象的な活躍：</strong>${escapeHtml(char.memorableAppeal)}</div>
    </section>

    ${relatedHtml}
  </article>`;
}

export function renderBeautyRankingShowcase(
  theme: BeautyRankingTheme,
  characters: BeautyCharacterProfile[],
  config: AffiliateConfig,
): string {
  const sorted = [...characters].sort(
    (a, b) =>
      calculateBeautyTotalScore(b.pageantEvaluation) -
      calculateBeautyTotalScore(a.pageantEvaluation),
  );

  const rubricGuide = `<div data-beauty-selection-note="1" style="margin:6px 0 16px;padding:13px 15px;background:#fdf2f8;border:1px solid #fbcfe8;border-left:4px solid #db2777;border-radius:9px;font-size:12px;line-height:1.65;color:#831843;">
    <div style="font-size:13px;font-weight:900;margin-bottom:5px;">👑 採点方法：ミス・ユニバース・ジャパン基準（独自100点満点）</div>
    <div style="margin-bottom:5px;">${escapeHtml(theme.leadAngle)}</div>
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:5px;">
      ${BEAUTY_PAGEANT_CRITERIA.map(
        (c) =>
          `<span style="display:inline-block;padding:2px 7px;background:#fff;border:1px solid ${c.color};color:${c.color};border-radius:999px;font-size:10.5px;font-weight:800;">${escapeHtml(c.label)} 20点</span>`,
      ).join('')}
    </div>
    <span style="font-size:10.5px;color:#9d174d;">※公式団体とは無関係の独自批評企画です。外見の整い方だけでなく「知性・社会性・内面・自己表現」のバランスで採点し、現実基準での減点ポイントも正直に明記しています。</span>
  </div>`;

  const tableRows = sorted
    .map((c, idx) => {
      const ev = c.pageantEvaluation;
      const total = calculateBeautyTotalScore(ev);
      const rankInfo = resolveBeautyScoreRank(total);
      return `<tr style="border-bottom:1px solid #fce7f3;"><td style="padding:6px;text-align:center;font-weight:800;">${idx + 1}</td><td style="padding:6px;font-weight:800;color:#0f172a;">${escapeHtml(c.name)}<div style="font-size:10px;font-weight:600;color:#64748b;">${escapeHtml(c.workTitle)}</div></td><td style="padding:6px;text-align:center;font-weight:900;color:${rankInfo.color};">${total}点</td><td style="padding:6px;text-align:center;">${ev.intellect.score}</td><td style="padding:6px;text-align:center;">${ev.sensibility.score}</td><td style="padding:6px;text-align:center;">${ev.humanity.score}</td><td style="padding:6px;text-align:center;">${ev.innerBeauty.score}</td><td style="padding:6px;text-align:center;">${ev.confidence.score}</td><td style="padding:6px;text-align:center;white-space:nowrap;"><span style="padding:1px 6px;background:${rankInfo.color};color:#fff;border-radius:4px;font-size:10.5px;font-weight:800;">${rankInfo.rank}</span></td></tr>`;
    })
    .join('');

  const scoreTable = `<section data-beauty-score-table="1" style="margin:0 0 20px;">
    <h2 style="margin:0 0 10px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #db2777;border-radius:6px;font-size:15.5px;font-weight:800;">📊 5軸スコア比較一覧表（計100点満点）</h2>
    <div style="overflow-x:auto;border:1px solid #fbcfe8;border-radius:8px;">
      <table style="width:100%;border-collapse:collapse;background:#fff;min-width:560px;font-size:11.5px;color:#334155;">
        <thead><tr style="background:#831843;color:#fff;"><th style="padding:7px 6px;text-align:center;">順位</th><th style="padding:7px 6px;text-align:left;">キャラ名（作品）</th><th style="padding:7px 6px;text-align:center;">合計</th><th style="padding:7px 6px;text-align:center;">知性</th><th style="padding:7px 6px;text-align:center;">感性</th><th style="padding:7px 6px;text-align:center;">人間性</th><th style="padding:7px 6px;text-align:center;">内面</th><th style="padding:7px 6px;text-align:center;">自信</th><th style="padding:7px 6px;text-align:center;">ランク</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
  </section>`;

  const cardsHtml = sorted
    .map((c, idx) => {
      const rank = idx + 1;
      const ev = c.pageantEvaluation;
      const total = calculateBeautyTotalScore(ev);
      const rankInfo = resolveBeautyScoreRank(total);
      return `<article itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem" style="margin:0 0 13px;padding:13px 15px;background:#fff;border:1px solid #fbcfe8;border-left:4px solid ${rankInfo.color};border-radius:10px;"><meta itemprop="position" content="${rank}"/><meta itemprop="name" content="${escapeHtml(c.name)}"/>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <span style="display:inline-block;padding:2px 8px;background:${rankInfo.color};color:#fff;border-radius:5px;font-size:12px;font-weight:900;">${rank}位</span>
            <h3 style="margin:0;font-size:16px;font-weight:900;color:#0f172a;">${escapeHtml(c.name)}</h3>
            <span style="font-size:11px;color:#64748b;font-weight:700;">（${escapeHtml(c.workTitle)}）</span>
          </div>
          ${renderScoreBadge(total)}
        </div>
        <div style="font-size:11px;font-weight:800;color:#831843;margin-bottom:5px;">知性 ${ev.intellect.score} ／ 感性 ${ev.sensibility.score} ／ 人間性 ${ev.humanity.score} ／ 内面 ${ev.innerBeauty.score} ／ 自信 ${ev.confidence.score}</div>
        <div style="font-size:12px;line-height:1.65;color:#1e293b;margin-bottom:5px;"><strong>審査員総評：</strong>${escapeHtml(ev.judgeVerdict)}</div>
        <div style="font-size:11.5px;line-height:1.6;color:#78350f;padding:6px 10px;background:#fffbeb;border-radius:6px;margin-bottom:6px;"><strong>課題・伸びしろ：</strong>${escapeHtml(ev.improvementPoint)}</div>
        ${renderBeautyWorkLinksStrip(c.workTitle, c.workSearchKeyword, c.name, config)}
      </article>`;
    })
    .join('');

  return `<div data-beauty-ranking="1">
    ${rubricGuide}
    ${scoreTable}
    <section itemscope itemtype="https://schema.org/ItemList" style="margin:10px 0 18px;"><meta itemprop="name" content="${escapeHtml(theme.heroTitle)}"/>
      <h2 style="margin:0 0 12px;padding:9px 13px;background:#0f172a;color:#f8fafc;border-left:5px solid #ec4899;border-radius:6px;font-size:16px;font-weight:800;">💐 詳細講評（${sorted.length}名・スコア順）</h2>
      ${cardsHtml}
    </section>
  </div>`;
}
