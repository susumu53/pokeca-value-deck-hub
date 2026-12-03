import path from 'node:path';
import { writeSnapshot } from './lib/syncHelpers.mjs';

const rootDir = process.cwd();
const snapshotPath = path.join(rootDir, 'src', 'data', 'liveFeedsSnapshot.json');

const FEEDS = [
  {
    sourceId: 'pokekameshi',
    sourceName: 'ポケカ飯',
    url: 'https://pokekameshi.com/feed/',
  },
  {
    sourceId: 'pokecabook',
    sourceName: 'ポケカブック',
    url: 'https://pokecabook.com/feed/',
  },
];

function decodeHtmlEntities(text) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/<[^>]+>/g, '')
    .trim();
}

function extractTag(block, tagName) {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? decodeHtmlEntities(match[1]) : '';
}

function parseRssItems(xml, sourceId, sourceName, maxItems = 8) {
  const items = [];
  const itemMatches = xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);
  for (const m of itemMatches) {
    const block = m[1];
    const title = extractTag(block, 'title');
    const link = extractTag(block, 'link');
    const pubDateRaw = extractTag(block, 'pubDate');
    const category = extractTag(block, 'category');
    if (!title || !link || !link.startsWith('http')) continue;

    const parsedDate = pubDateRaw ? new Date(pubDateRaw) : null;
    const publishedAt =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toISOString()
        : new Date().toISOString();

    items.push({
      sourceId,
      sourceName,
      title,
      link,
      publishedAt,
      ...(category ? { category } : {}),
    });

    if (items.length >= maxItems) break;
  }
  return items;
}

console.log('国内主要ポケカメディア 公式RSS 同期開始...');

const collected = [];

for (const feed of FEEDS) {
  try {
    const res = await fetch(feed.url, {
      headers: {
        'User-Agent': 'PokecaValueDeckHub/1.0 (+https://susumu53.github.io/pokeca-value-deck-hub/)',
      },
    });
    if (!res.ok) {
      console.warn(`${feed.sourceName} RSS 取得失敗: HTTP ${res.status}`);
      continue;
    }
    const xml = await res.text();
    const parsed = parseRssItems(xml, feed.sourceId, feed.sourceName, 8);
    console.log(`✓ ${feed.sourceName}: ${parsed.length}件取得`);
    collected.push(...parsed);
  } catch (err) {
    console.warn(`${feed.sourceName} RSS 取得エラー: ${err.message}`);
  }
}

collected.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

writeSnapshot(snapshotPath, {
  updatedAt: new Date().toISOString(),
  items: collected,
});

console.log(`RSS 同期完了: 合計 ${collected.length} 件`);
