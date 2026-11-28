"use client";

import { useState, type FormEvent } from "react";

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
      setError("Enter a valid repayment amount.");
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
      setError("Network error while saving repayment.");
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
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
          Record Jama / Repayment
        </h3>
        {currentBalance > 0 && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitAmount(currentBalance)}
            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            Clear Full ₹{currentBalance}
          </button>
        )}
      </div>

      {quickChips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {quickChips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={submitting}
              onClick={() => void submitAmount(chip)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              + ₹{chip}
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
          className="min-h-10 flex-1 rounded-xl border border-slate-300 px-3 text-sm font-mono focus:border-teal-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting || !amount}
          className="min-h-10 rounded-xl bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Jama"}
        </button>
      </form>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
