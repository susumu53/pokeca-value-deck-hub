import { GeneratedArticle } from '@/blog/types';
import { ContentDomain } from '@/types/animeGame';

export interface DisclaimerMeta {
  asOfDateJst: string;
  liveVerifiedCount: number;
  trackedAssetCount: number;
  sourceNotes: string[];
  generatedBy: 'gemini' | 'rule-based';
}

export interface MediaDisclaimerMeta {
  asOfDateJst: string;
  domain: 'anime' | 'game' | 'cross';
  sourceNotes: string[];
  generatedBy: 'gemini' | 'rule-based';
  includesYoutubeStandalone?: boolean;
}

export const FORBIDDEN_PATTERNS: readonly RegExp[] = [
  /必ず儲かる/g,
  /絶対儲かる/g,
  /確実に値上がり/g,
  /絶対に値上がり/g,
  /元本保証/g,
  /100%勝てる/g,
  /損しない/g,
  /ノーリスク/g,
  /オンラインオリパ/g,
];

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function containsForbiddenClaims(text: string): string[] {
  const matched: string[] = [];
  for (const pattern of FORBIDDEN_PATTERNS) {
    pattern.lastIndex = 0;
    const found = text.match(pattern);
    if (found) {
      matched.push(...found);
    }
  }
  return Array.from(new Set(matched));
}

export function buildPrDisclosureHtml(domain?: ContentDomain): string {
  const baseStyle =
    'margin:0 0 12px 0;padding:6px 11px;background:#f8fafc;border:1px solid #e2e8f0;border-left:3px solid #d97706;border-radius:4px;font-size:11px;line-height:1.5;color:#64748b;';
  if (domain === 'anime') {
    return `<div data-compliance="pr-disclosure" style="${baseStyle}"><strong style="color:#92400e;">[PR]</strong> 本記事はアフィリエイト広告（Amazon・Yahoo!ショッピング・動画配信サービス・宅配買取等）を含みます。放送予定・配信状況・商品価格は変動する場合があるため、最新情報は各公式サイトにてご確認ください。</div>`;
  }
  if (domain === 'game') {
    return `<div data-compliance="pr-disclosure" style="${baseStyle}"><strong style="color:#92400e;">[PR]</strong> 本記事はアフィリエイト広告（Amazon・Yahoo!ショッピング・宅配買取等）を含みます。ゲームの価格・セール期間・配信状況は変動する場合があるため、最新情報は各公式ストアにてご確認ください。</div>`;
  }
  if (domain === 'cross') {
    return `<div data-compliance="pr-disclosure" style="${baseStyle}"><strong style="color:#92400e;">[PR]</strong> 本記事はアフィリエイト広告（Amazon・Yahoo!ショッピング・宅配買取等）を含みます。配信予定・セール価格・カード相場等は変動する場合があるため、最新情報は各公式サイトにてご確認ください。</div>`;
  }
  return `<div data-compliance="pr-disclosure" style="${baseStyle}"><strong style="color:#92400e;">[PR]</strong> 本記事はアフィリエイト広告（Yahoo!ショッピング・Amazon・宅配買取等）を含みます。相場・流動性データは参考情報であり将来の価格変動を保証するものではありません。</div>`;
}

export function buildFinancialDisclaimerHtml(meta: DisclaimerMeta): string {
  const sourcesHtml = meta.sourceNotes.map((s) => `<li>${escapeHtml(s)}</li>`).join('');
  const commentaryNote =
    meta.generatedBy === 'gemini'
      ? '定型数値・表は集計プログラムにより算出し、市況要約文の一部生成に Gemini API を併用しています。'
      : '記事内のすべての指標・表・解説文はプログラムによる集計データをもとに生成しています。';

  return `<div data-compliance="financial-disclaimer" style="margin:24px 0 0 0;padding:14px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;font-size:12px;line-height:1.7;color:#475569;"><p style="margin:0 0 8px 0;font-weight:700;color:#1e293b;">免責事項・データ出典・非公式ファンメディア表記</p><ul style="margin:0 0 8px 0;padding-left:18px;"><li>本ブログはトレーディングカードを「現物オルタナティブ資産」の観点で市場データ分析する非公式情報メディアです。株式会社ポケモン・株式会社クリーチャーズ・株式会社ゲームフリーク等とは一切関係ありません。</li><li>ポケモンカードは金融商品取引法上の有価証券・金融商品ではなく、本記事は投資助言や売買の勧誘を目的とするものではありません。価格急変・再録・レギュレーション変更・状態減額・流動性低下による損失リスクがあります。売買判断はご自身の責任で行ってください。</li><li>データ基準日: ${escapeHtml(meta.asOfDateJst)}（JST） / 追跡銘柄数: ${meta.trackedAssetCount}件（うちAPI・CSV実測連携: ${meta.liveVerifiedCount}件）。実測値以外の参考試算値（シード相場・鑑定コスト目安等）は記事内に区分明記しています。</li><li>${escapeHtml(commentaryNote)}</li>${sourcesHtml}</ul><p style="margin:0;font-size:11px;color:#64748b;">※公式サイトのカード画像・ロゴの転載は行っておらず、ビジュアル確認には公式サイト検索へのテキストリンクまたは正規EC API提供サムネイルのみを使用しています。</p></div>`;
}

