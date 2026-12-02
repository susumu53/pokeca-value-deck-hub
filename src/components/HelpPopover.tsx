'use client';

import { HelpCircle, X } from 'lucide-react';
import { useState } from 'react';

interface HelpPopoverProps {
  title: string;
  body: string;
  buttonLabel?: string;
}

/**
 * Programmatic SEO Principle #2:
 * Common boilerplate explanations are rendered only on user click so server-side HTML
 * stays focused on unique card/deck data without duplicate text bloat.
 */
export function HelpPopover({
  title,
  body,
  buttonLabel = '見方を確認',
}: HelpPopoverProps) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <HelpCircle className="h-3.5 w-3.5 text-blue-600" />
        {buttonLabel}
      </button>

      {open && (
        <div className="absolute left-0 top-7 z-30 w-72 rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-700 shadow-xl">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <strong className="text-slate-900">{title}</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="閉じる"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p>{body}</p>
        </div>
      )}
    </span>
  );
}
