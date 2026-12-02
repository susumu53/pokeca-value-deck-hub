import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Info, ShieldAlert, Trophy } from 'lucide-react';
import { InteractiveDeckBuilder } from '@/components/InteractiveDeckBuilder';
import { calculateDeckCost } from '@/lib/deckCost';
import { formatYen } from '@/lib/format';
import { getDeckBySlug, getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';

interface DeckDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getDecks().map((deck) => ({ slug: deck.slug }));
}

export async function generateMetadata({
  params,
}: DeckDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const deck = getDeckBySlug(slug);
  if (!deck) return { title: 'デッキが見つかりません' };

  const minCost = calculateDeckCost(
    deck.cards,
    'min_playable',
    {},
    getLogicalCards(),
    getPhysicalCards(),
  );

  return {
    title: `${deck.name} デッキレシピ・最安構築費用（${formatYen(minCost.totalCost)}）`,
    description: `${deck.tier}（シェア${deck.sharePct}%・優勝率${deck.winRatePct}%）の${deck.name} 60枚レシピ。最安通常版の構築総額と手持ちカードを差し引いた不足予算を計算できます。`,
  };
}

export default async function DeckDetailPage({ params }: DeckDetailPageProps) {
  const { slug } = await params;
  const deck = getDeckBySlug(slug);
  if (!deck) notFound();

  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();

  return (
    <div className="space-y-7">
      <div>
        <Link
          href="/decks"
          className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          強いデッキ集に戻る
        </Link>
      </div>

      {/* デッキヘッダ */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ${
                deck.tier === 'Tier 1'
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-sky-100 text-sky-900'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              {deck.tier}
            </span>
            <span className="font-mono text-xs font-semibold text-slate-600">
              入賞シェア {deck.sharePct}% ／ 優勝率 {deck.winRatePct}%（集計{' '}
              {deck.eventSampleCount.toLocaleString()}件）
            </span>
          </div>
        </div>

        <h1 className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">
          {deck.name}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{deck.summary}</p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <h2 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Info className="h-4 w-4 text-blue-600" />
              基本的な回し方
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {deck.playstyleNotes}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
            <h2 className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              強み・採用メリット
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
              {deck.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
            <h2 className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              弱点・予算面の注意点
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
              {deck.weaknesses.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* インタラクティブ60枚コスト計算ツール */}
      <InteractiveDeckBuilder
        deckName={deck.name}
        entries={deck.cards}
        logicalCards={logicalCards}
        physicalCards={physicalCards}
      />
    </div>
  );
}
