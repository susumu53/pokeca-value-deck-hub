'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, Trophy } from 'lucide-react';
import { calculateDeckCost } from '@/lib/deckCost';
import { formatYen } from '@/lib/format';
import { DeckArchetype, LogicalCard, PhysicalCard } from '@/types/domain';

type BudgetBand = 'all' | 'under_5k' | '5k_to_10k' | '10k_to_15k' | 'over_15k';

interface DecksExplorerProps {
  decks: DeckArchetype[];
  logicalCards: LogicalCard[];
  physicalCards: PhysicalCard[];
}

export function DecksExplorer({
  decks,
  logicalCards,
  physicalCards,
}: DecksExplorerProps) {
  const [tierFilter, setTierFilter] = useState<'all' | 'Tier 1' | 'Tier 2'>('all');
  const [budgetBand, setBudgetBand] = useState<BudgetBand>('all');

  const enrichedDecks = useMemo(() => {
    return decks.map((deck) => {
      const minCost = calculateDeckCost(
        deck.cards,
        'min_playable',
        {},
        logicalCards,
        physicalCards,
      );
      const maxCost = calculateDeckCost(
        deck.cards,
        'max_rarity',
        {},
        logicalCards,
        physicalCards,
      );
      return {
        deck,
        minTotalCost: minCost.totalCost,
        maxTotalCost: maxCost.totalCost,
        bottleneck: minCost.topBottleneckCards[0],
      };
    });
  }, [decks, logicalCards, physicalCards]);

  const filtered = enrichedDecks.filter(({ deck, minTotalCost }) => {
    if (tierFilter !== 'all' && deck.tier !== tierFilter) return false;
    switch (budgetBand) {
      case 'under_5k':
        return minTotalCost < 5000;
      case '5k_to_10k':
        return minTotalCost >= 5000 && minTotalCost < 10000;
      case '10k_to_15k':
        return minTotalCost >= 10000 && minTotalCost < 15000;
      case 'over_15k':
        return minTotalCost >= 15000;
      case 'all':
      default:
        return true;
    }
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-600">Tier:</span>
          {(['all', 'Tier 1', 'Tier 2'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`rounded-lg px-3 py-1.5 font-bold transition ${
                tierFilter === tier
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tier === 'all' ? 'すべて' : tier}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-600">最安構築予算帯:</span>
          {(
            [
              { value: 'all', label: '全予算帯' },
              { value: 'under_5k', label: '5,000円未満' },
              { value: '5k_to_10k', label: '5,000〜1万円' },
              { value: '10k_to_15k', label: '1万〜1.5万円' },
              { value: 'over_15k', label: '1.5万円以上' },
            ] as const
          ).map((band) => (
            <button
              key={band.value}
              type="button"
              onClick={() => setBudgetBand(band.value)}
              className={`rounded-full border px-3 py-1 font-semibold transition ${
                budgetBand === band.value
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {band.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map(({ deck, minTotalCost, maxTotalCost, bottleneck }) => (
          <article
            key={deck.slug}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                    deck.tier === 'Tier 1'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-sky-100 text-sky-900'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  {deck.tier}
                </span>
                <span className="font-mono text-xs font-semibold text-slate-500">
                  シェア {deck.sharePct}% / 優勝率 {deck.winRatePct}%
                </span>
              </div>

              <h2 className="mt-2.5 text-lg font-extrabold text-slate-900">
                <Link href={`/decks/${deck.slug}`} className="hover:text-blue-700">
                  {deck.name}
                </Link>
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {deck.summary}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                <div>
                  <div className="text-slate-500">最安通常版 構築予算</div>
                  <div className="mt-0.5 font-mono text-base font-black text-blue-700">
                    {formatYen(minTotalCost)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">フルレート参考総額</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-slate-700">
                    {formatYen(maxTotalCost)}
                  </div>
                </div>
              </div>

              {bottleneck && (
                <div className="mt-2.5 text-[11px] text-slate-500">
                  最高額パーツ:{' '}
                  <strong className="text-slate-800">{bottleneck.logicalCard.name}</strong> (
                  {bottleneck.requiredCount}枚で {formatYen(bottleneck.lineTotalCost)})
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-[11px] text-slate-500">
                集計母数: {deck.eventSampleCount.toLocaleString()} デッキ
              </span>
              <Link
                href={`/decks/${deck.slug}`}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
              >
                所持除外して予算計算
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
