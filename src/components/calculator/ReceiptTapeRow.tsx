"use client";

import { useState } from "react";
import type { ParsedLineItem } from "@/types/parser";

interface ReceiptTapeRowProps {
  row: ParsedLineItem;
  onResolveAmber: (
    id: string,
    choice: "line-total" | "unit-rate" | "accept-new-rate" | "keep-old-rate"
  ) => void;
  onEdit: (id: string, updates: { displayName?: string; quantity?: number; lineTotal?: number }) => void;
  onRemove: (id: string) => void;
}

export function ReceiptTapeRow({ row, onResolveAmber, onEdit, onRemove }: ReceiptTapeRowProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(row.displayName);
  const [draftTotal, setDraftTotal] = useState(String(row.lineTotal));

  const isStruck = row.status === "corrected" || row.status === "removed";
  const isAmber = row.status === "amber";

  function handleSaveEdit() {
    const parsedTotal = Number(draftTotal);
    if (!Number.isFinite(parsedTotal) || parsedTotal < 0) return;
    onEdit(row.id, {
      displayName: draftName.trim() || row.displayName,
      lineTotal: parsedTotal,
    });
    setEditing(false);
  }

  return (
    <div
      className={`rounded-xl border px-3 py-2 text-sm transition ${
        isAmber
          ? "border-amber-400 bg-amber-50"
          : isStruck
            ? "border-slate-200 bg-slate-100/70 opacity-65"
            : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`font-semibold text-slate-900 ${isStruck ? "line-through" : ""}`}>
              {row.displayName}
            </span>
            <span className="text-xs text-slate-500">
              {row.quantity} {row.unit}
            </span>

            {row.status === "corrected" && (
              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                corrected
              </span>
            )}
            {row.status === "removed" && (
              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-700">
                removed
              </span>
            )}
            {row.rateBadge === "rate-remembered" && !isStruck && (
              <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700">
                rate remembered
              </span>
            )}
            {row.rateBadge === "rate-saved" && !isStruck && (
              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                rate saved
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`font-mono font-bold ${
              isStruck ? "line-through text-slate-400" : isAmber ? "text-amber-800" : "text-slate-900"
            }`}
          >
            ₹{row.lineTotal}
          </span>
          {!isStruck && (
            <button
              type="button"
              onClick={() => {
                setDraftName(row.displayName);
                setDraftTotal(String(row.lineTotal));
                setEditing((v) => !v);
              }}
              aria-label={`Edit ${row.displayName}`}
              className="rounded px-1.5 py-0.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              Edit
            </button>
          )}
        </div>
      </div>

      {isAmber && row.ambiguityPrompt && (
        <div className="mt-2 border-t border-amber-200 pt-2">
          <p className="text-xs font-medium text-amber-900">{row.ambiguityPrompt}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {row.ambiguityKind === "total-vs-rate" && (
              <>
                <button
                  type="button"
                  onClick={() => onResolveAmber(row.id, "line-total")}
                  className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  ₹{row.lineTotal} Total
                </button>
                <button
                  type="button"
                  onClick={() => onResolveAmber(row.id, "unit-rate")}
                  className="rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  ₹{row.alternativeUnitRate}/{row.unit} (₹{row.alternativeTotal})
                </button>
              </>
            )}

            {row.ambiguityKind === "rate-conflict" && (
              <>
                <button
                  type="button"
                  onClick={() => onResolveAmber(row.id, "accept-new-rate")}
                  className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Update Rate
                </button>
                <button
                  type="button"
                  onClick={() => onResolveAmber(row.id, "keep-old-rate")}
                  className="rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Keep Old ₹{row.alternativeUnitRate}/{row.unit}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {editing && !isStruck && (
        <div className="mt-2 flex items-center gap-1.5 border-t border-slate-100 pt-2">
          <input
            type="text"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1 text-xs"
          />
          <input
            type="number"
            min="0"
            step="any"
            value={draftTotal}
            onChange={(e) => setDraftTotal(e.target.value)}
            className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono"
          />
          <button
            type="button"
            onClick={handleSaveEdit}
            className="rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => onRemove(row.id)}
            className="rounded-lg bg-red-50 px-2 py-1 text-xs font-semibold text-red-700"
          >
            Del
          </button>
        </div>
      )}
    </div>
  );
}
