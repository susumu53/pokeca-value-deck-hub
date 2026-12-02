'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, TrendingDown, TrendingUp } from 'lucide-react';
import { HelpPopover } from '@/components/HelpPopover';
import {
  formatPct,
  formatYen,
  PRICE_DRIVER_LABELS,
  RARITY_STYLES,
} from '@/lib/format';
import {
  getRankedCards,
  RankingDriverFilter,
  RankingGradeFilter,
  RankingSortBy,
} from '@/lib/ranking';
import { DeckArchetype, LogicalCard, PhysicalCard } from '@/types/domain';

interface RankingExplorerProps {
  logicalCards: LogicalCard[];
  physicalCards: PhysicalCard[];
  decks: DeckArchetype[];
}

const GRADE_TABS: { value: RankingGradeFilter; label: string }[] = [
  { value: 'ungraded', label: '未鑑定（美品）' },
  { value: 'PSA10', label: 'PSA10' },
  { value: 'ARS10', label: 'ARS10' },
  { value: 'ARS10+', label: 'ARS10+' },
  { value: 'BGS10', label: 'BGS10' },
];

export function RankingExplorer({
  logicalCards,
  physicalCards,
  decks,
}: RankingExplorerProps) {
  const [grade, setGrade] = useState<RankingGradeFilter>('ungraded');
  const [sortBy, setSortBy] = useState<RankingSortBy>('flea_median_desc');
  const [driverFilter, setDriverFilter] = useState<RankingDriverFilter>('all');
  const [query, setQuery] = useState('');

  const ranked = useMemo(
    () =>
      getRankedCards(
        { grade, sortBy, driverFilter, query },
        logicalCards,
        physicalCards,
        decks,
      ),
    [grade, sortBy, driverFilter, query, logicalCards, physicalCards, decks],
  );

  return (
    <div className="space-y-5">
      {/* フィルターパネル */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {GRADE_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setGrade(tab.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  grade === tab.value
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <HelpPopover
              title="鑑定グレード・3軸価格の見方"
              buttonLabel="鑑定グレードの違い"
              body="PSA10は流動性・換金性が最も高い基準グレード。ARS鑑定はセンタリングを除外し表面・縁の状態を厳格評価するため、ARS10+やBGS10は希少性プレミアムがつきやすい傾向があります。価格はショップ販売最安・フリマ成約中央値・店舗買取最高額を分離表示しています。"
            />
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="カード名・型番・収録パック検索"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">価格変動要因:</span>
            {(
              [
                { value: 'all', label: 'すべて' },
                { value: 'competitive', label: '競技採用需要' },
                { value: 'collector', label: 'コレクター人気' },
                { value: 'both', label: '競技＋コレクター' },
                { value: 'scarcity', label: '希少・絶版枠' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDriverFilter(opt.value)}
                className={`rounded-full border px-2.5 py-1 font-medium transition ${
                  driverFilter === opt.value
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="ranking-sort" className="font-semibold text-slate-500">
              並び替え:
            </label>
            <select
              id="ranking-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as RankingSortBy)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-800"
            >
              <option value="flea_median_desc">フリマ成約中央値が高い順</option>
              <option value="buyback_max_desc">店舗買取最高額が高い順</option>
              <option value="change_30d_desc">30日高騰率が高い順</option>
              <option value="change_7d_desc">7日高騰率が高い順</option>
            </select>
          </div>
        </div>
      </div>

      {/* ランキングテーブル */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                <th className="px-4 py-3 text-center">順位</th>
                <th className="px-4 py-3">カード名 / 型番 / 要因</th>
                <th className="px-4 py-3 text-right">ショップ最安</th>
                <th className="px-4 py-3 text-right">フリマ中央値</th>
                <th className="px-4 py-3 text-right">店舗買取最高</th>
                <th className="px-4 py-3 text-right">30日騰落</th>
                <th className="px-4 py-3">採用環境デッキ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ranked.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    条件に一致するカードが見つかりませんでした。フィルタを変更してください。
                  </td>
                </tr>
              ) : (
                ranked.map((row) => {
                  const rarityStyle = RARITY_STYLES[row.physicalCard.rarity];
                  const driverMeta = PRICE_DRIVER_LABELS[row.physicalCard.priceDriver];
                  const isUp = row.activePrice.change30dPct >= 0;
                  return (
                    <tr key={row.physicalCard.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-extrabold ${
                            row.rank <= 3
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-2.5">
                          {row.physicalCard.marketEvidence?.thumbnailUrl &&
                            row.physicalCard.marketEvidence.evidenceUrl && (
                              <a
                                href={row.physicalCard.marketEvidence.evidenceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-50"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={row.physicalCard.marketEvidence.thumbnailUrl}
                                  alt={row.logicalCard.name}
                                  loading="lazy"
                                  className="h-12 w-9 object-contain"
                                />
                              </a>
                            )}
                          <div>
                            <Link
                              href={`/cards/${row.physicalCard.id}`}
                              className="inline-flex items-center gap-1 font-extrabold text-slate-900 hover:text-blue-700 hover:underline"
                            >
                              {row.logicalCard.name}
                              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                            </Link>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span
                                className={`rounded border px-1.5 py-0.5 font-bold ${rarityStyle.className}`}
                              >
                                {rarityStyle.label}
                              </span>
                              <span className="font-mono text-slate-500">
                                {row.physicalCard.setCode} {row.physicalCard.cardNumber}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 font-medium ${driverMeta.className}`}
                              >
                                {driverMeta.label}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 font-bold ${
                                  row.physicalCard.marketEvidence?.isLive
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                    : 'border-amber-200 bg-amber-50 text-amber-800'
                                }`}
                              >
                                {row.physicalCard.marketEvidence?.isLive ? '実測' : 'デモ値'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-700">
                        {formatYen(row.activePrice.shopMinPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-extrabold text-slate-900">
                        {formatYen(row.activePrice.fleaMarketMedian)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-amber-800">
                        {formatYen(row.activePrice.buybackMaxPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold">
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 ${
                            isUp
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {isUp ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {formatPct(row.activePrice.change30dPct)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {row.adoptingDecks.length === 0 ? (
                          <span className="text-xs text-slate-400">コレクション・観賞主軸</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {row.adoptingDecks.slice(0, 2).map((d) => (
                              <Link
                                key={d.slug}
                                href={`/decks/${d.slug}`}
                                className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800 hover:bg-blue-100"
                              >
                                {d.name.split('（')[0]} ({d.count}枚)
                              </Link>
                            ))}
                            {row.adoptingDecks.length > 2 && (
                              <span className="text-[11px] text-slate-500">
                                他{row.adoptingDecks.length - 2}件
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
