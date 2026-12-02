import { CardCategory, PokemonType, PriceDriver, Rarity } from '@/types/domain';

export function formatYen(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '計測中';
  }
  return `${amount.toLocaleString('ja-JP')}円`;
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

export const RARITY_STYLES: Record<Rarity, { label: string; className: string }> = {
  C: { label: 'C', className: 'bg-slate-100 text-slate-700 border-slate-300' },
  U: { label: 'U', className: 'bg-slate-100 text-slate-700 border-slate-300' },
  R: { label: 'R', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  RR: { label: 'RR', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  ACE: { label: 'ACE SPEC', className: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300' },
  AR: { label: 'AR', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  SR: { label: 'SR', className: 'bg-amber-50 text-amber-800 border-amber-300' },
  SAR: { label: 'SAR', className: 'bg-gradient-to-r from-amber-100 to-rose-100 text-rose-900 border-rose-300' },
  UR: { label: 'UR', className: 'bg-gradient-to-r from-yellow-200 to-amber-100 text-amber-950 border-amber-400' },
  MUR: { label: 'MUR', className: 'bg-gradient-to-r from-purple-100 via-amber-100 to-rose-100 text-purple-950 border-purple-400' },
  MASTER_BALL: { label: 'マスターボール', className: 'bg-purple-100 text-purple-900 border-purple-300' },
  PROMO: { label: 'PROMO', className: 'bg-teal-50 text-teal-800 border-teal-300' },
};

export const POKEMON_TYPE_META: Record<
  PokemonType,
  { label: string; dotClass: string; badgeClass: string }
> = {
  grass: { label: '草', dotClass: 'bg-emerald-500', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  fire: { label: '炎', dotClass: 'bg-rose-500', badgeClass: 'bg-rose-50 text-rose-800 border-rose-200' },
  water: { label: '水', dotClass: 'bg-sky-500', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
  lightning: { label: '雷', dotClass: 'bg-amber-400', badgeClass: 'bg-amber-50 text-amber-900 border-amber-200' },
  psychic: { label: '超', dotClass: 'bg-purple-500', badgeClass: 'bg-purple-50 text-purple-800 border-purple-200' },
  fighting: { label: '闘', dotClass: 'bg-orange-600', badgeClass: 'bg-orange-50 text-orange-900 border-orange-200' },
  darkness: { label: '悪', dotClass: 'bg-slate-800', badgeClass: 'bg-slate-100 text-slate-900 border-slate-300' },
  metal: { label: '鋼', dotClass: 'bg-zinc-500', badgeClass: 'bg-zinc-100 text-zinc-800 border-zinc-300' },
  dragon: { label: '竜', dotClass: 'bg-amber-600', badgeClass: 'bg-yellow-50 text-yellow-900 border-yellow-300' },
  colorless: { label: '無', dotClass: 'bg-slate-400', badgeClass: 'bg-slate-50 text-slate-700 border-slate-200' },
};

export const PRICE_DRIVER_LABELS: Record<PriceDriver, { label: string; className: string }> = {
  competitive: { label: '競技採用需要', className: 'bg-blue-50 text-blue-800 border-blue-200' },
  collector: { label: 'コレクター人気', className: 'bg-rose-50 text-rose-800 border-rose-200' },
  scarcity: { label: '希少・絶版枠', className: 'bg-purple-50 text-purple-800 border-purple-200' },
  both: { label: '競技＋コレクター', className: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
};

export function getOfficialCardSearchUrl(keyword: string): string {
  const encoded = encodeURIComponent(keyword);
  return `https://www.pokemon-card.com/card-search/index.php?keyword=${encoded}`;
}
