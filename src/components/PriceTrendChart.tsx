import { formatYen } from '@/lib/format';
import { PriceHistoryPoint } from '@/types/domain';

interface PriceTrendChartProps {
  history: PriceHistoryPoint[];
}

export function PriceTrendChart({ history }: PriceTrendChartProps) {
  if (history.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
        価格推移データを集計中です。十分な履歴が蓄積されるとグラフが表示されます。
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padX = 48;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const allValues = history.flatMap((h) => [h.shopMin, h.fleaMedian, h.buybackMax]);
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const span = Math.max(1, maxVal - minVal);

  const toPoints = (getter: (p: PriceHistoryPoint) => number) =>
    history
      .map((point, idx) => {
        const x = padX + (idx / (history.length - 1)) * innerW;
        const y = padY + innerH - ((getter(point) - minVal) / span) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const latest = history[history.length - 1];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-bold text-slate-800">直近30日間の3軸価格推移</div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            ショップ最安 ({formatYen(latest.shopMin)})
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            フリマ中央値 ({formatYen(latest.fleaMedian)})
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            店舗買取最高 ({formatYen(latest.buybackMax)})
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-52 w-full overflow-visible"
        role="img"
        aria-label="直近30日間の価格推移チャート"
      >
        {[0, 0.5, 1].map((ratio) => {
          const y = padY + innerH * ratio;
          const labelVal = Math.round(maxVal - span * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="4 4"
              />
              <text
                x={padX - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {labelVal.toLocaleString()}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="#2563eb"
          strokeWidth="2.5"
          points={toPoints((p) => p.shopMin)}
        />
        <polyline
          fill="none"
          stroke="#059669"
          strokeWidth="2.5"
          points={toPoints((p) => p.fleaMedian)}
        />
        <polyline
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.5"
          points={toPoints((p) => p.buybackMax)}
        />

        {history.map((point, idx) => {
          const x = padX + (idx / (history.length - 1)) * innerW;
          if (idx !== 0 && idx !== history.length - 1 && idx !== Math.floor(history.length / 2)) {
            return null;
          }
          return (
            <text
              key={point.date}
              x={x}
              y={height - 4}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {point.date.slice(5)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
