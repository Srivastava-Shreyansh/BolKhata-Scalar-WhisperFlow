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
    <div className="flex-1 min-h-40 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-14 space-y-1.5">
      {rows.length === 0 ? (
        <div className="flex h-full min-h-32 flex-col items-center justify-center text-center px-4">
          <p className="text-md font-medium text-slate-600">Receipt Tape is empty...</p>
          <p className="mt-1 text-[10px] text-slate-500">
            Speak or type — e.g. &ldquo;2 kilo chini 90, 1 packet tel 145&rdquo;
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
