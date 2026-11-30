import { create } from "zustand";
import { parseTranscript } from "@/lib/parser/parseEngine";
import type {
  ParsedLineItem,
  ParsedResult,
  ParserIntent,
  PaymentMode,
  RememberedRate,
} from "@/types/parser";

export interface PendingSplit {
  mode: PaymentMode;
  paidAmount: number;
  creditAmount: number;
  customerName: string;
  needsCustomerPrompt: boolean;
}

export interface StatusMessage {
  type: "info" | "success" | "warning" | "error";
  text: string;
}

interface CalculatorState {
  tapeRows: ParsedLineItem[];
  runningTotal: number;
  rateMemory: Record<string, RememberedRate>;
  pendingSplit: PendingSplit | null;
  uncertainFieldId: string | null;
  statusMessage: StatusMessage | null;
  ttsEnabled: boolean;
  lastParsedIntent: ParserIntent | null;

  processTranscript: (transcript: string) => ParsedResult;
  resolveAmberRow: (
    id: string,
    choice: "line-total" | "unit-rate" | "accept-new-rate" | "keep-old-rate"
  ) => void;
  editRow: (id: string, updates: { displayName?: string; quantity?: number; lineTotal?: number }) => void;
  removeRow: (id: string) => void;
  deleteRow: (id: string) => void;
  setPendingSplit: (split: PendingSplit | null) => void;
  setRateMemory: (rates: Record<string, RememberedRate>) => void;
  setTtsEnabled: (enabled: boolean) => void;
  setStatusMessage: (msg: StatusMessage | null) => void;
  resetTape: () => void;
}

function recomputeTotal(rows: ParsedLineItem[]): number {
  const sum = rows
    .filter((r) => r.status !== "corrected" && r.status !== "removed")
    .reduce((acc, r) => acc + r.lineTotal, 0);
  return Math.round(sum * 100) / 100;
}

