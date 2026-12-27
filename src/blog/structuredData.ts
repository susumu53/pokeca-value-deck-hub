import { escapeHtml } from '@/blog/compliance';

export interface FaqItem {
  question: string;
  answer: string;
}

function truncatePlainText(raw: string, maxChars = 160): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars - 1)}…`;
}

/**
 * Wraps article HTML body with Google-supported Schema.org Article Microdata.
 * Uses zero <script> tags so Livedoor AtomPub and blog compliance remain 100% intact.
 */
export function wrapWithArticleMicrodata(params: {
  headline: string;
  datePublished: string;
  dateModified?: string;
  articleSection: string;
  description: string;
  imageUrl?: string | null;
  bodyHtml: string;
}): string {
  const desc = truncatePlainText(params.description, 160);
  const dateMod = (params.dateModified ?? params.datePublished).trim();
  const safeImage =
    params.imageUrl && /^https:\/\//i.test(params.imageUrl.trim())
      ? params.imageUrl.trim()
      : null;

  const metaParts = [
    `<meta itemprop="headline" content="${escapeHtml(params.headline.trim())}" />`,
    `<meta itemprop="datePublished" content="${escapeHtml(params.datePublished.trim())}" />`,
    `<meta itemprop="dateModified" content="${escapeHtml(dateMod)}" />`,
    `<meta itemprop="articleSection" content="${escapeHtml(params.articleSection.trim())}" />`,
    `<meta itemprop="inLanguage" content="ja" />`,
    desc ? `<meta itemprop="description" content="${escapeHtml(desc)}" />` : '',
    safeImage ? `<meta itemprop="image" content="${escapeHtml(safeImage)}" />` : '',
    `<span itemprop="author" itemscope itemtype="https://schema.org/Organization"><meta itemprop="name" content="アニメとゲーム編集部" /></span>`,
  ]
    .filter(Boolean)
    .join('');

  return `<div itemscope itemtype="https://schema.org/Article">${metaParts}<div itemprop="articleBody">${params.bodyHtml}</div></div>`;
}

/**
 * Renders a concise, visible FAQ block annotated with Schema.org FAQPage Microdata.
 */
export function renderFaqMicrodataSection(
  items: FaqItem[],
  heading = 'よくある質問（FAQ）',
): string {
  const validItems = items.filter((item) => item.question.trim() && item.answer.trim());
  if (validItems.length === 0) return '';

  const qaHtml = validItems
    .map(
      (item) =>
        `<div itemscope itemprop="mainEntity" itemtype="https://schema.org/Question" style="padding:10px 12px;margin:0 0 8px 0;background:#fff;border:1px solid #e2e8f0;border-left:3px solid #0284c7;border-radius:7px;"><h3 itemprop="name" style="margin:0 0 4px 0;font-size:13.5px;font-weight:800;color:#0f172a;line-height:1.45;">Q. ${escapeHtml(item.question.trim())}</h3><div itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer"><div itemprop="text" style="font-size:12.5px;line-height:1.65;color:#334155;">${escapeHtml(item.answer.trim())}</div></div></div>`,
    )
    .join('');

  return `<section data-structured-data="faq" itemscope itemtype="https://schema.org/FAQPage" style="margin:20px 0 8px 0;padding:13px 15px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;"><h2 style="margin:0 0 10px 0;font-size:14.5px;font-weight:800;color:#0f172a;">❓ ${escapeHtml(heading)}</h2>${qaHtml}</section>`;
}
