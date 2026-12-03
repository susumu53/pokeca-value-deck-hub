import { CardCategory, PokemonType, PriceDriver, Rarity } from '@/types/domain';

export function formatYen(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '計測中';
  }
  return `${Math.round(amount).toLocaleString('ja-JP')}円`;
}

export function formatPct(pct: number): string {
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

export const CATEGORY_LABELS: Record<CardCategory, string> = {
  pokemon: 'ポケモン',
  goods: 'グッズ',
  tool: 'ポケモンのどうぐ',
  supporter: 'サポート',
  stadium: 'スタジアム',
  energy: 'エネルギー',
};

export const RARITY_LABELS: Record<Rarity, string> = {
  C: 'C',
  U: 'U',
  R: 'R',
  RR: 'RR',
  ACE: 'ACE SPEC',
  AR: 'AR',
  SR: 'SR',
  SAR: 'SAR',
  UR: 'UR',
  MUR: 'MUR',
  MASTER_BALL: 'マスターボール',
  PROMO: 'PROMO',
};

export const POKEMON_TYPE_META: Record<
  PokemonType,
  { label: string; colorHex: string }
> = {
  grass: { label: '草', colorHex: '#10b981' },
  fire: { label: '炎', colorHex: '#f43f5e' },
  water: { label: '水', colorHex: '#0ea5e9' },
  lightning: { label: '雷', colorHex: '#f59e0b' },
  psychic: { label: '超', colorHex: '#a855f7' },
  fighting: { label: '闘', colorHex: '#ea580c' },
  darkness: { label: '悪', colorHex: '#334155' },
  metal: { label: '鋼', colorHex: '#71717a' },
  dragon: { label: '竜', colorHex: '#d97706' },
  colorless: { label: '無', colorHex: '#94a3b8' },
};

export const PRICE_DRIVER_LABELS: Record<PriceDriver, { label: string; colorHex: string }> = {
  competitive: { label: '競技採用需要', colorHex: '#1d4ed8' },
  collector: { label: 'コレクター人気', colorHex: '#be123c' },
  scarcity: { label: '希少・絶版枠', colorHex: '#7e22ce' },
  both: { label: '競技＋コレクター', colorHex: '#4338ca' },
};

export function getOfficialCardSearchUrl(keyword: string): string {
  const encoded = encodeURIComponent(keyword);
  return `https://www.pokemon-card.com/card-search/index.php?keyword=${encoded}`;
}
