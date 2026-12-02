import type { Metadata } from 'next';
import { CustomDeckCalculator } from '@/components/CustomDeckCalculator';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';

export const metadata: Metadata = {
  title: 'カスタムデッキ構築予算・不足額シミュレーター',
  description:
    '手持ちのデッキレシピをテキストで入力し、同名同効果の最安通常版での構築総額・スタンダードレギュレーション適合・所持カード差し引き後の不足購入額を即時計算します。',
};

export default function CalculatorPage() {
  const decks = getDecks();
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
          カスタムデッキ構築予算＆不足額シミュレーター
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          組みたいデッキレシピをテキスト入力（または環境プリセット読込）して、最安通常版ベースでの必要予算と手持ちカード除外後の残額を算出します。
        </p>
      </div>

      <CustomDeckCalculator
        decks={decks}
        logicalCards={logicalCards}
        physicalCards={physicalCards}
      />
    </div>
  );
}
