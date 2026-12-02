'use client';

import { useMemo, useState } from 'react';
import { ArrowRightLeft, BadgeCheck, Store } from 'lucide-react';
import { formatYen } from '@/lib/format';
import { simulatePayouts } from '@/lib/payoutSimulator';

interface PayoutSimulatorProps {
  cardName: string;
  initialSalePrice: number;
  buybackMaxPrice: number;
}

export function PayoutSimulator({
  cardName,
  initialSalePrice,
  buybackMaxPrice,
}: PayoutSimulatorProps) {
  const [salePrice, setSalePrice] = useState<number>(initialSalePrice || 10000);

  const result = useMemo(
    () => simulatePayouts(salePrice, buybackMaxPrice),
    [salePrice, buybackMaxPrice],
  );

  const maxBar = Math.max(result.bestFleaPlatform.netPayout, result.buybackMaxPrice, 1);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
            PR・出口戦略シミュレーター
          </span>
          <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
            「{cardName}」を売るならどこが得？ 手取り額比較
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            プラットフォーム別販売手数料・送料・振込手数料を差し引いた実質手取りと店舗買取を比較します。
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <label htmlFor="sale-price-input" className="text-xs font-semibold text-slate-700">
            想定売却額:
          </label>
          <input
            id="sale-price-input"
            type="number"
            min={0}
            step={100}
            value={salePrice}
            onChange={(e) => setSalePrice(Math.max(0, Number(e.target.value) || 0))}
            className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-right font-mono text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
          />
          <span className="text-xs text-slate-600">円</span>
        </div>
      </div>

      {/* 診断サマリー */}
      <div
        className={`mt-4 rounded-xl border p-4 ${
          result.recommendationType === 'flea'
            ? 'border-emerald-200 bg-emerald-50/70'
            : 'border-blue-200 bg-blue-50/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <BadgeCheck className="h-4 w-4 text-emerald-600" />
            <span>
              最適手取りフリマ：{result.bestFleaPlatform.name}（実質{' '}
              {formatYen(result.bestFleaPlatform.netPayout)}）
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-sm">
            <ArrowRightLeft className="h-3.5 w-3.5 text-indigo-600" />
            フリマ間の手取り差：{formatYen(result.spreadBetweenBestAndWorstFlea)}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
          {result.recommendationReason}
        </p>
      </div>

      {/* フリマ比較テーブル */}
      <div className="mt-4 space-y-2.5">
        {result.platforms.map((platform, idx) => {
          const widthPct = Math.max(4, Math.round((platform.netPayout / maxBar) * 100));
          return (
            <div
              key={platform.id}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      idx === 0
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-bold text-slate-900">{platform.name}</span>
                  <span className="text-[11px] text-slate-500">{platform.feeRateNote}</span>
                </div>
                <div className="font-mono text-sm font-extrabold text-slate-900">
                  手取り {formatYen(platform.netPayout)}
                </div>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${
                    idx === 0 ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>

              <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-slate-500">
                <span>手数料: -{formatYen(platform.feeAmount)}</span>
                <span>送料目安: -{formatYen(platform.shippingCost)}</span>
                <span>振込手数料: -{formatYen(platform.transferFee)}</span>
              </div>
            </div>
          );
        })}

        {/* 店舗最高買取の比較行 */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-amber-700" />
              <span className="font-bold text-slate-900">店舗・宅配買取（最高買取提示額）</span>
              <span className="text-[11px] text-amber-800">出品手間・値下げ交渉なし</span>
            </div>
            <div className="font-mono text-sm font-extrabold text-amber-900">
              {formatYen(result.buybackMaxPrice)}
            </div>
          </div>
        </div>
      </div>

      {/* 目的別の宅配買取ガイド（ステマ規制準拠PR表示） */}
      <div className="mt-5 border-t border-slate-200 pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            目的別の売却先ガイド（PR）
          </h3>
          <span className="text-[11px] text-slate-400">
            ※オンラインオリパ等ではなく正規買取・物販導線をご案内しています
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {result.buybackGuides.map((guide) => (
            <div
              key={guide.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
            >
              <div className="font-bold text-slate-900">{guide.name}</div>
              <div className="mt-1 text-slate-600">{guide.targetUser}</div>
              <div className="mt-1.5 text-[11px] font-medium text-blue-700">
                {guide.strength}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
