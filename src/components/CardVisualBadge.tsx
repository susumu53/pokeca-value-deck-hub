import { ExternalLink } from 'lucide-react';
import {
  CATEGORY_LABELS,
  getOfficialCardSearchUrl,
  POKEMON_TYPE_META,
  RARITY_STYLES,
} from '@/lib/format';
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

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white ${
        compact ? 'p-2.5' : 'p-4 shadow-sm'
      }`}
    >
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
        </div>

        <span className="font-mono text-xs text-slate-500">
          {physicalCard.setCode} {physicalCard.cardNumber}
        </span>
      </div>

      {!compact && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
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
      )}
    </div>
  );
}
