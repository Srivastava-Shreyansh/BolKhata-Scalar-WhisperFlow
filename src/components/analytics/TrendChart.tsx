"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendPoint } from "@/lib/analytics/summary";
import { formatINR, formatNumberIN } from "@/lib/format/currency";

interface TrendChartProps {
  dailySeries: TrendPoint[];
  monthlySeries: TrendPoint[];
}

export function TrendChart({ dailySeries, monthlySeries }: TrendChartProps) {
  const [mode, setMode] = useState<"daily" | "monthly">("daily");
  const data = mode === "daily" ? dailySeries : monthlySeries;
  const hasAnySales = data.some((d) => d.sales > 0 || d.udhaar > 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
          Sales vs Udhaar
        </h2>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("daily")}
            aria-pressed={mode === "daily"}
            className={`min-h-11 rounded-lg px-3 transition ${
              mode === "daily" ? "bg-teal-700 text-white" : "text-slate-700 hover:text-slate-950"
            }`}
          >
            14 Days
          </button>
          <button
            type="button"
            onClick={() => setMode("monthly")}
            aria-pressed={mode === "monthly"}
            className={`min-h-11 rounded-lg px-3 transition ${
              mode === "monthly" ? "bg-teal-700 text-white" : "text-slate-700 hover:text-slate-950"
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-700">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-teal-700" />
          Paid (Cash/UPI)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
          Udhaar
        </span>
      </div>

      {!hasAnySales ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-600">
          No sales data yet for this period.
        </div>
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis
                tick={{ fontSize: 10 }}
                tickFormatter={(v: number) => formatNumberIN(v)}
              />
              <Tooltip
                formatter={(value) => formatINR(Number(value ?? 0))}
              />
              <Bar dataKey="paid" name="Paid" stackId="a" fill="#0f766e" radius={[0, 0, 0, 0]} />
              <Bar dataKey="udhaar" name="Udhaar" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
