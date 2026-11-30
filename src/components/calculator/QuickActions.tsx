"use client";

interface QuickActionsProps {
  hasItems: boolean;
  saving?: boolean;
  onPaid: () => void;
  onUndo: () => void;
  onUdhaar: () => void;
}

export function QuickActions({
  hasItems,
  saving = false,
  onPaid,
  onUndo,
  onUdhaar,
}: QuickActionsProps) {
  const disabled = !hasItems || saving;

  return (
    <div className="grid grid-cols-3 gap-2">
      <button
        type="button"
        onClick={onPaid}
        disabled={disabled}
        className="min-h-12 rounded-xl bg-teal-700 px-2 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-800 motion-safe:active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {saving ? "Saving..." : "Paid (Cash)"}
      </button>
      <button
        type="button"
        onClick={onUdhaar}
        disabled={disabled}
        className="min-h-12 rounded-xl border border-amber-500 bg-amber-400 px-2 py-2 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-300 motion-safe:active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Udhaar
      </button>
      <button
        type="button"
        onClick={onUndo}
        disabled={disabled}
        className="min-h-12 rounded-xl border border-slate-300 bg-white px-2 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 motion-safe:active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Undo Last
      </button>
    </div>
  );
}
