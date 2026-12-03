import { escapeHtml } from '@/blog/compliance';
import { GeneratedArticle } from '@/blog/types';
import { CrossCheckLink } from '@/data/referenceEcosystem';
import { CardFinancialProfile } from '@/lib/financialMetrics';
import { formatYen, getOfficialCardSearchUrl, RARITY_LABELS } from '@/lib/format';
import {
  buildAmazonSearchUrl,
  buildRakutenSearchUrl,
  buildYahooSearchUrl,
} from '@/lib/marketSync';

export interface KpiItem {
  label: string;
  value: string;
  subtext?: string;
  accentColor?: string;
}

export interface TableCell {
  text?: string;
  html?: string;
  align?: 'left' | 'right' | 'center';
}

export interface BarChartItem {
  label: string;
  valueText: string;
  ratioPct: number;
  colorHex?: string;
}

export function renderEyecatchBanner(
  imageUrl: string,
  altText: string,
  badgeLabel: string,
): string {
  return `<div class="pk-eyecatch" style="position:relative;margin:0 0 18px 0;border-radius:10px;overflow:hidden;border:1px solid #cbd5e1;background:#0f172a;"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(altText)}" style="display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;" /><div style="padding:8px 12px;background:#0f172a;color:#fbbf24;font-size:11px;font-weight:700;letter-spacing:0.05em;">${escapeHtml(badgeLabel)}</div></div>`;
}

export function renderSectionHeading(title: string, subtitle?: string): string {
  const sub = subtitle
    ? `<div style="margin:4px 0 0 0;font-size:12px;color:#64748b;font-weight:400;">${escapeHtml(subtitle)}</div>`
    : '';
  return `<h2 style="margin:26px 0 12px 0;padding:8px 12px;background:#0f172a;color:#f8fafc;border-left:5px solid #f59e0b;border-radius:4px;font-size:17px;line-height:1.4;font-weight:700;">${escapeHtml(title)}${sub}</h2>`;
}

export function renderKpiGrid(items: KpiItem[]): string {
  const cards = items
    .map((item) => {
      const border = item.accentColor ?? '#1e293b';
      const sub = item.subtext
        ? `<div style="margin-top:4px;font-size:11px;color:#64748b;">${escapeHtml(item.subtext)}</div>`
        : '';
      return `<div style="flex:1 1 180px;min-width:155px;padding:12px 14px;background:#ffffff;border:1px solid #e2e8f0;border-top:3px solid ${escapeHtml(border)};border-radius:8px;box-sizing:border-box;"><div style="font-size:11px;color:#475569;font-weight:700;margin-bottom:4px;">${escapeHtml(item.label)}</div><div style="font-size:19px;font-weight:800;color:#0f172a;line-height:1.2;">${escapeHtml(item.value)}</div>${sub}</div>`;
    })
    .join('');

  return `<div style="display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 18px 0;">${cards}</div>`;
}

export function renderResponsiveTable(
  headers: { label: string; align?: 'left' | 'right' | 'center' }[],
  rows: TableCell[][],
): string {
  const headHtml = headers
    .map(
      (h) =>
        `<th style="padding:9px 10px;background:#1e293b;color:#f8fafc;font-size:12px;font-weight:700;text-align:${h.align ?? 'left'};white-space:nowrap;border-bottom:2px solid #0f172a;">${escapeHtml(h.label)}</th>`,
    )
    .join('');

  const bodyHtml = rows
    .map((row, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const cells = row
        .map((cell) => {
          const content = cell.html !== undefined ? cell.html : escapeHtml(cell.text ?? '');
          return `<td style="padding:8px 10px;font-size:13px;color:#1e293b;text-align:${cell.align ?? 'left'};border-bottom:1px solid #e2e8f0;vertical-align:middle;">${content}</td>`;
        })
        .join('');
      return `<tr style="background:${bg};">${cells}</tr>`;
    })
    .join('');

  return `<div style="overflow-x:auto;margin:12px 0 18px 0;border:1px solid #cbd5e1;border-radius:8px;"><table style="width:100%;border-collapse:collapse;min-width:520px;font-family:sans-serif;"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`;
}

