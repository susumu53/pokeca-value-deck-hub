import { calculateDeckCost, DeckCostLineItem } from '@/lib/deckCost';
import { CardFinancialProfile } from '@/lib/financialMetrics';
import {
  DeckArchetype,
  FeedArticleItem,
  FeedSourceCategory,
  LiveFeedsSnapshot,
  LiveLimitlessSnapshot,
  LiveTcgdexSnapshot,
  LogicalCard,
  PhysicalCard,
  TcgdexCardSnapshotEntry,
} from '@/types/domain';

export const DEFAULT_EUR_JPY_RATE = 165;

export function resolveEurJpyRate(): number {
  const raw = Number(process.env.EUR_JPY_RATE);
  return Number.isFinite(raw) && raw > 50 && raw < 400 ? raw : DEFAULT_EUR_JPY_RATE;
}

export interface CardGlobalMetric {
  profile: CardFinancialProfile;
  tcgdex: TcgdexCardSnapshotEntry | null;
  cardmarketTrendEur: number | null;
  cardmarketTrendJpy: number | null;
  cardmarketAvg30Jpy: number | null;
  globalGapPct: number | null;
}

export interface SetScarcityMetric {
  id: string;
  name: string;
  releaseDate: string | null;
  cardCountOfficial: number;
  cardCountTotal: number;
  secretCardCount: number;
  secretRatioPct: number;
}

export type RssTopicCategory = 'meta' | 'release' | 'market' | 'card';

export interface RssTrendTopic {
  keyword: string;
  label: string;
  mentionCount: number;
  sourceCount: number;
  topicCategory: RssTopicCategory;
  sampleTitle: string;
  sampleSource: string;
  sampleUrl: string;
}

export interface FeedIntelligenceSummary {
  activeSourceCount: number;
  totalItemCount: number;
  byCategory: Record<FeedSourceCategory, FeedArticleItem[]>;
  releaseAndLotteryAlerts: FeedArticleItem[];
  overseasAlerts: FeedArticleItem[];
  topThemes: RssTrendTopic[];
}

export interface CatalystCandidate {
  profile: CardFinancialProfile;
  catalystScore: number;
  competitiveScore: number;
  supplyTightnessScore: number;
  globalArbitrageScore: number;
  rssHeatScore: number;
  globalGapPct: number | null;
  cardmarketTrendJpy: number | null;
  triggeredSignals: string[];
}

export interface DeckCostAnalyticsEntry {
  deck: DeckArchetype;
  minPlayableCost: number;
  maxRarityCost: number;
  rarityMultiple: number;
  costPerWinRatePct: number;
  bottleneckCards: DeckCostLineItem[];
  categoryBreakdown: Record<string, number>;
}

