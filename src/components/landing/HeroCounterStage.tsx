"use client";

import { useEffect, useMemo, useState } from "react";
import { formatNumberIN } from "@/lib/format/currency";

interface TapeRow {
  id: string;
  name: string;
  qty: string;
  amount: number;
  status: "active" | "corrected" | "udhaar" | "paid";
  badge?: string;
}

interface HeroScenario {
  id: string;
  label: string;
  phrase: string;
  settlementText: string;
  settlementTone: "teal" | "amber" | "emerald";
  rows: TapeRow[];
  total: number;
  activeCount: number;
  khataNote: string;
}

const SCENARIOS: HeroScenario[] = [
  {
    id: "correction",
    label: "Correction",
    phrase: "2 kilo chini 90, 1 tel 145, namak 20, nahi namak 15 kar do",
    settlementText: "Ramesh ke udhaar mein daal do",
    settlementTone: "amber",
    total: 250,
    activeCount: 3,
    khataNote: "Ramesh · Pending +₹250",
    rows: [
      { id: "c1", name: "Chini", qty: "2 kg", amount: 90, status: "active", badge: "Rate remembered" },
      { id: "c2", name: "Tel", qty: "1 unit", amount: 145, status: "active" },
      { id: "c3", name: "Namak", qty: "1 unit", amount: 20, status: "corrected", badge: "Corrected" },
      { id: "c4", name: "Namak", qty: "1 unit", amount: 15, status: "active" },
    ],
  },
  {
    id: "split",
    label: "Split Udhaar",
    phrase: "100 cash diya, baaki Sharma ji ke udhaar mein",
    settlementText: "₹100 Paid (Cash) · ₹150 Udhaar",
    settlementTone: "teal",
    total: 250,
    activeCount: 2,
    khataNote: "Sharma ji · Pending +₹150",
    rows: [
      { id: "s1", name: "Paid (Cash)", qty: "Counter", amount: 100, status: "paid", badge: "Cash / UPI" },
      { id: "s2", name: "Sharma ji", qty: "Udhaar", amount: 150, status: "udhaar", badge: "Pending" },
    ],
  },
  {
    id: "repay",
    label: "Jama",
    phrase: "Sharma ji ne 200 jama kiye",
    settlementText: "Udhaar Recovered · ₹200",
    settlementTone: "emerald",
    total: 200,
    activeCount: 1,
    khataNote: "Sharma ji · Balance -₹200",
    rows: [
      { id: "r1", name: "Sharma ji", qty: "Repayment", amount: 200, status: "paid", badge: "Settled" },
    ],
  },
];

const WAVE_HEIGHTS = [14, 24, 32, 18, 28, 36, 20, 30, 16, 26, 22, 12];

