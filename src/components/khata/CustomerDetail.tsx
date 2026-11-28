"use client";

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
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          ← All Customers
        </button>
        <span className="text-xs text-slate-500">
          {customer.transactions.length} entries
        </span>
      </div>

      <div className="rounded-2xl bg-slate-900 p-4 text-white flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">Customer Khata</p>
          <h2 className="text-lg font-bold">{customer.name}</h2>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Pending Udhaar</p>
          <p
            className={`font-mono text-2xl font-bold ${
              customer.balance > 0 ? "text-amber-400" : "text-emerald-400"
            }`}
          >
            ₹{new Intl.NumberFormat("en-IN").format(customer.balance)}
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
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Transaction History
        </h3>
        {customer.transactions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-500">
            No transactions recorded yet.
          </p>
        ) : (
          customer.transactions.map((txn) => (
            <div
              key={txn.id}
              className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    txn.type === "REPAYMENT"
                      ? "bg-emerald-100 text-emerald-800"
                      : txn.creditAmount > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {txn.type === "REPAYMENT" ? "Jama / Repayment" : "Sale"}
                </span>
                <span className="text-slate-400">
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
                    <li key={`${txn.id}-${i}`} className="flex justify-between">
                      <span>
                        {item.displayName} ({item.quantity} {item.unit})
                      </span>
                      <span className="font-mono">₹{item.lineTotal}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-1.5 font-semibold">
                <span className="text-slate-600">
                  {txn.type === "REPAYMENT"
                    ? "Paid"
                    : `Paid ₹${txn.paidAmount} · Udhaar ₹${txn.creditAmount}`}
                </span>
                <span className="font-mono text-slate-900">₹{txn.total}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
