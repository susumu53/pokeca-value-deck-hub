import type { Metadata } from 'next';
import { RankingExplorer } from '@/components/RankingExplorer';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';

export const metadata: Metadata = {
  title: '高額取引・高騰ランキング（未鑑定 / PSA10 / ARS10+）',
  description:
    'ポケモンカードのショップ最安・フリマ成約中央値・店舗最高買取額を未鑑定からPSA10・ARS10+・BGS10まで一覧比較。大会採用デッキとの連動も確認できます。',
};

export default function RankingPage() {
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
          ポケモンカード 高額取引・高騰ランキング
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          単一価格の曖昧さをなくし、「ショップ在庫最安値」「フリマ成約中央値」「店舗最高買取額」の3軸および鑑定グレード別に比較できます。
        </p>
      </div>

      <RankingExplorer
        logicalCards={logicalCards}
        physicalCards={physicalCards}
        decks={decks}
      />
    </div>
  );
}
