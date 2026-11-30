"use client";

import { formatINR, formatNumberIN } from "@/lib/format/currency";
import type { CustomerSummary } from "@/types/customer";

interface CustomerListProps {
  customers: CustomerSummary[];
  search: string;
  onSearchChange: (val: string) => void;
  onSelectCustomer: (id: string) => void;
}

export function CustomerList({
  customers,
  search,
  onSearchChange,
  onSelectCustomer,
}: CustomerListProps) {
  const totalPending = customers.reduce((sum, c) => sum + c.balance, 0);

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-slate-900 p-4 text-white flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-300">Total Market Udhaar</p>
          <p className="font-mono text-2xl font-bold text-amber-300 tabular-nums">
            {formatINR(totalPending)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-slate-300">Customers</p>
          <p className="font-mono text-xl font-bold tabular-nums">{formatNumberIN(customers.length)}</p>
        </div>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search customer name (e.g. Sharma, Ramesh)..."
        aria-label="Search customers"
        className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500"
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
        {customers.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-600">
            No matching customers found.
          </div>
        ) : (
          customers.map((c) => {
            const hasPending = c.balance > 0;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCustomer(c.id)}
                className="w-full min-h-14 px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition"
              >
                <p className="min-w-0 truncate text-sm font-bold text-slate-900">{c.name}</p>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase ${
                      hasPending
                        ? "border-amber-300 bg-amber-50 text-amber-900"
                        : "border-emerald-300 bg-emerald-50 text-emerald-900"
                    }`}
                  >
                    {hasPending ? "Pending" : "Settled"}
                  </span>
                  <p
                    className={`font-mono text-base font-bold tabular-nums ${
                      hasPending ? "text-amber-800" : "text-emerald-800"
                    }`}
                  >
                    {formatINR(c.balance)}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
