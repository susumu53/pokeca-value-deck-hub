import path from 'node:path';
import { loadCardCatalog, readSnapshot, writeSnapshot } from './lib/syncHelpers.mjs';

const rootDir = process.cwd();
const { logicalCards, physicalCards } = loadCardCatalog(rootDir);
const logicalMap = new Map(logicalCards.map((c) => [c.id, c]));

const snapshotPath = path.join(rootDir, 'src', 'data', 'liveTcgdexSnapshot.json');
const existing = readSnapshot(snapshotPath);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'PokecaValueDeckHub/1.0 (+https://susumu53.github.io/pokeca-value-deck-hub/)',
    },
  });
  if (!res.ok) {
    return null;
  }
  return res.json();
}

function buildCandidateIds(setCode, cardNumber) {
  const left = String(cardNumber || '').split('/')[0]?.trim() || '';
  if (!left || !/^\d+$/.test(left)) return [];
  const trimmed = left.replace(/^0+/, '') || '0';
  const padded3 = trimmed.padStart(3, '0');
  const setVariants = Array.from(new Set([setCode, setCode.toUpperCase()]));
  const numVariants = Array.from(new Set([left, padded3, trimmed]));
  const ids = [];
  for (const s of setVariants) {
    for (const n of numVariants) {
      ids.push(`${s}-${n}`);
    }
  }
  return ids;
}

function pickCardmarket(rawPricing) {
  const cm = rawPricing?.cardmarket;
  if (!cm || typeof cm !== 'object') return null;
  return {
    updated: typeof cm.updated === 'string' ? cm.updated : null,
    unit: typeof cm.unit === 'string' ? cm.unit : 'EUR',
    avg: typeof cm.avg === 'number' ? cm.avg : null,
    low: typeof cm.low === 'number' ? cm.low : null,
    trend: typeof cm.trend === 'number' ? cm.trend : null,
    avg7: typeof cm.avg7 === 'number' ? cm.avg7 : null,
    avg30: typeof cm.avg30 === 'number' ? cm.avg30 : null,
  };
}

console.log('TCGdex API (日本語版) 同期開始...');

const rawSets = await fetchJson('https://api.tcgdex.net/v2/ja/sets');
const latestSetSummaries = [];

if (Array.isArray(rawSets)) {
  const tailSets = rawSets.slice(-20).reverse();
  for (const s of tailSets) {
    const detail = await fetchJson(`https://api.tcgdex.net/v2/ja/sets/${encodeURIComponent(s.id)}`);
    latestSetSummaries.push({
      id: s.id,
      name: detail?.name || s.name || s.id,
      releaseDate: typeof detail?.releaseDate === 'string' ? detail.releaseDate : null,
      cardCountTotal: Number(s.cardCount?.total ?? detail?.cardCount?.total ?? 0),
      cardCountOfficial: Number(s.cardCount?.official ?? detail?.cardCount?.official ?? 0),
    });
    await sleep(60);
  }
  latestSetSummaries.sort((a, b) => (b.releaseDate || '').localeCompare(a.releaseDate || ''));
}

const nextCards = { ...(existing.cards || {}) };
let matched = 0;
let missed = 0;

for (let i = 0; i < physicalCards.length; i++) {
  const card = physicalCards[i];
  const logical = logicalMap.get(card.logicalCardId);
  if (!logical || logical.isBasicEnergy) continue;

  const candidates = buildCandidateIds(card.setCode, card.cardNumber);
  let found = null;

  for (const cid of candidates) {
    const data = await fetchJson(`https://api.tcgdex.net/v2/ja/cards/${encodeURIComponent(cid)}`);
    if (data && data.id) {
      found = data;
      break;
    }
    await sleep(60);
  }

  if (found) {
    // 著作権配慮のため image フィールドは保存しない（テキスト仕様と海外Cardmarket統計のみ格納）
    nextCards[card.id] = {
      tcgdexId: found.id,
      name: found.name || logical.name,
      setId: found.set?.id || card.setCode,
      localId: String(found.localId || ''),
      hp: typeof found.hp === 'number' ? found.hp : null,
      rarity: typeof found.rarity === 'string' ? found.rarity : null,
      regulationMark: typeof found.regulationMark === 'string' ? found.regulationMark : null,
      category: typeof found.category === 'string' ? found.category : null,
      types: Array.isArray(found.types) ? found.types : [],
      abilities: Array.isArray(found.abilities)
        ? found.abilities.map((a) => ({
            name: String(a.name || ''),
            effect: String(a.effect || ''),
            type: a.type ? String(a.type) : undefined,
          }))
        : [],
      attacks: Array.isArray(found.attacks)
        ? found.attacks.map((atk) => ({
            name: String(atk.name || ''),
            cost: Array.isArray(atk.cost) ? atk.cost.map(String) : undefined,
            damage: atk.damage !== undefined ? atk.damage : undefined,
            effect: atk.effect ? String(atk.effect) : undefined,
          }))
        : [],
      cardmarket: pickCardmarket(found.pricing),
      fetchedAt: new Date().toISOString(),
    };
    matched++;
  } else {
    missed++;
  }

  await sleep(60);
}

const out = {
  updatedAt: new Date().toISOString(),
  latestSets: latestSetSummaries,
  cards: nextCards,
};

writeSnapshot(snapshotPath, out);
console.log(
  `TCGdex 同期完了: セット ${latestSetSummaries.length} 件 / カード一致 ${matched} 件 / 未一致 ${missed} 件`,
);