const RSS_KEYWORD_RULES: readonly {
  keyword: string;
  label: string;
  topicCategory: RssTopicCategory;
  aliases: string[];
}[] = [
  { keyword: 'ドラパルト', label: 'ドラパルト系', topicCategory: 'meta', aliases: ['ドラパルト', 'ボムドラパ'] },
  { keyword: 'タケルライコ', label: 'タケルライコ系', topicCategory: 'meta', aliases: ['タケルライコ', 'ライコポン'] },
  { keyword: 'おまつりおんど', label: 'おまつりおんど', topicCategory: 'meta', aliases: ['おまつりおんど', 'バチンキー'] },
  { keyword: 'ゾロアーク', label: 'Nのゾロアーク系', topicCategory: 'meta', aliases: ['ゾロアーク', 'zoroark'] },
  { keyword: 'ルカリオ', label: 'メガルカリオ系', topicCategory: 'meta', aliases: ['ルカリオ', 'lucario'] },
  { keyword: 'サーナイト', label: 'サーナイト系', topicCategory: 'meta', aliases: ['サーナイト', 'gardevoir'] },
  { keyword: 'ジムバトル', label: 'ジムバトル優勝傾向', topicCategory: 'meta', aliases: ['ジムバトル'] },
  { keyword: 'シティリーグ', label: 'シティリーグ入賞', topicCategory: 'meta', aliases: ['シティリーグ', 'シティ'] },
  { keyword: 'エクストラ', label: 'エクストラ環境', topicCategory: 'meta', aliases: ['エクストラ'] },
  { keyword: 'ハドウシーカー', label: 'ハドウシーカー環境', topicCategory: 'release', aliases: ['ハドウシーカー'] },
  { keyword: '30th', label: '30th CELEBRATION関連', topicCategory: 'release', aliases: ['30th', 'celebration'] },
  { keyword: '優勝', label: '大会優勝まとめ', topicCategory: 'meta', aliases: ['優勝'] },
  { keyword: '抽選・予約', label: '抽選・予約・再販速報', topicCategory: 'release', aliases: ['抽選', '予約', '再販', 'ポケセンオンライン'] },
  { keyword: '新弾・拡張パック', label: '新弾・スターター情報', topicCategory: 'release', aliases: ['拡張パック', '新弾', 'ストームエメラルダ', 'スタートデッキ', 'スターターセット'] },
  { keyword: 'チャンピオンズリーグ', label: 'CL・公式大型大会', topicCategory: 'meta', aliases: ['チャンピオンズリーグ', 'cl20', 'cl千葉', 'cl福岡', 'cl愛知', 'スクランブルバトル'] },
  { keyword: '買取・相場動向', label: '買取・相場・高騰動向', topicCategory: 'market', aliases: ['買取', '相場', '高騰', '値動き', 'メルカリ'] },
  { keyword: 'PSA・鑑定', label: 'PSA・鑑定・保護動向', topicCategory: 'market', aliases: ['psa', 'ars', '鑑定'] },
  { keyword: 'プロモ・海外限定', label: 'プロモ・海外限定商品', topicCategory: 'release', aliases: ['プロモ', 'promo', 'merchandise', 'set guide', 'tins', '記念'] },
  { keyword: 'リザードン', label: 'リザードン系', topicCategory: 'card', aliases: ['リザードン', 'charizard'] },
  { keyword: 'ピカチュウ', label: 'ピカチュウ系', topicCategory: 'card', aliases: ['ピカチュウ', 'pikachu'] },
  { keyword: 'ブラッキー・イーブイ', label: 'ブラッキー・イーブイ系', topicCategory: 'card', aliases: ['ブラッキー', 'イーブイ', 'eevee', 'umbreon'] },
  { keyword: 'カミツオロチ', label: 'カミツオロチ系', topicCategory: 'card', aliases: ['カミツオロチ', 'hydrapple'] },
  { keyword: 'ゲンガー', label: 'ゲンガー系', topicCategory: 'card', aliases: ['ゲンガー', 'gengar'] },
  { keyword: 'サーフゴー', label: 'サーフゴー系', topicCategory: 'card', aliases: ['サーフゴー', 'gholdengo'] },
];

const CATEGORY_ROUND_ROBIN_ORDER: readonly FeedSourceCategory[] = [
  'official',
  'deck',
  'shop',
  'news',
  'community',
  'global',
];

const RELEASE_ALERT_PATTERN = /抽選|予約|再販|発売|新弾|拡張パック|スターター|30th|celebration|プロモ|禁止|規制|レギュ/i;

export function attachGlobalMarketMetrics(
  profiles: CardFinancialProfile[],
  tcgdexSnapshot: LiveTcgdexSnapshot,
  eurJpyRate: number = resolveEurJpyRate(),
): CardGlobalMetric[] {
  return profiles.map((profile) => {
    const entry = tcgdexSnapshot.cards?.[profile.physicalCard.id] ?? null;
    const cm = entry?.cardmarket ?? null;
    const rawTrendEur = cm && typeof cm.trend === 'number' && cm.trend > 0 ? cm.trend : null;
    const rawAvg30Eur = cm && typeof cm.avg30 === 'number' && cm.avg30 > 0 ? cm.avg30 : null;
    const rawTrendJpy = rawTrendEur !== null ? Math.round(rawTrendEur * eurJpyRate) : null;
    const rawAvg30Jpy = rawAvg30Eur !== null ? Math.round(rawAvg30Eur * eurJpyRate) : null;

    const domesticRef = profile.askPrice ?? profile.midPrice;
    const isMasterBall = profile.physicalCard.rarity === 'MASTER_BALL';
    const isExtremeMismatch =
      rawTrendJpy !== null &&
      domesticRef !== null &&
      domesticRef > 0 &&
      (rawTrendJpy < domesticRef * 0.15 || rawTrendJpy > domesticRef * 6);

    const isValidMatch = !isMasterBall && !isExtremeMismatch;
    const trendEur = isValidMatch ? rawTrendEur : null;
    const cardmarketTrendJpy = isValidMatch ? rawTrendJpy : null;
    const cardmarketAvg30Jpy = isValidMatch ? rawAvg30Jpy : null;

    const globalGapPct =
      cardmarketTrendJpy !== null && domesticRef !== null && domesticRef > 0
        ? Number((((cardmarketTrendJpy - domesticRef) / domesticRef) * 100).toFixed(1))
        : null;

    return {
      profile,
      tcgdex: entry,
      cardmarketTrendEur: trendEur,
      cardmarketTrendJpy,
      cardmarketAvg30Jpy,
      globalGapPct,
    };
  });
}

