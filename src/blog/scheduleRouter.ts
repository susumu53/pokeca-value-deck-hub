import {
  BlogArticleType,
  PokecaLegacyArticleType,
  PokecaWrapperArticleType,
  PublishSlot,
} from '@/blog/types';

export function resolveSlotForJstHour(hourJst: number): 'morning' | 'evening' {
  const normalized = ((Math.floor(hourJst) % 24) + 24) % 24;
  return normalized >= 4 && normalized <= 15 ? 'morning' : 'evening';
}

export function getCurrentJstHour(now: Date = new Date()): number {
  const jstMs = now.getTime() + 9 * 60 * 60 * 1000;
  return new Date(jstMs).getUTCHours();
}

export function resolveEffectiveSlot(
  slot: PublishSlot = 'auto',
  now: Date = new Date(),
): 'morning' | 'evening' {
  if (slot === 'morning' || slot === 'evening') {
    return slot;
  }
  return resolveSlotForJstHour(getCurrentJstHour(now));
}

function parseUtcDateFromJstString(dateJst: string): Date {
  const [y, m, d] = dateJst.split('-').map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

export function getIsoWeekNumber(dateJst: string): number {
  const target = parseUtcDateFromJstString(dateJst);
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export const UNIFIED_POKEMON_CATEGORY = 'ポケモン';

const POKECA_MARKET_ROTATION: readonly PokecaLegacyArticleType[] = [
  'high-value-ranking',
  'catalyst-watchlist',
  'intel-digest',
];

const POKECA_DECK_ROTATION: readonly PokecaLegacyArticleType[] = [
  'deck-guide',
  'deck-cost-analysis',
  'card-valuation',
];

const POKECA_SPOTLIGHT_ROTATION: readonly PokecaLegacyArticleType[] = [
  'card-valuation',
  'asset-history',
  'high-value-report',
];

export function isPokecaWrapperType(
  articleType: BlogArticleType,
): articleType is PokecaWrapperArticleType {
  return (
    articleType === 'game-pokeca-market' ||
    articleType === 'game-pokeca-deck' ||
    articleType === 'game-pokeca-spotlight'
  );
}

export function resolvePokecaRotationType(
  wrapperType: PokecaWrapperArticleType,
  dateJst: string,
): PokecaLegacyArticleType {
  const week = getIsoWeekNumber(dateJst);
  switch (wrapperType) {
    case 'game-pokeca-market':
      return POKECA_MARKET_ROTATION[week % POKECA_MARKET_ROTATION.length];
    case 'game-pokeca-deck':
      return POKECA_DECK_ROTATION[week % POKECA_DECK_ROTATION.length];
    case 'game-pokeca-spotlight':
      return POKECA_SPOTLIGHT_ROTATION[week % POKECA_SPOTLIGHT_ROTATION.length];
  }
}

export function resolveStrongestWeeklyType(dateJst: string): BlogArticleType {
  const week = getIsoWeekNumber(dateJst);
  if (week % 4 === 0) return 'anime-strongest-ranking';
  if (week % 4 === 2) return 'anime-strongest-matchup';
  return 'anime-strongest-character';
}

export function resolveBeautyWeeklyType(dateJst: string): BlogArticleType {
  const week = getIsoWeekNumber(dateJst);
  return week % 4 === 0 ? 'anime-beauty-ranking' : 'anime-beauty-character';
}

export function resolveScheduledArticleType(
  dateJst: string,
  slot: 'morning' | 'evening',
): BlogArticleType {
  const day = parseUtcDateFromJstString(dateJst).getUTCDay();
  if (slot === 'morning') {
    switch (day) {
      case 1: // Mon — 注目アニメ1作品深掘り特集（今まで通り）
        return 'anime-work-spotlight';
      case 2: // Tue — 週1回の独自ランキング
        return 'anime-composite-ranking';
      case 3: // Wed — 最強アニメキャラ考察（週1回：キャラ/ランキング/対決を週替わり）
        return resolveStrongestWeeklyType(dateJst);
      case 4: // Thu — 作品別ビジュアル＆配信・放送ガイド
        return 'anime-vod-broadcast-guide';
      case 5: // Fri — 美人アニメキャラ特集（週1回：個別特集/厳選まとめを週替わり）
        return resolveBeautyWeeklyType(dateJst);
      case 6: // Sat — 週末アニメ作品特集＆公式PVまとめ
        return 'anime-morning-digest';
      case 0: // Sun
      default:
        return 'weekly-anime-game-wrapup';
    }
  }

  switch (day) {
    case 1: // Mon
      return 'game-streamer-popular';
    case 2: // Tue
      return 'game-hidden-gems-and-sales';
    case 3: // Wed — ポケモン統合枠①（相場・注目・環境ニュース）
      return 'game-pokeca-market';
    case 4: // Thu
      return 'game-want-to-play-radar';
    case 5: // Fri
      return 'game-streamer-buzz-digest';
    case 6: // Sat — 週末の配信人気ゲーム特集
      return 'game-streamer-popular';
    case 0: // Sun — ポケモン統合枠②（デッキ構築・解説・注目カード）
    default:
      return 'game-pokeca-deck';
  }
}

export function buildSlotDedupeKey(
  dateJst: string,
  slot: 'morning' | 'evening',
  resolvedType: BlogArticleType,
  targetKey?: string,
): string {
  const base = `${dateJst}:${slot}:${resolvedType}`;
  return targetKey?.trim() ? `${base}:${targetKey.trim()}` : base;
}
