"use client";

import type { AnalyticsSummaryCards } from "@/lib/analytics/summary";

interface SummaryCardsProps {
  cards: AnalyticsSummaryCards;
  highlighted: Array<keyof AnalyticsSummaryCards>;
}

const CARD_DEFS: Array<{
  key: keyof AnalyticsSummaryCards;
  label: string;
  tone: string;
  span?: string;
}> = [
  { key: "todaysSales", label: "Today's Sales", tone: "text-slate-900" },
  { key: "paidCashUpi", label: "Paid Cash / UPI", tone: "text-emerald-700" },
  { key: "newUdhaar", label: "New Udhaar", tone: "text-amber-700" },
  { key: "udhaarRecovered", label: "Udhaar Recovered", tone: "text-teal-700" },
  {
    key: "totalPendingUdhaar",
    label: "Total Pending Udhaar",
    tone: "text-amber-700",
    span: "col-span-2",
  },
];

export function SummaryCards({ cards, highlighted }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {CARD_DEFS.map((def) => {
        const isHighlighted = highlighted.includes(def.key);
        return (
          <div
            key={def.key}
            className={`rounded-2xl border bg-white p-3 transition ${def.span ?? ""} ${
              isHighlighted
                ? "border-teal-600 ring-2 ring-teal-200 bg-teal-50/40"
                : "border-slate-200"
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-500">{def.label}</p>
            <p className={`mt-1 font-mono text-xl font-bold ${def.tone}`}>
              ₹{new Intl.NumberFormat("en-IN").format(cards[def.key])}
            </p>
          </div>
        );
      })}
    </div>
  );
}