export function HeroCounterStage() {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [displayTotal, setDisplayTotal] = useState(SCENARIOS[0].total);
  const [reducedMotion, setReducedMotion] = useState(false);

  const scenario = SCENARIOS[scenarioIndex];

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Type out the Hinglish command smoothly when scenario changes
  useEffect(() => {
    if (reducedMotion) {
      setTypedLen(scenario.phrase.length);
      setDisplayTotal(scenario.total);
      return;
    }

    setTypedLen(0);
    const totalChars = scenario.phrase.length;
    let current = 0;

    const timer = window.setInterval(() => {
      current += 2;
      if (current >= totalChars) {
        setTypedLen(totalChars);
        window.clearInterval(timer);
      } else {
        setTypedLen(current);
      }
    }, 28);

    return () => window.clearInterval(timer);
  }, [scenario, reducedMotion]);

  // Smooth number tick-up for the dark LCD Counter Total
  useEffect(() => {
    if (reducedMotion) {
      setDisplayTotal(scenario.total);
      return;
    }

    const start = 0;
    const target = scenario.total;
    const duration = 680;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Exponential ease-out
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplayTotal(Math.round(start + (target - start) * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [scenario, reducedMotion]);

  const progress = scenario.phrase.length > 0 ? typedLen / scenario.phrase.length : 1;

  const visibleRows = useMemo(() => {
    if (reducedMotion || progress >= 0.92) return scenario.rows;
    const count = Math.max(1, Math.ceil(progress * scenario.rows.length));
    return scenario.rows.slice(0, count);
  }, [scenario.rows, progress, reducedMotion]);

  const isSpeaking = typedLen < scenario.phrase.length && !reducedMotion;

  return (
    <div className="relative rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-sm">
      {/* Scenario switcher tabs */}
      <div className="mb-3.5 grid grid-cols-3 gap-1.5" role="tablist" aria-label="Voice counter scenarios">
        {SCENARIOS.map((item, idx) => {
          const active = idx === scenarioIndex;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setScenarioIndex(idx)}
              className={`min-h-11 rounded-xl px-2 py-2 text-xs font-semibold transition motion-safe:active:scale-95 ${
                active
                  ? "bg-[var(--accent-teal)] text-white shadow-sm"
                  : "bg-[var(--bg-muted)] text-[var(--text-secondary)] hover:bg-slate-200/80 hover:text-[var(--text-primary)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Voice Pulse + Live Waveform + Hinglish Transcript */}
      <div className="mb-3.5 flex items-center gap-3 rounded-2xl border border-[var(--accent-teal-border)] bg-[var(--accent-teal-soft)] p-3">
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal)] text-white shadow-sm">
          {!reducedMotion && (
            <span
              aria-hidden="true"
              className="bk-pulse-ring absolute inset-0 rounded-full border-2 border-[var(--accent-teal)]"
            />
          )}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            className="h-5 w-5"
          >
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" strokeLinecap="round" />
            <path d="M12 17v5M8 22h8" strokeLinecap="round" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              {isSpeaking ? "Listening... speak now" : "Voice command parsed"}
            </span>
            <div className="flex h-5 items-center gap-0.5" aria-hidden="true">
              {WAVE_HEIGHTS.map((h, i) => (
                <span
                  key={i}
                  style={{
                    height: `${Math.round(h * 0.52)}px`,
                    animationDelay: `${i * 75}ms`,
                    animationPlayState: isSpeaking ? "running" : "paused",
                  }}
                  className="bk-wave-bar w-0.5 rounded-full bg-[var(--accent-teal)]"
                />
              ))}
            </div>
          </div>
          <p className="min-h-[2.5rem] text-sm font-medium leading-snug text-[var(--text-primary)]">
            &ldquo;{scenario.phrase.slice(0, typedLen)}
            {isSpeaking && (
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-[var(--accent-teal)] animate-pulse"
              />
            )}
            &rdquo;
          </p>
        </div>
      </div>

      {/* Dark LCD Counter Total — exact TotalDisplay aesthetic */}
      <div className="mb-3.5 flex items-center justify-between gap-3 rounded-2xl border border-[var(--bg-dark-elevated)] bg-[var(--bg-dark)] px-4 py-3.5 text-white shadow-inner">
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Counter Total
          </span>
          <span className="text-xs font-medium text-slate-400 tabular-nums">
            {scenario.activeCount} {scenario.activeCount === 1 ? "item" : "items"}
          </span>
        </div>
        <div className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-[var(--lcd-emerald)] tabular-nums">
          <span className="text-2xl sm:text-3xl text-[var(--lcd-emerald-dim)]" aria-hidden="true">
            ₹{" "}
          </span>
          {formatNumberIN(displayTotal)}
        </div>
      </div>

      {/* Live-typing Receipt Tape */}
      <div className="space-y-2" aria-live="polite">
        {visibleRows.map((row) => {
          const isCorrected = row.status === "corrected";
          const isUdhaar = row.status === "udhaar";
          return (
            <div
              key={row.id}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm transition-all duration-300 ${
                isCorrected
                  ? "border-[var(--border-subtle)] bg-slate-100/80 opacity-75"
                  : isUdhaar
                    ? "border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <span
                  className={`font-semibold text-[var(--text-primary)] ${
                    isCorrected ? "line-through" : ""
                  }`}
                >
                  {row.name}
                </span>
                <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {row.qty}
                </span>
                {row.badge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                      row.badge === "Corrected"
                        ? "bg-slate-200 uppercase text-slate-700"
                        : row.badge === "Pending"
                          ? "border border-[var(--accent-amber-border)] bg-[var(--accent-amber-tint)] text-amber-900"
                          : row.badge === "Settled" || row.badge === "Cash / UPI"
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border border-[var(--accent-teal-border)] bg-[var(--accent-teal-soft)] text-teal-800"
                    }`}
                  >
                    {row.badge}
                  </span>
                )}
              </div>
              <span
                className={`shrink-0 font-mono font-bold tabular-nums ${
                  isCorrected
                    ? "line-through text-[var(--text-muted)]"
                    : isUdhaar
                      ? "text-amber-900"
                      : "text-[var(--text-primary)]"
                }`}
              >
                ₹{formatNumberIN(row.amount)}
              </span>
            </div>
          );
        })}
      </div>

      {/* Khata Settlement Footer */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
        <span className="font-medium text-[var(--text-secondary)]">
          &ldquo;{scenario.settlementText}&rdquo;
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 font-bold ${
            scenario.settlementTone === "amber"
              ? "border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] text-amber-900"
              : scenario.settlementTone === "emerald"
                ? "border border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border border-[var(--accent-teal-border)] bg-[var(--accent-teal-soft)] text-teal-900"
          }`}
        >
          {scenario.khataNote}
        </span>
      </div>
    </div>
  );
}
