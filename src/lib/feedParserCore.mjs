/**
 * Multi-format RSS 2.0 / RDF (RSS 1.0) / Atom 1.0 parser and source registry.
 * Shared between Node .mjs sync scripts and TypeScript application/test code.
 */

export const COMPLIANCE_BLOCK_PATTERNS =
  /必ず儲かる|絶対儲かる|確実に値上がり|絶対に値上がり|元本保証|100%勝てる|損しない|ノーリスク|オンラインオリパ/i;

export const FEED_SOURCES = [
  {
    sourceId: 'official-gnews',
    sourceName: 'ポケカ公式',
    sourceCategory: 'official',
    url: 'https://news.google.com/rss/search?q=site:pokemon-card.com/info+when:60d&hl=ja&gl=JP&ceid=JP:ja',
    maxItems: 6,
    maxAgeDays: 90,
    excludeKeywords: ['ログイン', 'カード検索', 'ポケポケ'],
    stripTitleSuffix: /\s*(?:ニュース詳細\s*\|\s*ポケカ公式\s*)?-\s*ポケモンカードゲーム.*$/,
  },
  {
    sourceId: 'pokekameshi',
    sourceName: 'ポケカ飯',
    sourceCategory: 'deck',
    url: 'https://pokekameshi.com/feed/',
    maxItems: 6,
    excludeKeywords: ['ポケポケ', 'pocket'],
  },
  {
    sourceId: 'pokecabook',
    sourceName: 'ポケカブック',
    sourceCategory: 'deck',
    url: 'https://pokecabook.com/feed/',
    maxItems: 6,
    excludeKeywords: ['ポケポケ', 'pocket'],
  },
  {
    sourceId: 'pokecardlab',
    sourceName: 'ポケカードラボ',
    sourceCategory: 'deck',
    url: 'https://pokecardlab.com/feed/',
    maxItems: 5,
    excludeKeywords: ['ポケポケ', 'pocket'],
  },
  {
    sourceId: 'hareruya2',
    sourceName: '晴れる屋2',
    sourceCategory: 'shop',
    url: 'https://www.hareruya2.com/blogs/news.atom',
    maxItems: 6,
    excludeKeywords: ['ポケポケ', 'pocket'],
  },
  {
    sourceId: '4gamer-pokeca',
    sourceName: '4Gamer.net',
    sourceCategory: 'news',
    url: 'https://www.4gamer.net/games/256/G025620/contents.xml',
    maxItems: 5,
    maxAgeDays: 180,
    excludeKeywords: ['ポケポケ'],
  },
  {
    sourceId: 'inside-games',
    sourceName: 'インサイド',
    sourceCategory: 'news',
    url: 'https://www.inside-games.jp/rss/index.rdf',
    maxItems: 4,
    includeKeywords: ['ポケカ', 'ポケモンカード'],
    excludeKeywords: ['ポケポケ', 'pocket'],
  },
  {
    sourceId: 'gamewatch',
    sourceName: 'GAME Watch',
    sourceCategory: 'news',
    url: 'https://game.watch.impress.co.jp/data/rss/1.0/gmw/feed.rdf',
    maxItems: 4,
    includeKeywords: ['ポケカ', 'ポケモンカード'],
    excludeKeywords: ['ポケポケ', 'pocket'],
  },
  {
    sourceId: 'gnews-pokeca',
    sourceName: 'ポケカ総合ニュース',
    sourceCategory: 'news',
    url: 'https://news.google.com/rss/search?q=%E3%83%9D%E3%82%B1%E3%83%A2%E3%83%B3%E3%82%AB%E3%83%BC%E3%83%89+-%E3%83%9D%E3%82%B1%E3%83%9D%E3%82%B1+when:14d&hl=ja&gl=JP&ceid=JP:ja',
    maxItems: 6,
    maxAgeDays: 30,
    includeKeywords: ['ポケカ', 'ポケモンカード'],
    excludeKeywords: ['ポケポケ', 'pocket', 'ログイン', '競艇', '競馬'],
  },
  {
    sourceId: 'note-pokeka',
    sourceName: 'note (#ポケカ)',
    sourceCategory: 'community',
    url: 'https://note.com/hashtag/%E3%83%9D%E3%82%B1%E3%82%AB/rss',
    maxItems: 5,
    maxAgeDays: 60,
    includeKeywords: [
      'ポケカ',
      'ポケモンカード',
      'シティリーグ',
      'ジムバトル',
      'チャンピオンズリーグ',
      'tier',
      'デッキ',
      'psa',
      'sar',
      '環境',
      '相場',
    ],
    excludeKeywords: [
      'ポケポケ',
      'pocket',
      '競艇',
      '競馬',
      '競輪',
      'ボートレース',
      'コロガシ',
      'パチンコ',
      'スロット',
      'fx',
      '仮想通貨',
      '予想精査',
      '的中報告',
    ],
  },
  {
    sourceId: 'pokebeach',
    sourceName: 'PokéBeach (海外)',
    sourceCategory: 'global',
    url: 'https://www.pokebeach.com/feed',
    fallbackUrl:
      'https://news.google.com/rss/search?q=site:pokebeach.com+(TCG+OR+Set+OR+Expansion+OR+Promo+OR+Card)+-Pocket+when:30d&hl=en-US&gl=US&ceid=US:en',
    maxItems: 5,
    maxAgeDays: 60,
    excludeKeywords: ['pocket', 'discussion -', 'collecting -'],
    stripTitleSuffix: /\s*-\s*PokeBeach$/i,
  },
];

