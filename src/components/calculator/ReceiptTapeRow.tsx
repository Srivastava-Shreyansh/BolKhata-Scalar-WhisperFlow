"use client";

import { useState } from "react";
import { formatINR } from "@/lib/format/currency";
import type { ParsedLineItem } from "@/types/parser";

interface ReceiptTapeRowProps {
  row: ParsedLineItem;
  onResolveAmber: (
    id: string,
    choice: "line-total" | "unit-rate" | "accept-new-rate" | "keep-old-rate"
  ) => void;
  onEdit: (id: string, updates: { displayName?: string; quantity?: number; lineTotal?: number }) => void;
  onDelete: (id: string) => void;
}

export function ReceiptTapeRow({ row, onResolveAmber, onEdit, onDelete }: ReceiptTapeRowProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(row.displayName);
  const [draftTotal, setDraftTotal] = useState(String(row.lineTotal));
  const [editError, setEditError] = useState<string | null>(null);

  const isStruck = row.status === "corrected" || row.status === "removed";
  const isAmber = row.status === "amber";

  function handleSaveEdit() {
    const parsedTotal = Number(draftTotal);
    if (!Number.isFinite(parsedTotal) || parsedTotal < 0) {
      setEditError("Enter a valid amount (0 or more).");
      return;
    }
    setEditError(null);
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
            ? "border-slate-200 bg-slate-100/80 opacity-75"
            : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {isAmber && (
              <span className="inline-flex items-center rounded border border-amber-400 bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold uppercase text-amber-900">
                ! Review
              </span>
            )}
            <span className={`font-semibold text-slate-900 break-words ${isStruck ? "line-through" : ""}`}>
              {row.displayName}
            </span>
            <span className="text-xs text-slate-600 tabular-nums">
              {row.quantity} {row.unit}
            </span>

            {row.status === "corrected" && (
              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                Corrected
              </span>
            )}
            {row.status === "removed" && (
              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-red-800">
                Removed
              </span>
            )}
            {row.rateBadge === "rate-remembered" && !isStruck && (
              <span className="rounded bg-teal-50 border border-teal-200 px-1.5 py-0.5 text-[11px] font-semibold text-teal-800">
                Rate remembered
              </span>
            )}
            {row.rateBadge === "rate-saved" && !isStruck && (
              <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                Rate saved
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`font-mono font-bold tabular-nums ${
              isStruck ? "line-through text-slate-500" : isAmber ? "text-amber-900" : "text-slate-900"
            }`}
          >
            {formatINR(row.lineTotal)}
          </span>
          {!isStruck && (
            <button
              type="button"
              onClick={() => {
                setDraftName(row.displayName);
                setDraftTotal(String(row.lineTotal));
                setEditError(null);
                setEditing((v) => !v);
              }}
              aria-expanded={editing}
              aria-label={`Edit ${row.displayName}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            >
              {editing ? "Close" : "Edit"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(row.id)}
            aria-label={`Remove ${row.displayName}`}
            title="Remove item"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-3.5 w-3.5">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {isAmber && row.ambiguityPrompt && (
        <div className="mt-2 border-t border-amber-200 pt-2">
          <p className="text-xs font-semibold text-amber-950">{row.ambiguityPrompt}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {row.ambiguityKind === "total-vs-rate" && (
              <>
                <button
                  type="button"
                  onClick={() => onResolveAmber(row.id, "line-total")}
                  className="min-h-11 rounded-xl bg-amber-600 px-3 text-xs font-bold text-white hover:bg-amber-700 tabular-nums"
                >
                  {formatINR(row.lineTotal)} Total
                </button>
                <button
                  type="button"
                  onClick={() => onResolveAmber(row.id, "unit-rate")}
                  className="min-h-11 rounded-xl border border-amber-500 bg-white px-3 text-xs font-bold text-amber-950 hover:bg-amber-100 tabular-nums"
                >
                  {formatINR(row.alternativeUnitRate ?? 0)}/{row.unit} ({formatINR(row.alternativeTotal ?? 0)})
                </button>
              </>
            )}

            {row.ambiguityKind === "rate-conflict" && (
              <>
                <button
                  type="button"
                  onClick={() => onResolveAmber(row.id, "accept-new-rate")}
                  className="min-h-11 rounded-xl bg-amber-600 px-3 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Update Rate
                </button>
                <button
                  type="button"
                  onClick={() => onResolveAmber(row.id, "keep-old-rate")}
                  className="min-h-11 rounded-xl border border-amber-500 bg-white px-3 text-xs font-bold text-amber-950 hover:bg-amber-100 tabular-nums"
                >
                  Keep Old {formatINR(row.alternativeUnitRate ?? 0)}/{row.unit}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {editing && !isStruck && (
        <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              aria-label="Item name"
              className="min-h-11 min-w-32 flex-1 rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
            />
            <input
              type="number"
              min="0"
              step="any"
              value={draftTotal}
              onChange={(e) => setDraftTotal(e.target.value)}
              aria-label="Line total in rupees"
              className="min-h-11 w-24 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-mono tabular-nums text-slate-900"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onDelete(row.id)}
              className="min-h-11 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-800 hover:bg-red-100"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="min-h-11 rounded-xl bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800"
            >
              Save
            </button>
          </div>
          {editError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {editError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
