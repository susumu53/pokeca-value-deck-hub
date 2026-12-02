'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { InteractiveDeckBuilder } from '@/components/InteractiveDeckBuilder';
import { parseCustomDeckText } from '@/lib/customDeckParser';
import { validateDeckRecipe } from '@/lib/deckValidator';
import { DeckArchetype, LogicalCard, PhysicalCard } from '@/types/domain';

interface CustomDeckCalculatorProps {
  decks: DeckArchetype[];
  logicalCards: LogicalCard[];
  physicalCards: PhysicalCard[];
}

function deckToText(deck: DeckArchetype, logicalCards: LogicalCard[]): string {
  const map = new Map(logicalCards.map((c) => [c.id, c.name]));
  return deck.cards
    .map((c) => `${map.get(c.logicalCardId) ?? c.logicalCardId} ${c.count}`)
    .join('\n');
}

export function CustomDeckCalculator({
  decks,
  logicalCards,
  physicalCards,
}: CustomDeckCalculatorProps) {
  const [rawText, setRawText] = useState<string>(() =>
    deckToText(decks[0], logicalCards),
  );

  const parsed = useMemo(
    () => parseCustomDeckText(rawText, logicalCards),
    [rawText, logicalCards],
  );

  const validation = useMemo(
    () => validateDeckRecipe(parsed.entries, logicalCards, physicalCards),
    [parsed.entries, logicalCards, physicalCards],
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <FileText className="h-4 w-4 text-blue-600" />
              レシピテキスト入力 / 環境デッキプリセット読込
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              「カード名 枚数」形式で貼り付けると、公式サイトの無断スクレイピングを行わずブラウザ内で最安通常版コストを即時計算します。
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {decks.map((deck) => (
              <button
                key={deck.slug}
                type="button"
                onClick={() => setRawText(deckToText(deck, logicalCards))}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
              >
                {deck.name.split('（')[0]}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={8}
          className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          placeholder="例:&#10;ドラパルトex 3&#10;なかよしポフィン 4&#10;きらめく結晶 1"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            {validation.valid ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                スタンダード60枚ルール適合（{parsed.totalParsedCount}枚）
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-bold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" />
                現在 {parsed.totalParsedCount}枚（{validation.errors[0]}）
              </span>
            )}
          </div>

          {parsed.unrecognizedLines.length > 0 && (
            <span className="text-rose-600">
              未登録カード行: {parsed.unrecognizedLines.join(', ')}
            </span>
          )}
        </div>
      </div>

      {parsed.entries.length > 0 && (
        <InteractiveDeckBuilder
          deckName="カスタム入力レシピ"
          entries={parsed.entries}
          logicalCards={logicalCards}
          physicalCards={physicalCards}
        />
      )}
    </div>
  );
}