export function decodeXmlText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let text = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  text = text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    });
  // Decode double-encoded entities if HTML inside CDATA had &amp; etc., then strip tags
  text = text.replace(/<[^>]+>/g, ' ');
  return text.replace(/\s+/g, ' ').trim();
}

function extractTagContent(block, tagNames) {
  const names = Array.isArray(tagNames) ? tagNames : [tagNames];
  for (const tagName of names) {
    const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
    const match = block.match(regex);
    if (match) {
      const decoded = decodeXmlText(match[1]);
      if (decoded) return decoded;
    }
  }
  return '';
}

function extractAtomLink(block) {
  const alternateMatch =
    block.match(/<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i) ||
    block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*\/?>/i);
  if (alternateMatch) {
    return decodeXmlText(alternateMatch[1]);
  }
  const anyHref = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (anyHref) {
    return decodeXmlText(anyHref[1]);
  }
  return extractTagContent(block, 'link');
}

function extractAtomCategory(block) {
  const termMatch = block.match(/<category\b[^>]*term=["']([^"']+)["'][^>]*\/?>/i);
  if (termMatch) {
    return decodeXmlText(termMatch[1]);
  }
  return extractTagContent(block, ['category', 'dc:subject']);
}

function truncateSummary(text, maxLen = 140) {
  if (!text) return '';
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trim()}…`;
}

export function parseFeedXml(xml, sourceConfig, nowDate = new Date()) {
  if (!xml || typeof xml !== 'string') return [];

  const maxItems = sourceConfig.maxItems ?? 6;
  const maxAgeDays = sourceConfig.maxAgeDays ?? 120;
  const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
  const nowMs = nowDate instanceof Date ? nowDate.getTime() : Date.now();

  const isAtom = /<entry\b/i.test(xml) && !/<item\b/i.test(xml);
  const blockRegex = isAtom
    ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi
    : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;

  const items = [];
  for (const m of xml.matchAll(blockRegex)) {
    const block = m[1];
    let title = extractTagContent(block, 'title');
    if (title && sourceConfig.stripTitleSuffix) {
      title = title.replace(sourceConfig.stripTitleSuffix, '').trim();
    }

    const link = isAtom ? extractAtomLink(block) : extractTagContent(block, 'link');
    const dateRaw = isAtom
      ? extractTagContent(block, ['published', 'updated'])
      : extractTagContent(block, ['pubDate', 'dc:date', 'published', 'updated']);
    const category = isAtom
      ? extractAtomCategory(block)
      : extractTagContent(block, ['category', 'dc:subject']);
    const rawSummary = isAtom
      ? extractTagContent(block, ['summary', 'content'])
      : extractTagContent(block, ['description', 'content:encoded']);
    const summary = truncateSummary(rawSummary, 140);

    if (!title || !link || !/^https?:\/\//i.test(link)) {
      continue;
    }

    if (COMPLIANCE_BLOCK_PATTERNS.test(title) || COMPLIANCE_BLOCK_PATTERNS.test(summary)) {
      continue;
    }

    const parsedDate = dateRaw ? new Date(dateRaw) : null;
    const hasValidDate = parsedDate && !Number.isNaN(parsedDate.getTime());
    if (hasValidDate && maxAgeDays > 0 && nowMs - parsedDate.getTime() > maxAgeMs) {
      continue;
    }
    const publishedAt = hasValidDate ? parsedDate.toISOString() : new Date(nowMs).toISOString();

    const titleAndCategoryLower = `${title} ${category}`.toLowerCase();
    const excludeList = sourceConfig.excludeKeywords ?? [];
    if (excludeList.some((kw) => titleAndCategoryLower.includes(kw.toLowerCase()))) {
      continue;
    }

    const includeList = sourceConfig.includeKeywords ?? [];
    if (includeList.length > 0) {
      const fullLower = `${title} ${category} ${summary}`.toLowerCase();
      if (!includeList.some((kw) => fullLower.includes(kw.toLowerCase()))) {
        continue;
      }
    }

    items.push({
      sourceId: sourceConfig.sourceId,
      sourceName: sourceConfig.sourceName,
      sourceCategory: sourceConfig.sourceCategory,
      title,
      link,
      publishedAt,
      ...(category ? { category } : {}),
      ...(summary ? { summary } : {}),
    });

    if (items.length >= maxItems) {
      break;
    }
  }

  return items;
}

function normalizeUrlForDedupe(url) {
  try {
    const parsed = new URL(url);
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (/^utm_/i.test(key)) {
        parsed.searchParams.delete(key);
      }
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '') || '/';
    const search = parsed.searchParams.toString();
    return `${parsed.protocol}//${parsed.host.toLowerCase()}${cleanPath}${search ? `?${search}` : ''}`;
  } catch {
    return url.trim().replace(/\/+$/, '').toLowerCase();
  }
}

function normalizeTitleForDedupe(title) {
  return title
    .toLowerCase()
    .replace(/[\s\u3000【】\[\]「」『』()（）!！?？.,。、・:：|｜\-ー_]+/g, '');
}

export function dedupeFeedItems(items) {
  const sorted = [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const seenUrls = new Set();
  const seenTitles = new Set();
  const result = [];

  for (const item of sorted) {
    const normUrl = normalizeUrlForDedupe(item.link);
    const normTitle = normalizeTitleForDedupe(item.title);
    if (seenUrls.has(normUrl) || (normTitle && seenTitles.has(normTitle))) {
      continue;
    }
    seenUrls.add(normUrl);
    if (normTitle) {
      seenTitles.add(normTitle);
    }
    result.push(item);
  }

  return result;
}