export const useCalculatorStore = create<CalculatorState>((set, get) => ({
  tapeRows: [],
  runningTotal: 0,
  rateMemory: {},
  pendingSplit: null,
  uncertainFieldId: null,
  statusMessage: null,
  ttsEnabled: true,
  lastParsedIntent: null,

  processTranscript: (transcript: string) => {
    const { rateMemory, tapeRows } = get();
    const result = parseTranscript(transcript, {
      rateMemory,
      existingItems: tapeRows,
    });

    if (result.intent === "unresolved") {
      set({
        lastParsedIntent: "unresolved",
        statusMessage: {
          type: "warning",
          text: result.errorMessage ?? "Awaaz saaf nahi aayi, dobara boliye",
        },
      });
      return result;
    }

    // Apply any newly parsed items (supports both pure item utterances and single-breath items + settlement)
    const nextRateMemory = { ...rateMemory };
    if (result.items.length !== tapeRows.length || result.intent === "new-item" || result.intent === "correction") {
      for (const item of result.items) {
        if (item.status === "confirmed" && item.suggestedRateToSave) {
          const key = item.suggestedRateToSave.itemName.toLowerCase();
          nextRateMemory[key] = {
            itemName: item.suggestedRateToSave.itemName,
            lastRate: item.suggestedRateToSave.rate,
            unit: item.suggestedRateToSave.unit,
          };
        }
      }

      set({
        tapeRows: result.items,
        runningTotal: result.runningTotal,
        rateMemory: nextRateMemory,
        uncertainFieldId: result.uncertainFieldIds[0] ?? null,
        lastParsedIntent: result.intent,
        statusMessage:
          result.uncertainFieldIds.length > 0
            ? { type: "warning", text: "Amber item tap karke rate confirm karein." }
            : null,
      });
    }

    if (result.intent === "payment" && result.payment) {
      const total = result.runningTotal;
      set({
        pendingSplit: {
          mode: result.payment.mode ?? "CASH",
          paidAmount: total,
          creditAmount: 0,
          customerName: "",
          needsCustomerPrompt: false,
        },
        lastParsedIntent: "payment",
        statusMessage: {
          type: "info",
          text: `₹${total} ${result.payment.mode ?? "CASH"} ready to save.`,
        },
      });
      return result;
    }

    if (result.intent === "udhaar" && result.payment) {
      const total = result.runningTotal;
      const needsName = Boolean(result.payment.needsCustomerPrompt);
      set({
        pendingSplit: {
          mode: "CASH",
          paidAmount: 0,
          creditAmount: total,
          customerName: result.payment.customerName ?? "",
          needsCustomerPrompt: needsName,
        },
        lastParsedIntent: "udhaar",
        statusMessage: needsName
          ? { type: "warning", text: "Kis customer ke udhaar mein daalna hai?" }
          : { type: "info", text: `₹${total} ${result.payment.customerName} ke udhaar mein.` },
      });
      return result;
    }

    if (result.intent === "split" && result.payment) {
      const total = result.runningTotal;
      const paid = Math.min(result.payment.paidAmount ?? 0, total);
      const credit = Math.max(0, Math.round((total - paid) * 100) / 100);
      const needsName = Boolean(result.payment.needsCustomerPrompt);
      set({
        pendingSplit: {
          mode: result.payment.mode ?? "CASH",
          paidAmount: paid,
          creditAmount: credit,
          customerName: result.payment.customerName ?? "",
          needsCustomerPrompt: needsName,
        },
        lastParsedIntent: "split",
        statusMessage: needsName
          ? { type: "warning", text: "Kis customer ke udhaar mein daalna hai?" }
          : {
              type: "info",
              text: `₹${paid} ${result.payment.mode ?? "CASH"} + ₹${credit} ${result.payment.customerName} udhaar.`,
            },
      });
      return result;
    }

    set({
      lastParsedIntent: result.intent,
    });
    return result;
  },

  resolveAmberRow: (id, choice) => {
    const { tapeRows, rateMemory } = get();
    const nextMemory = { ...rateMemory };

    const nextRows = tapeRows.map((row) => {
      if (row.id !== id) return row;

      if (choice === "line-total") {
        const unitRate = row.quantity > 0 ? Math.round((row.lineTotal / row.quantity) * 100) / 100 : row.lineTotal;
        nextMemory[row.itemName.toLowerCase()] = {
          itemName: row.itemName,
          lastRate: unitRate,
          unit: row.unit,
        };
        return {
          ...row,
          unitRate,
          status: "confirmed" as const,
          rateBadge: "rate-saved" as const,
          ambiguityKind: undefined,
          ambiguityPrompt: undefined,
        };
      }

      if (choice === "unit-rate") {
        const unitRate = row.alternativeUnitRate ?? row.unitRate;
        const lineTotal = row.alternativeTotal ?? Math.round(unitRate * row.quantity * 100) / 100;
        nextMemory[row.itemName.toLowerCase()] = {
          itemName: row.itemName,
          lastRate: unitRate,
          unit: row.unit,
        };
        return {
          ...row,
          unitRate,
          lineTotal,
          status: "confirmed" as const,
          rateBadge: "rate-saved" as const,
          ambiguityKind: undefined,
          ambiguityPrompt: undefined,
        };
      }

      if (choice === "accept-new-rate") {
        const newRate = row.suggestedRateToSave?.rate ?? row.unitRate;
        nextMemory[row.itemName.toLowerCase()] = {
          itemName: row.itemName,
          lastRate: newRate,
          unit: row.unit,
        };
        return {
          ...row,
          unitRate: newRate,
          status: "confirmed" as const,
          rateBadge: "rate-saved" as const,
          ambiguityKind: undefined,
          ambiguityPrompt: undefined,
        };
      }

      const oldRate = row.alternativeUnitRate ?? row.unitRate;
      const oldTotal = Math.round(oldRate * row.quantity * 100) / 100;
      return {
        ...row,
        unitRate: oldRate,
        lineTotal: oldTotal,
        status: "confirmed" as const,
        rateBadge: "rate-remembered" as const,
        ambiguityKind: undefined,
        ambiguityPrompt: undefined,
      };
    });

    const remainingAmber = nextRows.find((r) => r.status === "amber")?.id ?? null;
    set({
      tapeRows: nextRows,
      runningTotal: recomputeTotal(nextRows),
      rateMemory: nextMemory,
      uncertainFieldId: remainingAmber,
      statusMessage: remainingAmber ? get().statusMessage : null,
    });
  },

  editRow: (id, updates) => {
    const nextRows = get().tapeRows.map((row) => {
      if (row.id !== id) return row;
      const quantity = updates.quantity ?? row.quantity;
      const lineTotal = updates.lineTotal ?? row.lineTotal;
      const unitRate = quantity > 0 ? Math.round((lineTotal / quantity) * 100) / 100 : lineTotal;
      return {
        ...row,
        displayName: updates.displayName ?? row.displayName,
        quantity,
        lineTotal,
        unitRate,
        status: "confirmed" as const,
        ambiguityKind: undefined,
        ambiguityPrompt: undefined,
      };
    });

    set({
      tapeRows: nextRows,
      runningTotal: recomputeTotal(nextRows),
      uncertainFieldId: nextRows.find((r) => r.status === "amber")?.id ?? null,
    });
  },

  removeRow: (id) => {
    const nextRows = get().tapeRows.map((row) =>
      row.id === id ? { ...row, status: "removed" as const } : row
    );
    set({
      tapeRows: nextRows,
      runningTotal: recomputeTotal(nextRows),
      uncertainFieldId: nextRows.find((r) => r.status === "amber")?.id ?? null,
    });
  },

  deleteRow: (id) => {
    const nextRows = get().tapeRows.filter((row) => row.id !== id);
    set({
      tapeRows: nextRows,
      runningTotal: recomputeTotal(nextRows),
      uncertainFieldId: nextRows.find((r) => r.status === "amber")?.id ?? null,
    });
  },

  setPendingSplit: (split) => set({ pendingSplit: split }),
  setRateMemory: (rates) => set({ rateMemory: rates }),
  setTtsEnabled: (enabled) => set({ ttsEnabled: enabled }),
  setStatusMessage: (msg) => set({ statusMessage: msg }),
  resetTape: () =>
    set({
      tapeRows: [],
      runningTotal: 0,
      pendingSplit: null,
      uncertainFieldId: null,
      statusMessage: null,
      lastParsedIntent: null,
    }),
}));
