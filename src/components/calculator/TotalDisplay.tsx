"use client";

interface TotalDisplayProps {
  total: number;
  activeCount: number;
  amberCount: number;
}

export function TotalDisplay({ total, activeCount, amberCount }: TotalDisplayProps) {
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(total);

  return (
    <div className="rounded-2xl bg-slate-950 px-4 py-3.5 text-white shadow-inner border border-slate-800">
      <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
        <span>COUNTER TOTAL</span>
        <div className="flex items-center gap-2">
          <span>{activeCount} {activeCount === 1 ? "item" : "items"}</span>
          {amberCount > 0 && (
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-amber-300 font-semibold">
              {amberCount} review
            </span>
          )}
        </div>
      </div>
      <div className="mt-1 flex items-baseline justify-end gap-1 font-mono">
        <span className="text-2xl text-emerald-500">₹</span>
        <span className="text-4xl font-bold tracking-tight text-emerald-400" data-testid="lcd-total">
          {formatted}
        </span>
      </div>
    </div>
  );
}
