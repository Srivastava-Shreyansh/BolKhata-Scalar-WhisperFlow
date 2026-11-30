"use client";

import { formatINR } from "@/lib/format/currency";
import type { PendingSplit } from "@/lib/state/calculatorStore";

interface ConfirmChipProps {
  split: PendingSplit;
  saving?: boolean;
  onUpdateCustomer: (name: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function ConfirmChip({
  split,
  saving = false,
  onUpdateCustomer,
  onSave,
  onCancel,
}: ConfirmChipProps) {
  const needsName = split.creditAmount > 0 && split.customerName.trim() === "";
  const isPureUdhaar = split.paidAmount === 0 && split.creditAmount > 0;
  const isPurePaid = split.creditAmount === 0;

  return (
    <div
      className={`rounded-2xl border p-3 text-xs space-y-2.5 ${
        needsName
          ? "border-amber-400 bg-amber-50"
          : isPurePaid
            ? "border-emerald-300 bg-emerald-50"
            : "border-amber-300 bg-amber-50/70"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
              isPurePaid
                ? "border-emerald-300 bg-emerald-100 text-emerald-900"
                : isPureUdhaar
                  ? "border-amber-400 bg-amber-100 text-amber-950"
                  : "border-teal-300 bg-teal-100 text-teal-900"
            }`}
          >
            {isPurePaid ? "Cash / UPI" : isPureUdhaar ? "Udhaar" : "Split"}
          </span>
          <p className="text-sm font-bold text-slate-900 tabular-nums">
            {isPurePaid
              ? `Paid ${formatINR(split.paidAmount)} (${split.mode})`
              : isPureUdhaar
                ? `Udhaar ${formatINR(split.creditAmount)}`
                : `${formatINR(split.paidAmount)} ${split.mode} + ${formatINR(split.creditAmount)} Udhaar`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 motion-safe:active:scale-95 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={needsName || saving}
            className="min-h-12 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800 motion-safe:active:scale-95 disabled:opacity-45"
          >
            {saving ? "Saving..." : "Save Bill"}
          </button>
        </div>
      </div>

      {split.creditAmount > 0 && (
        <div className="space-y-1">
          <label htmlFor="udhaar-customer" className="block text-xs font-semibold text-slate-800">
            Customer Name (for Udhaar)
          </label>
          <input
            id="udhaar-customer"
            type="text"
            value={split.customerName}
            onChange={(e) => onUpdateCustomer(e.target.value)}
            placeholder="Kis customer ke udhaar mein daalna hai?"
            aria-invalid={needsName}
            className={`min-h-11 w-full rounded-xl border px-3 text-sm bg-white text-slate-900 placeholder:text-slate-400 ${
              needsName ? "border-amber-500" : "border-slate-300"
            }`}
          />
        </div>
      )}
    </div>
  );
}