export function computeSetScarcityMetrics(
  tcgdexSnapshot: LiveTcgdexSnapshot,
): SetScarcityMetric[] {
  return (tcgdexSnapshot.latestSets ?? [])
    .filter((s) => s.cardCountTotal > 0 && s.cardCountOfficial > 0)
    .map((s) => {
      const secretCardCount = Math.max(0, s.cardCountTotal - s.cardCountOfficial);
      const secretRatioPct = Number(((secretCardCount / s.cardCountTotal) * 100).toFixed(1));
      return {
        id: s.id,
        name: s.name,
        releaseDate: s.releaseDate,
        cardCountOfficial: s.cardCountOfficial,
        cardCountTotal: s.cardCountTotal,
        secretCardCount,
        secretRatioPct,
      };
    });
}

export function analyzeRssTrends(feedsSnapshot: LiveFeedsSnapshot): RssTrendTopic[] {
  const items = feedsSnapshot.items ?? [];
  const topics: RssTrendTopic[] = [];

  for (const rule of RSS_KEYWORD_RULES) {
    const matched = items.filter((item) => {
      const text = `${item.title} ${item.category ?? ''} ${item.summary ?? ''}`.toLowerCase();
      return rule.aliases.some((alias) => text.includes(alias.toLowerCase()));
    });
    if (matched.length === 0) continue;

    const distinctSources = new Set(matched.map((m) => m.sourceId));

    topics.push({
      keyword: rule.keyword,
      label: rule.label,
      mentionCount: matched.length,
      sourceCount: distinctSources.size,
      topicCategory: rule.topicCategory,
      sampleTitle: matched[0].title,
      sampleSource: matched[0].sourceName,
      sampleUrl: matched[0].link,
    });
  }

  return topics.sort((a, b) => {
    if (b.mentionCount !== a.mentionCount) return b.mentionCount - a.mentionCount;
    return b.sourceCount - a.sourceCount;
  });
}

export function selectBalancedFeedItems(
  feeds: LiveFeedsSnapshot,
  maxTotal: number = 10,
): FeedArticleItem[] {
  const items = [...(feeds.items ?? [])].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
  const buckets = new Map<FeedSourceCategory, FeedArticleItem[]>();
  for (const cat of CATEGORY_ROUND_ROBIN_ORDER) {
    buckets.set(cat, []);
  }
  for (const item of items) {
    const cat = item.sourceCategory ?? 'deck';
    const list = buckets.get(cat) ?? buckets.get('deck')!;
    list.push(item);
  }

  const selected: FeedArticleItem[] = [];
  const cursors = new Map<FeedSourceCategory, number>(
    CATEGORY_ROUND_ROBIN_ORDER.map((cat) => [cat, 0]),
  );

  while (selected.length < maxTotal) {
    let addedInPass = false;
    for (const cat of CATEGORY_ROUND_ROBIN_ORDER) {
      if (selected.length >= maxTotal) break;
      const list = buckets.get(cat) ?? [];
      const idx = cursors.get(cat) ?? 0;
      if (idx < list.length) {
        selected.push(list[idx]);
        cursors.set(cat, idx + 1);
        addedInPass = true;
      }
    }
    if (!addedInPass) break;
  }

  return selected;
}