export function buildMediaDisclaimerHtml(meta: MediaDisclaimerMeta): string {
  const sourcesHtml = meta.sourceNotes.map((s) => `<li>${escapeHtml(s)}</li>`).join('');
  const commentaryNote =
    meta.generatedBy === 'gemini'
      ? 'ランキング順位・数値・表は集計プログラムで算出し、導入・解説文の一部生成に Gemini API を併用しています。'
      : '記事内のすべての指標・表・解説文はプログラムによる集計データをもとに生成しています。';
  const youtubeNote = meta.includesYoutubeStandalone
    ? '<li>YouTube配信データはAPI利用規約（III.E.2 / III.E.4.h）に準拠し、異なる配信者間・他プラットフォームとの合算スコアに含めず独立表示しています（キャッシュ保持上限30暦日）。</li>'
    : '';

  return `<div data-compliance="media-disclaimer" style="margin:24px 0 0 0;padding:14px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;font-size:12px;line-height:1.7;color:#475569;"><p style="margin:0 0 8px 0;font-weight:700;color:#1e293b;">出典・著作権配慮・非公式ファンメディア表記</p><ul style="margin:0 0 8px 0;padding-left:18px;"><li>本ブログはアニメ・ゲーム（ポケモンカード含む）の話題をデータ整理する非公式情報メディアです。各アニメ製作委員会・ゲームメーカー・配信プラットフォーム公式とは一切関係ありません。</li><li>データ基準日: ${escapeHtml(meta.asOfDateJst)}（JST） / 区分: ${escapeHtml(meta.domain)}。${escapeHtml(commentaryNote)}</li>${youtubeNote}${sourcesHtml}</ul><p style="margin:0;font-size:11px;color:#64748b;">※掲載画像は独自制作インフォグラフィック、正規EC API提供商品サムネイル（Yahoo!ショッピング）、および公式ストアページへリンクしたSteam Storefront APIサムネイルのみを使用しています。公式キービジュアル・Annict画像・配信サムネイルの無断転載および記事本文の丸写しは行っていません。</p></div>`;
}

export function validateArticleCompliance(
  article: Pick<GeneratedArticle, 'title' | 'categoryName' | 'htmlBody' | 'domain'>,
): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const trimmedTitle = article.title.trim();

  if (trimmedTitle.length < 8 || trimmedTitle.length > 120) {
    errors.push(`タイトル長が範囲外です（現在 ${trimmedTitle.length} 文字、推奨 8〜120 文字）`);
  }

  if (!article.categoryName.trim()) {
    errors.push('カテゴリ名が空です');
  }

  if (!article.htmlBody.includes('data-compliance="pr-disclosure"')) {
    errors.push('ステマ規制対応のPR表記ブロック（data-compliance="pr-disclosure"）が見つかりません');
  }

  const isMediaDomain =
    article.domain === 'anime' || article.domain === 'game' || article.domain === 'cross';
  if (isMediaDomain) {
    if (!article.htmlBody.includes('data-compliance="media-disclaimer"')) {
      errors.push('出典・著作権配慮ブロック（data-compliance="media-disclaimer"）が見つかりません');
    }
  } else if (!article.htmlBody.includes('data-compliance="financial-disclaimer"')) {
    errors.push('法的免責・非公式表記ブロック（data-compliance="financial-disclaimer"）が見つかりません');
  }

  if (/<script[\s>]/i.test(article.htmlBody)) {
    errors.push('セキュリティ・ブログ互換性のため <script> タグは使用禁止です');
  }

  const allowedIframePrefixes = [
    'https://www.youtube.com/embed/',
    'https://www.youtube-nocookie.com/embed/',
    'https://embed.nicovideo.jp/watch/',
  ];
  for (const match of article.htmlBody.matchAll(/<iframe\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)) {
    const src = match[1].trim();
    if (!allowedIframePrefixes.some((prefix) => src.startsWith(prefix))) {
      errors.push(`未許可のiframe埋め込みURLが検出されました: ${src}`);
    }
  }

  if (/pokemon-card\.com\/assets\/images\/card_images/i.test(article.htmlBody)) {
    errors.push('公式サイトのカード画像URLへの直リンクが検出されました');
  }

  if (/cdn\.annict\.com/i.test(article.htmlBody)) {
    errors.push('Annict画像URLへの直リンクが検出されました（API規約第10条対策）');
  }

  if (
    article.htmlBody.includes('data-youtube-items="1"') &&
    !article.htmlBody.includes('data-youtube-section="standalone"')
  ) {
    errors.push('YouTube配信データは独立セクション（data-youtube-section="standalone"）で表示する必要があります');
  }

  const bodyBytes = Buffer.byteLength(article.htmlBody, 'utf8');
  if (bodyBytes > 145000) {
    errors.push(
      `記事HTML本文がLivedoor AtomPubの上限目安（145KB）を超えています（現在 ${bodyBytes} bytes）`,
    );
  }

  const forbidden = containsForbiddenClaims(`${article.title}\n${article.htmlBody}`);
  if (forbidden.length > 0) {
    errors.push(`禁止された断定・煽り表現が含まれています: ${forbidden.join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
