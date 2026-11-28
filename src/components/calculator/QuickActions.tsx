"use client";

interface QuickActionsProps {
  hasItems: boolean;
  onConfirm: () => void;
  onEditLast: () => void;
  onMarkPaid: () => void;
  onMarkUdhaar: () => void;
}

export function QuickActions({
  hasItems,
  onConfirm,
  onEditLast,
  onMarkPaid,
  onMarkUdhaar,
}: QuickActionsProps) {
  return (
    <div className="grid grid-cols-4 gap-2">
      <button
        type="button"
        onClick={onConfirm}
        disabled={!hasItems}
        className="min-h-12 rounded-xl bg-emerald-600 px-2 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 disabled:opacity-40"
      >
        Confirm
      </button>
      <button
        type="button"
        onClick={onEditLast}
        disabled={!hasItems}
        className="min-h-12 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 active:scale-95 disabled:opacity-40"
      >
        Del Last
      </button>
      <button
        type="button"
        onClick={onMarkPaid}
        disabled={!hasItems}
        className="min-h-12 rounded-xl bg-teal-700 px-2 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-800 active:scale-95 disabled:opacity-40"
      >
        Mark Paid
      </button>
      <button
        type="button"
        onClick={onMarkUdhaar}
        disabled={!hasItems}
        className="min-h-12 rounded-xl bg-amber-500 px-2 py-2 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400 active:scale-95 disabled:opacity-40"
      >
        Udhaar
      </button>
    </div>
  );
}
