"use client";

import { useState, type FormEvent } from "react";
import type { HisabAnswer } from "@/lib/analytics/summary";

const QUICK_HISAB = [
  "aaj ka hisab batao",
  "is mahine ka udhaar",
  "kal ka hisab",
];

interface HisabVoiceQueryProps {
  hisab: HisabAnswer | null;
  loading: boolean;
  onAsk: (query: string) => void;
}

export function HisabVoiceQuery({ hisab, loading, onAsk }: HisabVoiceQueryProps) {
  const [query, setQuery] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    onAsk(query.trim());
    setQuery("");
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5">
      <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
        Hisab Voice Query (Wispr Flow / Tap)
      </h2>

      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Ask e.g. "aaj ka hisab batao"...'
          className="min-h-10 flex-1 rounded-xl border border-slate-300 px-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="min-h-10 rounded-xl bg-teal-700 px-3.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {loading ? "..." : "Ask"}
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_HISAB.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => onAsk(phrase)}
            className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-900 hover:bg-teal-100"
          >
            &ldquo;{phrase}&rdquo;
          </button>
        ))}
      </div>

      {hisab && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-950"
        >
          {hisab.answerText}
        </div>
      )}
    </div>
  );
}
