import { CheckCircle2, ExternalLink, ShoppingBag, Store } from 'lucide-react';
import {
  CATEGORY_LABELS,
  getOfficialCardSearchUrl,
  POKEMON_TYPE_META,
  RARITY_STYLES,
} from '@/lib/format';
import { buildAmazonSearchUrl, buildRakutenSearchUrl } from '@/lib/marketSync';
import { LogicalCard, PhysicalCard } from '@/types/domain';

interface CardVisualBadgeProps {
  logicalCard: LogicalCard;
  physicalCard: PhysicalCard;
  compact?: boolean;
}

export function CardVisualBadge({
  logicalCard,
  physicalCard,
  compact = false,
}: CardVisualBadgeProps) {
  const rarityStyle = RARITY_STYLES[physicalCard.rarity];
  const typeMeta = logicalCard.pokemonType
    ? POKEMON_TYPE_META[logicalCard.pokemonType]
    : null;
  const evidence = physicalCard.marketEvidence;
  const isLive = Boolean(evidence?.isLive);
  const amazonTag = process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG;
  const amazonUrl = buildAmazonSearchUrl(
    logicalCard.name,
    physicalCard.setCode,
    physicalCard.cardNumber,
    amazonTag,
  );
  const rakutenUrl =
    evidence?.evidenceUrl ||
    buildRakutenSearchUrl(logicalCard.name, physicalCard.setCode, physicalCard.cardNumber);

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white ${
        compact ? 'p-2.5' : 'p-4 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        {/* 楽天API正規サムネイル（取得時のみ無加工で表示し、必ず楽天商品ページへリンク） */}
        {!compact && evidence?.thumbnailUrl && evidence.evidenceUrl && (
          <a
            href={evidence.evidenceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-1 transition hover:border-blue-400"
            title={`${logicalCard.name}の商品ページを楽天市場で見る`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={evidence.thumbnailUrl}
              alt={`${logicalCard.name}（${physicalCard.setCode} ${physicalCard.cardNumber}）`}
              loading="lazy"
              className="h-28 w-20 object-contain"
            />
          </a>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {typeMeta ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${typeMeta.badgeClass}`}
                >
                  <span className={`h-2 w-2 rounded-full ${typeMeta.dotClass}`} />
                  {typeMeta.label}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {CATEGORY_LABELS[logicalCard.category]}
                </span>
              )}

              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-bold ${rarityStyle.className}`}
              >
                {rarityStyle.label}
              </span>

              <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                {logicalCard.regulationMark === 'BASIC_ENERGY'
                  ? '基本エネ'
                  : `レギュ ${logicalCard.regulationMark}`}
              </span>

              {logicalCard.isAceSpec && (
                <span className="rounded bg-fuchsia-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  ACE SPEC
                </span>
              )}

              {isLive ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" />
                  実測根拠あり
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  デモ試算値（API未同期）
                </span>
              )}
            </div>

            <span className="font-mono text-xs text-slate-500">
              {physicalCard.setCode} {physicalCard.cardNumber}
            </span>
          </div>

          {!compact && (
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-600">
                  収録: <strong className="text-slate-900">{physicalCard.setName}</strong>
                  {logicalCard.hp ? ` / HP ${logicalCard.hp}` : ''}
                </span>
                <a
                  href={getOfficialCardSearchUrl(logicalCard.officialKeyword)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                >
                  公式カード検索でテキスト・イラストを確認
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {/* 楽天リンクとAmazonリンクを規約準拠で独立配置 */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={rakutenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100"
                >
                  <Store className="h-3.5 w-3.5" />
                  {isLive && evidence?.shopName
                    ? `楽天市場（${evidence.shopName}）で見る [PR]`
                    : '楽天市場で在庫・価格を探す [PR]'}
                  <ExternalLink className="h-3 w-3" />
                </a>

                <a
                  href={amazonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Amazonで在庫・価格を探す [PR]
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
