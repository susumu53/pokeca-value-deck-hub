import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, Layers, Store, Tag, TrendingUp } from 'lucide-react';
import { CardVisualBadge } from '@/components/CardVisualBadge';
import { HelpPopover } from '@/components/HelpPopover';
import { PayoutSimulator } from '@/components/PayoutSimulator';
import { PriceTrendChart } from '@/components/PriceTrendChart';
import {
  formatPct,
  formatYen,
  PRICE_DRIVER_LABELS,
  RARITY_STYLES,
} from '@/lib/format';
import { buildAmazonSearchUrl, buildRakutenSearchUrl } from '@/lib/marketSync';
import {
  getDecks,
  getLogicalCardById,
  getPhysicalCardById,
  getPhysicalCards,
  getPhysicalCardsByLogicalId,
} from '@/lib/repository';
import { buildCardJsonLd, shouldIndexCardPage } from '@/lib/seoGate';
import { GradeType } from '@/types/domain';

interface CardPageProps {
  params: Promise<{ id: string }>;
}

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://susumu53.github.io/pokeca-value-deck-hub';

export function generateStaticParams() {
  return getPhysicalCards().map((card) => ({ id: card.id }));
}

export async function generateMetadata({ params }: CardPageProps): Promise<Metadata> {
  const { id } = await params;
  const physicalCard = getPhysicalCardById(id);
  if (!physicalCard) {
    return { title: 'カードが見つかりません' };
  }
  const logicalCard = getLogicalCardById(physicalCard.logicalCardId);
  const indexable = shouldIndexCardPage(physicalCard);

  const title = `${logicalCard?.name ?? physicalCard.id}（${physicalCard.setCode} ${physicalCard.cardNumber} ${physicalCard.rarity}）相場・買取・採用デッキ`;

  return {
    title,
    description: `${logicalCard?.name ?? ''}のショップ最安値（${formatYen(physicalCard.ungraded.shopMinPrice)}）・フリマ成約中央値（${formatYen(physicalCard.ungraded.fleaMarketMedian)}）・最高買取額（${formatYen(physicalCard.ungraded.buybackMaxPrice)}）と採用環境デッキ一覧。`,
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function CardDetailPage({ params }: CardPageProps) {
  const { id } = await params;
  const physicalCard = getPhysicalCardById(id);
  if (!physicalCard) notFound();

  const logicalCard = getLogicalCardById(physicalCard.logicalCardId);
  if (!logicalCard) notFound();

  const indexable = shouldIndexCardPage(physicalCard);
  const jsonLd = buildCardJsonLd(physicalCard, logicalCard, SITE_URL);

  const siblingPrints = getPhysicalCardsByLogicalId(logicalCard.id).filter(
    (p) => p.id !== physicalCard.id,
  );

  const adoptingDecks = getDecks()
    .map((deck) => {
      const found = deck.cards.find((c) => c.logicalCardId === logicalCard.id);
      return found ? { deck, count: found.count } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const driverMeta = PRICE_DRIVER_LABELS[physicalCard.priceDriver];
  const grades: GradeType[] = ['PSA10', 'ARS10', 'ARS10+', 'BGS10'];

  return (
    <div className="space-y-7">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div>
        <Link
          href="/ranking"
          className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          高額取引ランキングに戻る
        </Link>
      </div>

      {!indexable && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>SEO データ充足ゲート発動中（noindex）:</strong>{' '}
          このカードは3軸価格データまたは推移履歴が未充足のため、検索エンジン向けには自動的に{' '}
          <code>noindex, follow</code> が付与されサイトマップから除外されています。
        </div>
      )}

      {/* ヘッダ＆カード情報 */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${driverMeta.className}`}
              >
                {driverMeta.label}
              </span>
              <span className="text-xs text-slate-500">
                最終更新: {physicalCard.updatedAt.slice(0, 10)}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
              {logicalCard.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{logicalCard.roleSummary}</p>
            <p className="mt-1 text-xs text-slate-500">{physicalCard.priceDriverNote}</p>
          </div>
        </div>

        <CardVisualBadge logicalCard={logicalCard} physicalCard={physicalCard} />
      </div>

      {/* 3軸価格パネル */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-extrabold text-slate-900">
            未鑑定（美品・プレイ用）3軸価格サマリー
          </h2>
          <HelpPopover
            title="3軸価格の定義"
            body="ショップ最安＝通販・ECで即購入できる在庫あり最安値。フリマ中央値＝直近の個人間成約データの中央値。店舗買取最高＝主要カードショップ公開買取表の上限目安です。"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-blue-800">
              <Tag className="h-4 w-4" />
              ショップ在庫あり最安値
            </div>
            <div className="mt-1.5 font-mono text-2xl font-black text-slate-900">
              {formatYen(physicalCard.ungraded.shopMinPrice)}
            </div>
            <div className="mt-1 text-[11px] text-slate-600">
              確認在庫数: {physicalCard.ungraded.stockCount}件
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <TrendingUp className="h-4 w-4" />
              フリマ直近成約中央値
            </div>
            <div className="mt-1.5 font-mono text-2xl font-black text-slate-900">
              {formatYen(physicalCard.ungraded.fleaMarketMedian)}
            </div>
            <div className="mt-1 text-[11px] text-slate-600">
              7日: {formatPct(physicalCard.ungraded.change7dPct)} / 30日:{' '}
              {formatPct(physicalCard.ungraded.change30dPct)}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Store className="h-4 w-4" />
              店舗・宅配買取 最高額
            </div>
            <div className="mt-1.5 font-mono text-2xl font-black text-amber-950">
              {formatYen(physicalCard.ungraded.buybackMaxPrice)}
            </div>
            <div className="mt-1 text-[11px] text-slate-600">
              美品査定基準の公開上限目安
            </div>
          </div>
        </div>

        {/* 価格データの取得根拠パネル */}
        <div
          className={`rounded-xl border p-4 text-xs ${
            physicalCard.marketEvidence?.isLive
              ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
              : 'border-amber-200 bg-amber-50/60 text-amber-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-extrabold">
                価格データの根拠：
                {physicalCard.marketEvidence?.isLive
                  ? `実測データ取得済み（${physicalCard.marketEvidence.shopName ?? '提携/公開EC'}）`
                  : 'MVPデモ試算値（楽天API・CSV未同期）'}
              </span>
              <p className="mt-1 text-[11px] leading-relaxed opacity-90">
                {physicalCard.marketEvidence?.isLive
                  ? `取得日時: ${physicalCard.marketEvidence.fetchedAt} ／ ${physicalCard.marketEvidence.note ?? ''}`
                  : physicalCard.marketEvidence?.note}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={
                  physicalCard.marketEvidence?.evidenceUrl ||
                  buildRakutenSearchUrl(
                    logicalCard.name,
                    physicalCard.setCode,
                    physicalCard.cardNumber,
                  )
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-800 hover:bg-slate-100"
              >
                楽天市場で確認 [PR]
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={buildAmazonSearchUrl(
                  logicalCard.name,
                  physicalCard.setCode,
                  physicalCard.cardNumber,
                  process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-800 hover:bg-slate-100"
              >
                Amazonで確認 [PR]
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 価格推移チャート */}
      <PriceTrendChart history={physicalCard.priceHistory30d} />

      {/* 鑑定グレード別相場 */}
      {Object.keys(physicalCard.graded).length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900">
            鑑定グレード別 相場比較（PSA10 / ARS10 / ARS10+ / BGS10）
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                  <th className="px-4 py-2.5">鑑定グレード</th>
                  <th className="px-4 py-2.5 text-right">販売最安値</th>
                  <th className="px-4 py-2.5 text-right">フリマ成約中央値</th>
                  <th className="px-4 py-2.5 text-right">店舗買取目安</th>
                  <th className="px-4 py-2.5 text-right">30日騰落率</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grades.map((g) => {
                  const entry = physicalCard.graded[g];
                  if (!entry) return null;
                  return (
                    <tr key={g}>
                      <td className="px-4 py-2.5 font-bold text-slate-900">{g}</td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {formatYen(entry.shopMinPrice)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold">
                        {formatYen(entry.fleaMarketMedian)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-amber-800">
                        {formatYen(entry.buybackMaxPrice)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs font-bold text-emerald-700">
                        {formatPct(entry.change30dPct)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 売却手取りシミュレーター */}
      <PayoutSimulator
        cardName={`${logicalCard.name}（${physicalCard.rarity}）`}
        initialSalePrice={physicalCard.ungraded.fleaMarketMedian ?? 10000}
        buybackMaxPrice={physicalCard.ungraded.buybackMaxPrice ?? 0}
      />

      {/* 2カラム：別レアリティ比較 ＆ 採用環境デッキ */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900">
            同名・同効果の別レアリティ（通常版 ⇄ ハイレア）
          </h2>
          {siblingPrints.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              現在登録されている印刷版はこの型番のみです。
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {siblingPrints.map((sib) => {
                const rStyle = RARITY_STYLES[sib.rarity];
                return (
                  <Link
                    key={sib.id}
                    href={`/cards/${sib.id}`}
                    className="flex items-center justify-between py-2.5 text-xs hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-bold ${rStyle.className}`}
                      >
                        {rStyle.label}
                      </span>
                      <span className="font-mono text-slate-600">
                        {sib.setCode} {sib.cardNumber}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-900">
                      ショップ最安 {formatYen(sib.ungraded.shopMinPrice)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900">
            <Layers className="h-4 w-4 text-indigo-600" />
            このカードを採用している環境デッキ
          </h2>
          {adoptingDecks.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              現在のTier1〜2上位集計レシピでの採用は確認されていません（主にコレクション・観賞需要）。
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {adoptingDecks.map(({ deck, count }) => (
                <Link
                  key={deck.slug}
                  href={`/decks/${deck.slug}`}
                  className="flex items-center justify-between py-2.5 text-xs hover:bg-slate-50"
                >
                  <div>
                    <span className="mr-2 rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900">
                      {deck.tier}
                    </span>
                    <span className="font-bold text-slate-900">{deck.name}</span>
                  </div>
                  <span className="font-mono font-bold text-blue-700">
                    採用 {count}枚（シェア{deck.sharePct}%）
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
