import type { Metadata } from 'next';
import { DecksExplorer } from '@/components/DecksExplorer';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';

export const metadata: Metadata = {
  title: '強いデッキ集（環境Tier表 × 最安構築予算比較）',
  description:
    'シティリーグ・CL入賞シェアに基づく環境最強デッキTier一覧。全レシピ60枚を最安通常版ベースで自動計算し、5,000円未満のコスパデッキからハイエンド構築まで比較できます。',
};

export default function DecksPage() {
  const decks = getDecks();
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
          環境最強デッキ集（Tier表 × 最安構築コスト）
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          すべての入賞デッキを「同名同効果の最安通常版」で統一計算。各デッキ詳細ページでは手持ちカードを除外した不足購入予算を算出できます。
        </p>
      </div>

      <DecksExplorer
        decks={decks}
        logicalCards={logicalCards}
        physicalCards={physicalCards}
      />
    </div>
  );
}
