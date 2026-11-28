"use client";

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
      <div className="rounded-2xl bg-slate-900 p-4 text-white flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">Total Market Udhaar</p>
          <p className="font-mono text-2xl font-bold text-amber-400">
            ₹{new Intl.NumberFormat("en-IN").format(totalPending)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Customers</p>
          <p className="font-mono text-xl font-bold">{customers.length}</p>
        </div>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search customer name (e.g. Sharma, Ramesh)..."
        aria-label="Search customers"
        className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
      />

      <div className="space-y-2">
        {customers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
            No matching customers found.
          </div>
        ) : (
          customers.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectCustomer(c.id)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 flex items-center justify-between text-left hover:border-teal-400 active:scale-[0.99] transition"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{c.name}</p>
                <p className="text-[11px] text-slate-400">Tap for history &amp; jama</p>
              </div>
              <div className="text-right">
                <p
                  className={`font-mono text-base font-bold ${
                    c.balance > 0 ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  ₹{new Intl.NumberFormat("en-IN").format(c.balance)}
                </p>
                <p className="text-[10px] text-slate-400">
                  {c.balance > 0 ? "Pending" : "Settled"}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