export function renderHorizontalBarChart(title: string, bars: BarChartItem[]): string {
  const rowsHtml = bars
    .map((bar) => {
      const clampedPct = Math.max(4, Math.min(100, Math.round(bar.ratioPct)));
      const color = bar.colorHex ?? '#2563eb';
      return `<div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;color:#1e293b;"><span style="font-weight:700;">${escapeHtml(bar.label)}</span><span style="font-weight:700;color:#0f172a;">${escapeHtml(bar.valueText)}</span></div><div style="width:100%;height:12px;background:#e2e8f0;border-radius:999px;overflow:hidden;"><div style="width:${clampedPct}%;height:100%;background:${escapeHtml(color)};border-radius:999px;"></div></div></div>`;
    })
    .join('');

  return `<div style="margin:14px 0 18px 0;padding:14px 16px;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:12px;">${escapeHtml(title)}</div>${rowsHtml}</div>`;
}

export function renderCalloutBox(
  title: string,
  bodyText: string,
  tone: 'info' | 'warn' | 'insight' = 'info',
): string {
  const styles =
    tone === 'warn'
      ? { bg: '#fef2f2', border: '#fecaca', accent: '#dc2626', titleColor: '#991b1b' }
      : tone === 'insight'
        ? { bg: '#eff6ff', border: '#bfdbfe', accent: '#2563eb', titleColor: '#1e40af' }
        : { bg: '#f8fafc', border: '#cbd5e1', accent: '#0f172a', titleColor: '#0f172a' };

  return `<div style="margin:14px 0 18px 0;padding:12px 15px;background:${styles.bg};border:1px solid ${styles.border};border-left:4px solid ${styles.accent};border-radius:6px;line-height:1.7;"><div style="font-size:13px;font-weight:700;color:${styles.titleColor};margin-bottom:4px;">${escapeHtml(title)}</div><div style="font-size:14px;color:#1e293b;">${escapeHtml(bodyText)}</div></div>`;
}

export function renderCardLinkRow(
  profile: CardFinancialProfile,
  options: { amazonTag?: string; includeThumbnail?: boolean } = {},
): string {
  const { physicalCard, logicalCard } = profile;
  const rarityLabel = RARITY_LABELS[physicalCard.rarity] ?? physicalCard.rarity;
  const officialUrl = getOfficialCardSearchUrl(logicalCard.officialKeyword);
  const yahooUrl = buildYahooSearchUrl(
    logicalCard.name,
    physicalCard.setCode,
    physicalCard.cardNumber,
  );
  const rakutenUrl = buildRakutenSearchUrl(
    logicalCard.name,
    physicalCard.setCode,
    physicalCard.cardNumber,
  );
  const amazonUrl = buildAmazonSearchUrl(
    logicalCard.name,
    physicalCard.setCode,
    physicalCard.cardNumber,
    options.amazonTag,
  );

  const evidence = physicalCard.marketEvidence;
  const evidenceLinkHtml =
    evidence?.isLive && evidence.evidenceUrl
      ? `<a href="${escapeHtml(evidence.evidenceUrl)}" target="_blank" rel="nofollow noopener noreferrer" style="display:inline-block;padding:5px 10px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:5px;font-size:12px;font-weight:700;">実測最安ショップ (${escapeHtml(evidence.shopName ?? 'EC')})</a>`
      : '';

  const thumbHtml =
    options.includeThumbnail &&
    evidence?.isLive &&
    evidence.thumbnailUrl &&
    (evidence.sourceType === 'yahoo_api' || evidence.sourceType === 'rakuten_api')
      ? `<div style="flex:0 0 88px;text-align:center;"><img src="${escapeHtml(evidence.thumbnailUrl)}" alt="${escapeHtml(logicalCard.name)} 商品サムネイル" style="width:84px;height:84px;object-fit:contain;border:1px solid #e2e8f0;border-radius:6px;background:#ffffff;" /><div style="font-size:10px;color:#64748b;margin-top:2px;">EC API提供画像</div></div>`
      : '';

  return `<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 14px;margin:10px 0;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;">${thumbHtml}<div style="flex:1 1 260px;"><div style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(logicalCard.name)} [${escapeHtml(physicalCard.setCode)} ${escapeHtml(physicalCard.cardNumber)} / ${escapeHtml(rarityLabel)}]</div><div style="font-size:12px;color:#475569;margin:4px 0 8px 0;">ショップ最安(Ask): <strong>${escapeHtml(formatYen(profile.askPrice))}</strong> ／ フリマ中央(Mid): <strong>${escapeHtml(formatYen(profile.midPrice))}</strong> ／ 最高買取(Bid): <strong>${escapeHtml(formatYen(profile.bidPrice))}</strong>（${escapeHtml(profile.quoteSourceLabel)}）</div><div style="display:flex;flex-wrap:wrap;gap:6px;">${evidenceLinkHtml}<a href="${escapeHtml(yahooUrl)}" target="_blank" rel="nofollow noopener noreferrer" style="display:inline-block;padding:5px 10px;background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;text-decoration:none;border-radius:5px;font-size:12px;font-weight:700;">Yahoo!検索</a><a href="${escapeHtml(rakutenUrl)}" target="_blank" rel="nofollow noopener noreferrer" style="display:inline-block;padding:5px 10px;background:#fff1f2;color:#be123c;border:1px solid #fda4af;text-decoration:none;border-radius:5px;font-size:12px;font-weight:700;">楽天検索</a><a href="${escapeHtml(amazonUrl)}" target="_blank" rel="nofollow noopener noreferrer" style="display:inline-block;padding:5px 10px;background:#fffbeb;color:#b45309;border:1px solid #fcd34d;text-decoration:none;border-radius:5px;font-size:12px;font-weight:700;">Amazon検索</a><a href="${escapeHtml(officialUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:5px 10px;background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;text-decoration:none;border-radius:5px;font-size:12px;">公式カード情報(テキスト検索)</a></div></div></div>`;
}

