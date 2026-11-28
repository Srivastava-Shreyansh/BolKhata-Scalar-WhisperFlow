"use client";

import type { PendingSplit } from "@/lib/state/calculatorStore";

interface ConfirmChipProps {
  split: PendingSplit;
  onUpdateCustomer: (name: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function ConfirmChip({
  split,
  onUpdateCustomer,
  onSave,
  onCancel,
}: ConfirmChipProps) {
  const needsName = split.creditAmount > 0 && split.customerName.trim() === "";

  return (
    <div
      className={`rounded-xl border p-2.5 text-xs ${
        needsName
          ? "border-amber-400 bg-amber-50"
          : "border-emerald-300 bg-emerald-50"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="font-semibold text-slate-900">
          {split.creditAmount === 0
            ? `Paid ₹${split.paidAmount} (${split.mode})`
            : split.paidAmount === 0
              ? `Udhaar ₹${split.creditAmount}`
              : `₹${split.paidAmount} ${split.mode} + ₹${split.creditAmount} Udhaar`}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onSave}
            disabled={needsName}
            className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            Save
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg bg-white px-2 py-1 font-medium text-slate-600 border border-slate-200 hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      </div>

      {split.creditAmount > 0 && (
        <div className="mt-2 flex items-center gap-2">
          <label htmlFor="udhaar-customer" className="font-medium text-slate-700 shrink-0">
            Customer:
          </label>
          <input
            id="udhaar-customer"
            type="text"
            value={split.customerName}
            onChange={(e) => onUpdateCustomer(e.target.value)}
            placeholder="Kis customer ke udhaar mein daalna hai?"
            className={`min-h-8 flex-1 rounded-lg border px-2 text-xs bg-white focus:outline-none ${
              needsName ? "border-amber-500" : "border-slate-300 focus:border-teal-600"
            }`}
          />
        </div>
      )}
    </div>
  );
}
