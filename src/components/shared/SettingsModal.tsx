"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleResetDemo() {
    setResetting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Failed to reset demo data." });
        return;
      }
      resetTape();
      setFeedback({ type: "success", text: "Demo data restored to original 14-day state." });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error — demo data could not be reset. Check your connection.",
      });
    } finally {
      setResetting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-3"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h2 id="settings-modal-title" className="text-base font-bold text-slate-900">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">Voice Confirmation (TTS)</p>
            <p className="text-xs text-slate-600">Speak Hinglish confirmation after saving</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={ttsEnabled}
            aria-label="Voice Confirmation (TTS)"
            onClick={() => setTtsEnabled(!ttsEnabled)}
            className={`inline-flex min-h-11 min-w-16 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${
              ttsEnabled
                ? "bg-teal-700 text-white"
                : "border border-slate-300 bg-slate-100 text-slate-700"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${ttsEnabled ? "bg-emerald-300" : "bg-slate-400"}`}
            />
            <span>{ttsEnabled ? "ON" : "OFF"}</span>
          </button>
        </div>

        {isDemoSeed && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 space-y-2.5">
            <div>
              <p className="text-sm font-semibold text-slate-900">Demo Data</p>
              <p className="text-xs text-slate-700">
                Restore the original 14 days of kirana bills, rates, and customers. This clears new demo entries.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={resetting}
              className="w-full min-h-12 rounded-xl bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {resetting ? "Resetting Demo Data..." : "Reset Demo Data"}
            </button>
          </div>
        )}

        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`rounded-xl border px-3 py-2.5 text-xs font-medium ${
              feedback.type === "error"
                ? "border-red-300 bg-red-50 text-red-900"
                : "border-emerald-300 bg-emerald-50 text-emerald-900"
            }`}
          >
            <span className="font-bold">{feedback.type === "error" ? "Error: " : "Done: "}</span>
            {feedback.text}
          </div>
        )}
      </div>
    </div>
  );
}
