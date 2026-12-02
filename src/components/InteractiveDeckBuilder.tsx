'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { calculateDeckCost, CostCalculationMode } from '@/lib/deckCost';
import { CATEGORY_LABELS, formatYen, RARITY_STYLES } from '@/lib/format';
import { DeckCardEntry, LogicalCard, PhysicalCard } from '@/types/domain';

interface InteractiveDeckBuilderProps {
  deckName: string;
  entries: DeckCardEntry[];
  logicalCards: LogicalCard[];
  physicalCards: PhysicalCard[];
}

const GENERAL_STAPLES_IDS = [
  'fezandipiti-ex',
  'latias-ex',
  'buddy-buddy-poffin',
  'nest-ball',
  'ultra-ball',
  'night-stretcher',
  'earthen-vessel',
  'counter-catcher',
  'rare-candy',
  'iono',
  'arven',
  'boss-orders',
  'professors-research',
  'basic-fire-energy',
  'basic-psychic-energy',
  'basic-grass-energy',
  'basic-lightning-energy',
  'basic-fighting-energy',
  'basic-darkness-energy',
];

export function InteractiveDeckBuilder({
  deckName,
  entries,
  logicalCards,
  physicalCards,
}: InteractiveDeckBuilderProps) {
  const [mode, setMode] = useState<CostCalculationMode>('min_playable');
  const [ownedCounts, setOwnedCounts] = useState<Record<string, number>>({});

  const costResult = useMemo(
    () => calculateDeckCost(entries, mode, ownedCounts, logicalCards, physicalCards),
    [entries, mode, ownedCounts, logicalCards, physicalCards],
  );

  const handleSetOwned = (logicalCardId: string, nextValue: number, maxCount: number) => {
    const clamped = Math.max(0, Math.min(maxCount, nextValue));
    setOwnedCounts((prev) => ({
      ...prev,
      [logicalCardId]: clamped,
    }));
  };

  const applyStaplesPreset = () => {
    const next: Record<string, number> = { ...ownedCounts };
    for (const entry of entries) {
      if (GENERAL_STAPLES_IDS.includes(entry.logicalCardId)) {
        next[entry.logicalCardId] = entry.count;
      }
    }
    setOwnedCounts(next);
  };

  const resetOwned = () => setOwnedCounts({});

  return (
    <div className="space-y-6">
      {/* コントロール＆予算サマリー */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {deckName} 構築コスト＆所持差分シミュレーター
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              手持ちカードにチェック／枚数入力すると、不足しているカードだけの必要予算をリアルタイム算出します。
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMode('min_playable')}
              className={`rounded-lg px-3 py-1.5 transition ${
                mode === 'min_playable'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              最安通常版で計算
            </button>
            <button
              type="button"
              onClick={() => setMode('max_rarity')}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                mode === 'max_rarity'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              最高レア（フルレート）
            </button>
          </div>
        </div>

        {/* 4指標パネル */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-xs text-slate-500">ゼロから組む場合の総額</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900">
              {formatYen(costResult.totalCost)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">全 {costResult.totalCount} 枚合計</div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5">
            <div className="text-xs font-semibold text-blue-800">所持除外後の不足予算</div>
            <div className="mt-1 font-mono text-2xl font-black text-blue-900">
              {formatYen(costResult.remainingBudget)}
            </div>
            <div className="mt-0.5 text-[11px] text-blue-700">これから購入が必要な金額</div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
            <div className="text-xs font-semibold text-emerald-800">手持ちカードによる節約額</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-emerald-900">
              -{formatYen(costResult.savedAmount)}
            </div>
            <div className="mt-0.5 text-[11px] text-emerald-700">汎用パーツ流用効果</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-xs font-semibold text-slate-700">不足高額ボトルネック TOP3</div>
            {costResult.topBottleneckCards.length === 0 ? (
              <div className="mt-1.5 text-xs font-bold text-emerald-700">
                すべて所持済みです！
              </div>
            ) : (
              <ul className="mt-1 space-y-0.5 text-[11px] text-slate-700">
                {costResult.topBottleneckCards.map((item) => (
                  <li key={item.logicalCard.id} className="flex justify-between gap-2">
                    <span className="truncate">{item.logicalCard.name}</span>
                    <span className="font-mono font-bold">
                      {formatYen(item.lineRemainingCost)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* クイック操作 */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyStaplesPreset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              汎用グッズ・サポート・キチキギス等を所持済みにする
            </button>
            <button
              type="button"
              onClick={resetOwned}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              リセット
            </button>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px] text-slate-600">
            {(['pokemon', 'goods', 'tool', 'supporter', 'stadium', 'energy'] as const).map(
              (cat) => (
                <span key={cat} className="rounded bg-slate-100 px-2 py-0.5">
                  {CATEGORY_LABELS[cat]}: {formatYen(costResult.categoryTotals[cat])}
                </span>
              ),
            )}
          </div>
        </div>
      </div>

      {/* レシピ一覧テーブル */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <th className="px-4 py-3">所持済</th>
                <th className="px-4 py-3">カード名（論理名）</th>
                <th className="px-4 py-3">選択印刷版</th>
                <th className="px-4 py-3 text-right">単価(ショップ最安)</th>
                <th className="px-4 py-3 text-center">必要 / 所持数</th>
                <th className="px-4 py-3 text-right">不足分小計</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costResult.items.map((item) => {
                const rarityStyle = RARITY_STYLES[item.selectedPhysical.rarity];
                const isComplete = item.missingCount === 0;
                return (
                  <tr
                    key={item.logicalCard.id}
                    className={isComplete ? 'bg-emerald-50/40 text-slate-500' : 'hover:bg-slate-50'}
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={isComplete}
                        onChange={(e) =>
                          handleSetOwned(
                            item.logicalCard.id,
                            e.target.checked ? item.requiredCount : 0,
                            item.requiredCount,
                          )
                        }
                        aria-label={`${item.logicalCard.name}を全枚数所持済みにする`}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/cards/${item.selectedPhysical.id}`}
                        className="font-bold text-slate-900 hover:text-blue-700 hover:underline"
                      >
                        {item.logicalCard.name}
                      </Link>
                      <div className="text-[11px] text-slate-500">
                        {CATEGORY_LABELS[item.logicalCard.category]}
                        {item.logicalCard.isAceSpec && ' / ACE SPEC'}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-bold ${rarityStyle.className}`}
                      >
                        {rarityStyle.label}
                      </span>
                      <span className="ml-1.5 font-mono text-xs text-slate-500">
                        {item.selectedPhysical.setCode} {item.selectedPhysical.cardNumber}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-slate-700">
                      {formatYen(item.unitPrice)}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleSetOwned(
                              item.logicalCard.id,
                              item.ownedCount - 1,
                              item.requiredCount,
                            )
                          }
                          aria-label={`${item.logicalCard.name}の所持数を減らす`}
                          className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-14 text-center font-mono text-xs font-bold text-slate-900">
                          {item.ownedCount} / {item.requiredCount}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleSetOwned(
                              item.logicalCard.id,
                              item.ownedCount + 1,
                              item.requiredCount,
                            )
                          }
                          aria-label={`${item.logicalCard.name}の所持数を増やす`}
                          className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-sm font-extrabold text-slate-900">
                      {isComplete ? (
                        <span className="text-xs font-bold text-emerald-700">所持済</span>
                      ) : (
                        formatYen(item.lineRemainingCost)
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
