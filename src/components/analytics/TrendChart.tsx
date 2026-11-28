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
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
          Sales vs Udhaar Trend
        </h2>
        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMode("daily")}
            className={`rounded-md px-2 py-1 ${
              mode === "daily" ? "bg-teal-700 text-white" : "text-slate-600"
            }`}
          >
            14 Days
          </button>
          <button
            type="button"
            onClick={() => setMode("monthly")}
            className={`rounded-md px-2 py-1 ${
              mode === "monthly" ? "bg-teal-700 text-white" : "text-slate-600"
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      {!hasAnySales ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
          No sales data yet for this period.
        </div>
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="paid" name="Paid" stackId="a" fill="#0f766e" radius={[0, 0, 0, 0]} />
              <Bar dataKey="udhaar" name="Udhaar" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
