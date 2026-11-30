"use client";

import { useState, type FormEvent } from "react";
import { formatINR } from "@/lib/format/currency";

interface RepaymentFormProps {
  customerId: string;
  customerName: string;
  currentBalance: number;
  onSuccess: (newBalance: number, amount: number) => void;
}

export function RepaymentForm({
  customerId,
  customerName,
  currentBalance,
  onSuccess,
}: RepaymentFormProps) {
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitAmount(val: number) {
    if (!Number.isFinite(val) || val <= 0) {
      setError("Enter a valid repayment amount greater than ₹0.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/customers/${customerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: val }),
      });
      const data = (await res.json()) as { customer?: { balance: number }; error?: string };
      if (!res.ok || !data.customer) {
        setError(data.error ?? "Failed to record repayment.");
        return;
      }
      setAmount("");
      onSuccess(data.customer.balance, val);
    } catch {
      setError("Not saved — internet connection required to record repayment.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitAmount(Number(amount));
  }

  const quickChips = [100, 200, 500].filter((c) => c <= currentBalance || currentBalance === 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
          Record Jama / Repayment
        </h3>
        {currentBalance > 0 && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitAmount(currentBalance)}
            className="min-h-11 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100 tabular-nums disabled:opacity-50"
          >
            Clear Full {formatINR(currentBalance)}
          </button>
        )}
      </div>

      {quickChips.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {quickChips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={submitting}
              onClick={() => void submitAmount(chip)}
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 tabular-nums disabled:opacity-50"
            >
              + {formatINR(chip)}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="number"
          min="1"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={`${customerName} ne kitna jama kiya?`}
          aria-label={`Repayment amount from ${customerName} in rupees`}
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={submitting || !amount}
          className="min-h-12 shrink-0 rounded-xl bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 motion-safe:active:scale-95 disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Jama"}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
        >
          <span className="font-bold">Error: </span>
          {error}
        </p>
      )}
    </div>
  );
}