export function summarizeFeedIntelligence(
  feeds: LiveFeedsSnapshot,
): FeedIntelligenceSummary {
  const items = [...(feeds.items ?? [])].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
  const byCategory: Record<FeedSourceCategory, FeedArticleItem[]> = {
    official: [],
    deck: [],
    shop: [],
    news: [],
    community: [],
    global: [],
  };
  const distinctSources = new Set<string>();

  for (const item of items) {
    distinctSources.add(item.sourceId);
    const cat = item.sourceCategory ?? 'deck';
    byCategory[cat].push(item);
  }

  const releaseAndLotteryAlerts = items.filter((item) => {
    const text = `${item.title} ${item.category ?? ''} ${item.summary ?? ''}`;
    return item.sourceCategory === 'official' || RELEASE_ALERT_PATTERN.test(text);
  });

  return {
    activeSourceCount: distinctSources.size,
    totalItemCount: items.length,
    byCategory,
    releaseAndLotteryAlerts,
    overseasAlerts: byCategory.global,
    topThemes: analyzeRssTrends(feeds),
  };
}

export function buildCatalystWatchlist(
  profiles: CardFinancialProfile[],
  limitless: LiveLimitlessSnapshot,
  feeds: LiveFeedsSnapshot,
  tcgdex: LiveTcgdexSnapshot,
  eurJpyRate: number = resolveEurJpyRate(),
): CatalystCandidate[] {
  const globalMap = new Map(
    attachGlobalMarketMetrics(profiles, tcgdex, eurJpyRate).map((g) => [
      g.profile.physicalCard.id,
      g,
    ]),
  );
  const rssTrends = analyzeRssTrends(feeds);
  const feedItems = feeds.items ?? [];
  const limitlessTopNames = (limitless.topDecks ?? []).slice(0, 8).map((d) => ({
    name: d.deckName.toLowerCase(),
    sharePct: d.sharePct,
  }));

  const candidates: CatalystCandidate[] = [];

  for (const profile of profiles) {
    const refPrice = profile.midPrice ?? profile.askPrice ?? 0;
    if (refPrice < 200) continue;

    const triggeredSignals: string[] = [];

    // 1. 競技採用シグナル (0-30点)
    let competitiveScore = 0;
    if (profile.totalDeckAdoptionSharePct >= 20) {
      competitiveScore = 30;
      triggeredSignals.push(`環境シェア合計 ${profile.totalDeckAdoptionSharePct.toFixed(1)}%`);
    } else if (profile.totalDeckAdoptionSharePct >= 10) {
      competitiveScore = 20;
      triggeredSignals.push(`環境採用 ${profile.totalDeckAdoptionSharePct.toFixed(1)}%`);
    } else if (profile.adoptingDecks.length > 0) {
      competitiveScore = 10;
      triggeredSignals.push(`大会採用 ${profile.adoptingDecks.length}種`);
    }

    const deckKeywords = profile.adoptingDecks.map((d) => d.name.toLowerCase());
    if (
      limitlessTopNames.some((lt) =>
        deckKeywords.some((dk) => dk.includes(lt.name.split(' ')[0])),
      )
    ) {
      competitiveScore = Math.min(30, competitiveScore + 5);
    }

    // 2. 供給タイトシグナル (0-25点)
    let supplyTightnessScore = 0;
    if (profile.stockCount <= 2) {
      supplyTightnessScore = 25;
      triggeredSignals.push(`実売在庫僅少 (${profile.stockCount}点)`);
    } else if (profile.stockCount <= 5) {
      supplyTightnessScore = 17;
      triggeredSignals.push(`在庫減少傾向 (${profile.stockCount}点)`);
    } else if (profile.stockCount <= 10) {
      supplyTightnessScore = 8;
    }

    // 3. 欧州Cardmarket内外価格差シグナル (0-25点)
    const g = globalMap.get(profile.physicalCard.id);
    const gap = g?.globalGapPct ?? null;
    let globalArbitrageScore = 0;
    if (gap !== null && gap >= 25) {
      globalArbitrageScore = 25;
      triggeredSignals.push(`欧州Cardmarket比 +${gap.toFixed(1)}%高`);
    } else if (gap !== null && gap >= 8) {
      globalArbitrageScore = 15;
      triggeredSignals.push(`海外相場優位 (+${gap.toFixed(1)}%)`);
    } else if (gap !== null && gap >= -5) {
      globalArbitrageScore = 6;
    }

    // 4. 国内外RSSトレンド熱量 + 短期モメンタム (0-20点)
    let rssHeatScore = 0;
    const cardNameLower = profile.logicalCard.name.toLowerCase();
    const directMatchedItems = feedItems.filter((item) =>
      `${item.title} ${item.summary ?? ''}`.toLowerCase().includes(cardNameLower),
    );
    const deckMatchedTrends = rssTrends.filter((t) =>
      profile.adoptingDecks.some((d) => d.name.includes(t.keyword)),
    );
    const matchedSources = new Set<string>(directMatchedItems.map((i) => i.sourceId));
    for (const trend of deckMatchedTrends) {
      for (const item of feedItems) {
        if (`${item.title} ${item.category ?? ''} ${item.summary ?? ''}`.includes(trend.keyword)) {
          matchedSources.add(item.sourceId);
        }
      }
    }

    if (directMatchedItems.length > 0 || deckMatchedTrends.length > 0) {
      const multiSourceBonus = matchedSources.size >= 2 ? 3 : 0;
      rssHeatScore += Math.min(
        12,
        directMatchedItems.length * 5 + deckMatchedTrends.length * 4 + multiSourceBonus,
      );
      triggeredSignals.push(
        matchedSources.size >= 2
          ? `多系統RSS ${matchedSources.size}媒体で関連言及`
          : '国内・海外RSSで関連言及',
      );
    }
    if (profile.change7dPct >= 3) {
      rssHeatScore += Math.min(8, Math.round(profile.change7dPct));
      triggeredSignals.push(`直近7日騰落 ${profile.change7dPct >= 0 ? '+' : ''}${profile.change7dPct.toFixed(1)}%`);
    }
    rssHeatScore = Math.min(20, rssHeatScore);

    const catalystScore =
      competitiveScore + supplyTightnessScore + globalArbitrageScore + rssHeatScore;

    if (triggeredSignals.length === 0) {
      triggeredSignals.push('基本指標トラッキング中');
    }

    candidates.push({
      profile,
      catalystScore,
      competitiveScore,
      supplyTightnessScore,
      globalArbitrageScore,
      rssHeatScore,
      globalGapPct: gap,
      cardmarketTrendJpy: g?.cardmarketTrendJpy ?? null,
      triggeredSignals,
    });
  }

  return candidates.sort((a, b) => {
    if (b.catalystScore !== a.catalystScore) return b.catalystScore - a.catalystScore;
    return b.profile.change30dPct - a.profile.change30dPct;
  });
}

export function buildDeckCostAnalytics(
  decks: DeckArchetype[],
  logicalCards: LogicalCard[],
  physicalCards: PhysicalCard[],
): DeckCostAnalyticsEntry[] {
  return decks
    .map((deck) => {
      const minResult = calculateDeckCost(
        deck.cards,
        'min_playable',
        {},
        logicalCards,
        physicalCards,
      );
      const maxResult = calculateDeckCost(
        deck.cards,
        'max_rarity',
        {},
        logicalCards,
        physicalCards,
      );

      const minPlayableCost = minResult.totalCost;
      const maxRarityCost = maxResult.totalCost;
      const rarityMultiple =
        minPlayableCost > 0 ? Number((maxRarityCost / minPlayableCost).toFixed(2)) : 1;
      const costPerWinRatePct =
        deck.winRatePct > 0 ? Math.round(minPlayableCost / deck.winRatePct) : minPlayableCost;

      return {
        deck,
        minPlayableCost,
        maxRarityCost,
        rarityMultiple,
        costPerWinRatePct,
        bottleneckCards: minResult.topBottleneckCards,
        categoryBreakdown: minResult.categoryTotals,
      };
    })
    .sort((a, b) => b.deck.sharePct - a.deck.sharePct);
}
