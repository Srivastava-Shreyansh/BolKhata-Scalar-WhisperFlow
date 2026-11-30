"use client";

import { formatINR } from "@/lib/format/currency";
import type { CustomerDetailDTO } from "@/types/customer";
import { RepaymentForm } from "./RepaymentForm";

interface CustomerDetailProps {
  customer: CustomerDetailDTO;
  onBack: () => void;
  onRepaymentSuccess: (newBalance: number, amount: number) => void;
}

export function CustomerDetail({
  customer,
  onBack,
  onRepaymentSuccess,
}: CustomerDetailProps) {
  const hasPending = customer.balance > 0;

  return (
    <div className="space-y-3">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          ← All Customers
        </button>
      </div>

      <div className="rounded-2xl bg-slate-900 p-4 text-white flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-lg font-bold">{customer.name}</h2>
        <div className="text-right shrink-0">
          <p className="text-xs text-slate-300">{hasPending ? "Pending Udhaar" : "Settled"}</p>
          <p
            className={`font-mono text-2xl font-bold tabular-nums ${
              hasPending ? "text-amber-300" : "text-emerald-300"
            }`}
          >
            {formatINR(customer.balance)}
          </p>
        </div>
      </div>

      <RepaymentForm
        customerId={customer.id}
        customerName={customer.name}
        currentBalance={customer.balance}
        onSuccess={onRepaymentSuccess}
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
            History
          </h3>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            {customer.transactions.length} {customer.transactions.length === 1 ? "entry" : "entries"}
          </span>
        </div>
        {customer.transactions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-600">
            No transactions recorded yet.
          </p>
        ) : (
          customer.transactions.map((txn) => {
            const isRepayment = txn.type === "REPAYMENT";
            const hasUdhaar = txn.creditAmount > 0;
            return (
              <div
                key={txn.id}
                className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase ${
                      isRepayment
                        ? "border-emerald-300 bg-emerald-100 text-emerald-900"
                        : hasUdhaar
                          ? "border-amber-300 bg-amber-100 text-amber-950"
                          : "border-slate-300 bg-slate-100 text-slate-800"
                    }`}
                  >
                    {isRepayment
                      ? "Jama / Repayment"
                      : hasUdhaar
                        ? "Sale · Udhaar"
                        : "Sale · Paid"}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {new Date(txn.createdAt).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                {txn.items.length > 0 && (
                  <ul className="space-y-0.5 text-slate-700">
                    {txn.items.map((item, i) => (
                      <li key={`${txn.id}-${i}`} className="flex justify-between gap-2">
                        <span className="min-w-0 truncate">
                          {item.displayName} ({item.quantity} {item.unit})
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatINR(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-1.5 font-semibold">
                  <span className="text-slate-700 tabular-nums">
                    {isRepayment
                      ? "Jama received"
                      : `Paid ${formatINR(txn.paidAmount)} · Udhaar ${formatINR(txn.creditAmount)}`}
                  </span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {formatINR(txn.total)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
