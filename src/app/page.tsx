import Link from 'next/link';
import { ArrowRight, BarChart3, Calculator, Layers, ShieldCheck, TrendingUp } from 'lucide-react';
import { calculateDeckCost } from '@/lib/deckCost';
import { formatPct, formatYen, RARITY_STYLES } from '@/lib/format';
import { getRankedCards } from '@/lib/ranking';
import { getDecks, getLogicalCards, getPhysicalCards } from '@/lib/repository';

export default function HomePage() {
  const logicalCards = getLogicalCards();
  const physicalCards = getPhysicalCards();
  const decks = getDecks();

  const topValueCards = getRankedCards(
    { grade: 'ungraded', sortBy: 'flea_median_desc', driverFilter: 'all' },
    logicalCards,
    physicalCards,
    decks,
  ).slice(0, 5);

  const topCompetitiveRisers = getRankedCards(
    { grade: 'ungraded', sortBy: 'change_30d_desc', driverFilter: 'competitive' },
    logicalCards,
    physicalCards,
    decks,
  ).slice(0, 4);

  const deckSummaries = decks.map((deck) => {
    const minCost = calculateDeckCost(
      deck.cards,
      'min_playable',
      {},
      logicalCards,
      physicalCards,
    );
    return { deck, minTotalCost: minCost.totalCost };
  });

  return (
    <div className="space-y-10">
      {/* Heroセクション */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 p-6 text-white shadow-lg sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-200">
          2026年スタンダード環境（H・I・Jレギュレーション）対応
        </div>
        <h1 className="mt-4 text-2xl font-black leading-tight sm:text-4xl">
          ポケカの「今の相場」と「勝てるデッキの最安予算」を1つの画面で。
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          コレクター・投資家向けの
          <strong className="text-white">高額取引ランキング（未鑑定 / PSA10 / ARS10+）</strong>
          と、プレイヤー向けの
          <strong className="text-white">強いデッキ集（最安通常版コスト＆手持ち差し引き）</strong>
          を単一データベースで統合。高騰の背景にある大会採用率や、売却時のフリマ手取り比較まで一気通貫で確認できます。
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/ranking"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow transition hover:bg-amber-300"
          >
            <BarChart3 className="h-4 w-4" />
            高額取引ランキングを見る
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/decks"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
          >
            <Layers className="h-4 w-4" />
            強いデッキ集＆構築コスト比較
          </Link>
          <Link
            href="/calculator"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-5 py-3 text-sm font-bold text-emerald-200 transition hover:bg-emerald-500/20"
          >
            <Calculator className="h-4 w-4" />
            不足予算を計算する
          </Link>
        </div>
      </section>

      {/* 2カラム統合ダッシュボード */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 左：高額取引ランキング TOP5 */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                高額取引ランキング TOP5（未鑑定）
              </h2>
              <p className="text-xs text-slate-500">
                フリマ成約中央値・店舗最高買取額・PSA10推移を確認
              </p>
            </div>
            <Link
              href="/ranking"
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
            >
              全ランキングへ
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {topValueCards.map((item) => {
              const rarityStyle = RARITY_STYLES[item.physicalCard.rarity];
              return (
                <Link
                  key={item.physicalCard.id}
                  href={`/cards/${item.physicalCard.id}`}
                  className="flex items-center justify-between gap-3 py-3 transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-extrabold ${
                        item.rank <= 3
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {item.rank}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900">
                        {item.logicalCard.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span
                          className={`rounded border px-1.5 py-0.2 font-bold ${rarityStyle.className}`}
                        >
                          {rarityStyle.label}
                        </span>
                        <span>
                          {item.physicalCard.setCode} {item.physicalCard.cardNumber}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-extrabold text-slate-900">
                      {formatYen(item.activePrice.fleaMarketMedian)}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-700">
                      買取MAX {formatYen(item.activePrice.buybackMaxPrice)}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 右：強いデッキ集＆最安構築費用 */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                環境最強デッキ Tier × 最安構築予算
              </h2>
              <p className="text-xs text-slate-500">
                同名・同効果の最安通常版で組んだ場合の60枚予算（所持差し引き可）
              </p>
            </div>
            <Link
              href="/decks"
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
            >
              デッキ一覧へ
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {deckSummaries.map(({ deck, minTotalCost }) => (
              <Link
                key={deck.slug}
                href={`/decks/${deck.slug}`}
                className="flex items-center justify-between gap-3 py-3 transition hover:bg-slate-50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        deck.tier === 'Tier 1'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-sky-100 text-sky-900'
                      }`}
                    >
                      {deck.tier}
                    </span>
                    <span className="font-bold text-slate-900">{deck.name}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    入賞シェア {deck.sharePct}% ／ 優勝率 {deck.winRatePct}%
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-black text-blue-700">
                    {formatYen(minTotalCost)}
                  </div>
                  <div className="text-[11px] text-slate-500">最安通常版</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* 競技採用による急騰ピックアップ */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              大会採用で価格上昇中の競技カード（30日騰落率）
            </h2>
          </div>
          <Link
            href="/ranking"
            className="text-xs font-bold text-blue-700 hover:underline"
          >
            競技高騰フィルタで確認 →
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {topCompetitiveRisers.map((item) => (
            <Link
              key={item.physicalCard.id}
              href={`/cards/${item.physicalCard.id}`}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-blue-300 hover:bg-white"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-500">
                  {item.physicalCard.setCode} / {item.physicalCard.rarity}
                </span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono font-bold text-emerald-800">
                  {formatPct(item.activePrice.change30dPct)}
                </span>
              </div>
              <div className="mt-1.5 font-extrabold text-slate-900">
                {item.logicalCard.name}
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-blue-700">
                最安 {formatYen(item.activePrice.shopMinPrice)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                採用デッキ合算シェア: {item.totalDeckAdoptionSharePct}%
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 法務・設計の透明性ハイライト */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-600">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
          <div>
            <strong className="text-slate-900">
              利用規約・著作権・景品表示法に配慮したクリーン設計
            </strong>
            <p className="mt-1 leading-relaxed">
              公式カード画像の無断転載は行わず、公式検索へのテキストリンクと正規データ構造を採用しています。また、オンラインオリパ案件を排除し、フリマ手取り比較と宅配買取比較の透明な情報提供に徹しています。
            </p>
          </div>
        </div>
        <Link
          href="/legal"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-bold text-slate-800 hover:bg-slate-100"
        >
          運営方針・免責事項を見る
        </Link>
      </section>
    </div>
  );
}
