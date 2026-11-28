"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCalculatorStore } from "@/lib/state/calculatorStore";

interface SettingsModalProps {
  open: boolean;
  isDemoSeed: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, isDemoSeed, onClose }: SettingsModalProps) {
  const router = useRouter();
  const ttsEnabled = useCalculatorStore((s) => s.ttsEnabled);
  const setTtsEnabled = useCalculatorStore((s) => s.setTtsEnabled);
  const resetTape = useCalculatorStore((s) => s.resetTape);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!open) return null;

  async function handleResetDemo() {
    setResetting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setMessage(data.error ?? "Failed to reset demo data.");
        return;
      }
      resetTape();
      setMessage("Demo data restored to original 14-day state.");
      router.refresh();
    } catch {
      setMessage("Network error while resetting demo data.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-3"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h2 className="text-base font-bold text-slate-900">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Voice Confirmation (TTS)</p>
            <p className="text-xs text-slate-500">Speak Hinglish confirmation after saving</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={ttsEnabled}
            onClick={() => setTtsEnabled(!ttsEnabled)}
            className={`min-h-8 min-w-14 rounded-full px-2 text-xs font-bold transition ${
              ttsEnabled ? "bg-teal-700 text-white" : "bg-slate-200 text-slate-600"
            }`}
          >
            {ttsEnabled ? "ON" : "OFF"}
          </button>
        </div>

        {isDemoSeed && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">Demo Data</p>
              <p className="text-xs text-slate-600">
                Restore the original 14 days of kirana bills, rates, and customers.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resetting}
              className="w-full min-h-10 rounded-xl bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {resetting ? "Resetting Demo Data..." : "Reset Demo Data"}
            </button>
          </div>
        )}

        {message && (
          <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-900">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
