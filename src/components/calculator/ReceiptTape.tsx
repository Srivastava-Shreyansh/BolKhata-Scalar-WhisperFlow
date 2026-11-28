"use client";

import type { ParsedLineItem } from "@/types/parser";
import { ReceiptTapeRow } from "./ReceiptTapeRow";

interface ReceiptTapeProps {
  rows: ParsedLineItem[];
  onResolveAmber: (
    id: string,
    choice: "line-total" | "unit-rate" | "accept-new-rate" | "keep-old-rate"
  ) => void;
  onEdit: (id: string, updates: { displayName?: string; quantity?: number; lineTotal?: number }) => void;
  onRemove: (id: string) => void;
}

export function ReceiptTape({ rows, onResolveAmber, onEdit, onRemove }: ReceiptTapeProps) {
  return (
    <div className="flex-1 min-h-40 max-h-64 overflow-y-auto rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-2.5 space-y-2">
      {rows.length === 0 ? (
        <div className="flex h-full min-h-32 flex-col items-center justify-center text-center px-4">
          <p className="text-sm font-medium text-slate-500">Receipt tape khali hai</p>
          <p className="mt-1 text-xs text-slate-400">
            Mic dabakar Wispr Flow se bolein — e.g. &ldquo;2 kilo chini 90, 1 tel 145&rdquo;
          </p>
        </div>
      ) : (
        rows.map((row) => (
          <ReceiptTapeRow
            key={row.id}
            row={row}
            onResolveAmber={onResolveAmber}
            onEdit={onEdit}
            onRemove={onRemove}
          />
        ))
      )}
    </div>
  );
}
