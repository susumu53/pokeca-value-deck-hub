import path from 'node:path';
import { writeSnapshot } from './lib/syncHelpers.mjs';

const rootDir = process.cwd();
const snapshotPath = path.join(rootDir, 'src', 'data', 'liveLimitlessSnapshot.json');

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
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

console.log('Limitless TCG API (STANDARD大会メタ) 同期開始...');

const tournamentsRaw = await fetchJson(
  'https://play.limitlesstcg.com/api/tournaments?game=PTCG&format=STANDARD&limit=20',
);

const eligible = Array.isArray(tournamentsRaw)
  ? tournamentsRaw.filter((t) => Number(t.players ?? 0) >= 8).slice(0, 8)
  : [];

const tournamentSummaries = [];
const deckAgg = new Map();
let totalPlayers = 0;

for (const t of eligible) {
  try {
    const standings = await fetchJson(
      `https://play.limitlesstcg.com/api/tournaments/${encodeURIComponent(t.id)}/standings`,
    );
    const rows = Array.isArray(standings) ? standings : [];
    const winner = rows.find((r) => Number(r.placing) === 1);

    tournamentSummaries.push({
      id: String(t.id),
      name: String(t.name || ''),
      date: String(t.date || ''),
      players: Number(t.players ?? rows.length),
      winnerDeck: winner?.deck?.name ? String(winner.deck.name) : null,
      url: `https://play.limitlesstcg.com/tournament/${encodeURIComponent(t.id)}/standings`,
    });

    for (const row of rows) {
      totalPlayers++;
      const deckId = row.deck?.id ? String(row.deck.id) : null;
      const deckName = row.deck?.name ? String(row.deck.name) : null;
      if (!deckId || !deckName || deckId === 'other') continue;

      const entry = deckAgg.get(deckId) || {
        deckId,
        deckName,
        count: 0,
        wins: 0,
        top8: 0,
        url: `https://play.limitlesstcg.com/decks/${encodeURIComponent(deckId)}`,
      };
      entry.count++;
      if (Number(row.placing) === 1) entry.wins++;
      if (Number(row.placing) >= 1 && Number(row.placing) <= 8) entry.top8++;
      deckAgg.set(deckId, entry);
    }
  } catch (err) {
    console.warn(`Limitless standing 取得スキップ (${t.id}): ${err.message}`);
  }

  await sleep(300);
}

const topDecks = Array.from(deckAgg.values())
  .sort((a, b) => b.count - a.count)
  .slice(0, 12)
  .map((d) => ({
    ...d,
    sharePct: totalPlayers > 0 ? Math.round((d.count / totalPlayers) * 1000) / 10 : 0,
  }));

const out = {
  updatedAt: new Date().toISOString(),
  sampleTournaments: tournamentSummaries.length,
  samplePlayers: totalPlayers,
  tournaments: tournamentSummaries,
  topDecks,
};

writeSnapshot(snapshotPath, out);
console.log(
  `Limitless TCG 同期完了: 大会 ${tournamentSummaries.length} 件 / 延べ ${totalPlayers} プレイヤー / 上位 ${topDecks.length} アーキタイプ`,
);
