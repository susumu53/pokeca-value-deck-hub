import Link from 'next/link';
import { BarChart3, Calculator, Layers, ShieldCheck, Sparkles } from 'lucide-react';

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* 景品表示法（ステマ規制）＆MVPデモデータ明示バー */}
      <div className="border-b border-slate-200 bg-slate-900 px-4 py-1.5 text-xs text-slate-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-slate-950">
              PR・広告表記
            </span>
            <span>
              本サイトはアフィリエイト広告（宅配買取・EC物販等）を利用しています。オンラインオリパ案件は掲載していません。
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded border border-sky-400/40 bg-sky-950/60 px-2 py-0.5 text-[11px] text-sky-200">
            <Sparkles className="h-3 w-3" />
            MVPデモデータ（2026年12月基準）
          </span>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-sm font-black text-white shadow-sm">
            PV
          </span>
          <div>
            <div className="text-base font-extrabold tracking-tight text-slate-900">
              Pokeca Value &amp; Deck Hub
            </div>
            <div className="text-[11px] text-slate-500">
              ポケカ高額取引ランキング × 環境最強デッキ構築予算ガイド
            </div>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-slate-700">
          <Link
            href="/ranking"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-blue-700"
          >
            <BarChart3 className="h-4 w-4 text-blue-600" />
            高額ランキング
          </Link>
          <Link
            href="/decks"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-blue-700"
          >
            <Layers className="h-4 w-4 text-indigo-600" />
            強いデッキ集
          </Link>
          <Link
            href="/calculator"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-blue-700"
          >
            <Calculator className="h-4 w-4 text-emerald-600" />
            構築予算試算
          </Link>
          <Link
            href="/legal"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <ShieldCheck className="h-4 w-4" />
            法務・免責
          </Link>
        </nav>
      </div>
    </header>
  );
}