export function renderCrossCheckLinksBox(
  title: string,
  links: CrossCheckLink[],
  subtitle: string = '各相場サイト・大会データベースで最新実勢を直接照合できる横断リンク（非公式連携・テキストリンク）',
): string {
  const chipsHtml = links
    .map(
      (link) =>
        `<a href="${escapeHtml(link.url)}" target="_blank" rel="nofollow noopener noreferrer" style="display:inline-block;padding:6px 10px;background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;text-decoration:none;color:#0f172a;font-size:12px;line-height:1.4;"><strong style="color:#1e293b;">${escapeHtml(link.name)}</strong> <span style="display:inline-block;padding:1px 5px;background:#e2e8f0;color:#475569;border-radius:4px;font-size:10px;font-weight:700;">${escapeHtml(link.badge)}</span><div style="font-size:10px;color:#64748b;margin-top:2px;">${escapeHtml(link.description)}</div></a>`,
    )
    .join('');

  return `<div style="margin:18px 0;padding:14px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(title)}</div><div style="font-size:12px;color:#64748b;margin:3px 0 10px 0;">${escapeHtml(subtitle)}</div><div style="display:flex;flex-wrap:wrap;gap:8px;">${chipsHtml}</div></div>`;
}

export function renderPreviewDocument(article: GeneratedArticle): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(article.title)} - プレビュー</title>
</head>
<body style="margin:0;padding:24px 16px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif;color:#0f172a;">
  <main style="max-width:780px;margin:0 auto;background:#ffffff;padding:24px;border-radius:12px;box-shadow:0 4px 20px rgba(15,23,42,0.08);">
    <div style="font-size:12px;color:#64748b;margin-bottom:8px;">カテゴリ: <strong>${escapeHtml(article.categoryName)}</strong> ／ 種別: ${escapeHtml(article.articleType)} ／ 生成: ${escapeHtml(article.generatedBy)} ／ コンプライアンス: ${article.compliance.valid ? 'PASS' : 'FAIL'}</div>
    <h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.4;color:#0f172a;border-bottom:2px solid #e2e8f0;padding-bottom:12px;">${escapeHtml(article.title)}</h1>
    ${article.htmlBody}
  </main>
</body>
</html>
`;
}
