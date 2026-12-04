import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBookoffTcgHtml } from '../src/lib/bookoffParserCore.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT_DIR, 'src', 'data', 'liveBookoffSnapshot.json');

const BASE_URL = 'https://www.bookoff.co.jp/selllist/tcg/index.html';
const MAX_ALLOWED_PAGES = 25;
const REQUEST_DELAY_MS = 250;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; PokecaAssetResearchBot/1.0)',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'ja,en;q=0.8',
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.text();
}

async function main() {
  console.log(`Fetching BOOKOFF TCG buyback list page 1: ${BASE_URL}`);
  const firstHtml = await fetchHtml(BASE_URL);
  const firstParsed = parseBookoffTcgHtml(firstHtml);
  const totalPages = Math.min(Math.max(1, firstParsed.maxPage), MAX_ALLOWED_PAGES);

  const allItems = [...firstParsed.items];
  let sourceUpdatedDate = firstParsed.updatedDate;

  for (let page = 2; page <= totalPages; page += 1) {
    await sleep(REQUEST_DELAY_MS);
    const pageUrl = `https://www.bookoff.co.jp/selllist/tcg/index_${page}.html`;
    const html = await fetchHtml(pageUrl);
    const parsed = parseBookoffTcgHtml(html);
    if (!sourceUpdatedDate && parsed.updatedDate) {
      sourceUpdatedDate = parsed.updatedDate;
    }
    allItems.push(...parsed.items);
  }

  // Deduplicate exact same entries and sort by buybackPrice descending
  const dedupedMap = new Map();
  for (const item of allItems) {
    const key = `${item.title}|${item.rawCode}|${item.buybackPrice}`;
    if (!dedupedMap.has(key)) {
      dedupedMap.set(key, item);
    }
  }

  const items = [...dedupedMap.values()].sort((a, b) => {
    if (b.buybackPrice !== a.buybackPrice) {
      return b.buybackPrice - a.buybackPrice;
    }
    return a.title.localeCompare(b.title, 'ja');
  });

  if (items.length === 0) {
    throw new Error('BOOKOFF TCG list parsed 0 Pokemon card items. Keeping existing snapshot.');
  }

  const snapshot = {
    updatedAt: new Date().toISOString(),
    source: 'BOOKOFF公式高価買取リスト',
    sourceUrl: BASE_URL,
    sourceUpdatedDate,
    totalPages,
    totalPokemonItems: items.length,
    items,
  };

  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  console.log(
    `Saved ${items.length} Pokemon card buyback items across ${totalPages} pages (updated: ${sourceUpdatedDate ?? 'unknown'}) -> ${OUTPUT_PATH}`,
  );
  console.log(
    'Top 5:',
    items
      .slice(0, 5)
      .map((i) => `${i.title} [${i.cardNumber ?? '-'}] ¥${i.buybackPrice}`)
      .join(' | '),
  );
}

main().catch((err) => {
  console.error('[sync-bookoff-buyback] Failed:', err.message);
  process.exitCode = 1;
});
