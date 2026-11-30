"use client";

import { formatNumberIN } from "@/lib/format/currency";

interface TotalDisplayProps {
  total: number;
  activeCount: number;
  amberCount: number;
}

export function TotalDisplay({ total, activeCount, amberCount }: TotalDisplayProps) {
  const formatted = formatNumberIN(total);

  return (
    <div className="flex justify-between rounded-2xl border border-slate-800 bg-slate-900  px-4 py-3.5 text-white shadow-inner">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-300">
        <span className="tracking-wide uppercase">Counter Total &nbsp;
          (<span className="tabular-nums">
            {activeCount} {activeCount === 1 ? "item" : "items"}
          </span>)
        </span>
        <div className="flex items-center gap-2">
          {amberCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
              <span aria-hidden="true">!</span>
              <span className="tabular-nums">{amberCount} review</span>
            </span>
          )}
        </div>
      </div>
        <span
          className="text-4xl font-bold tracking-tight text-emerald-300"
          data-testid="lcd-total">
        <span className="text-3xl text-emerald-400" aria-hidden="true">
          ₹ 
        </span>
           {formatted}
        </span>
    </div>
  );
}
