import Link from "next/link";
import { BolKhataLogo } from "@/components/shared/BolKhataLogo";
import { HeroCounterStage } from "@/components/landing/HeroCounterStage";
import { Reveal } from "@/components/landing/Reveal";

const KEY_HIGHLIGHTS = [
  { value: "100%", label: "Deterministic Hinglish Parser" },
  { value: "0", label: "External AI / LLM API Keys" },
  { value: "14-day", label: "Seeded Demo Dataset" },
  { value: "PWA", label: "IndexedDB Read Cache" },
];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Speak naturally in Hinglish",
    description:
      "Dictate items, quantities, and mid-sentence corrections like \"nahi namak 15 kar do\". Unit rates are remembered automatically.",
  },
  {
    step: "2",
    title: "Resolve & settle in one tap",
    description:
      "Ambiguous prices flag amber for instant review. Settle the bill as Cash / UPI, Udhaar, or a Split payment.",
  },
  {
    step: "3",
    title: "Track Khata & ask Hisab",
    description:
      "Look up any customer's pending balance, record Jama repayments, and ask daily or monthly hisab by voice.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh w-full bg-[var(--bg-muted)]">
      <div className="mx-auto min-h-dvh w-full max-w-md bg-[var(--bg-surface)] shadow-sm flex flex-col">
        {/* Sticky Header matching AppHeader */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md px-4 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top,0px))]">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-xl pr-2"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-teal)] shadow-sm">
              <BolKhataLogo className="h-6 w-6" />
            </span>
            <span className="text-base font-bold tracking-tight text-[var(--text-primary)]">
              BolKhata
            </span>
          </Link>

          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent-teal)] px-4 text-xs font-bold text-white shadow-sm hover:bg-[var(--accent-teal-hover)] motion-safe:active:scale-95 transition"
          >
            Login
          </Link>
        </header>

        <main className="flex-1 flex flex-col">
          {/* Hero: Headline, Tagline, Primary CTA */}
          <section aria-labelledby="hero-heading" className="px-4 pt-8 pb-7 space-y-6">
            <div className="space-y-4">
              <h1
                id="hero-heading"
                className="text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-[1.12] text-balance"
              >
                Voice-first kirana calculator &amp; udhaar khata
              </h1>

              <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                Turn spoken Hindi &amp; Hinglish bills into live counter totals, instant udhaar
                entries, and daily hisab — with zero external AI APIs.
              </p>
            </div>

            <div className="space-y-2.5">
              <Link
                href="/login"
                className="flex w-full min-h-12 items-center justify-center rounded-xl bg-[var(--accent-amber-bright)] px-5 py-3 text-base font-bold text-slate-950 shadow-sm hover:bg-[var(--accent-amber-hover)] motion-safe:active:scale-[0.98] transition"
              >
                Continue as Demo Shop
              </Link>
              <Link
                href="/register"
                className="flex w-full min-h-12 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] motion-safe:active:scale-[0.98] transition"
              >
                Create a new shop
              </Link>
            </div>
          </section>

          {/* Interactive Voice Counter Preview */}
          <section
            aria-label="Interactive voice counter preview"
            className="border-y border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-7 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                Live Counter Demo
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Tap a scenario below to see how BolKhata parses speech, corrections, and udhaar.
              </p>
            </div>

            <HeroCounterStage />
          </section>

          {/* How It Works — 3 Clear Steps for Jury */}
          <section aria-labelledby="how-it-works-heading" className="px-4 py-8 space-y-6">
            <div className="space-y-2">
              <h2
                id="how-it-works-heading"
                className="text-xl font-bold tracking-tight text-[var(--text-primary)]"
              >
                How BolKhata works
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                One counter workflow replacing the calculator and paper khata.
              </p>
            </div>

            <Reveal className="space-y-4">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="flex items-start gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal)] text-xs font-bold text-white tabular-nums"
                  >
                    {item.step}
                  </span>
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </Reveal>
          </section>

          {/* Architecture Proof Strip */}
          <section
            aria-label="Architecture highlights"
            className="bg-[var(--bg-dark)] text-white px-4 py-7 space-y-4"
          >
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Built for reliability
            </h2>
            <Reveal className="grid grid-cols-2 gap-4">
              {KEY_HIGHLIGHTS.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-[var(--bg-dark-elevated)] bg-slate-950/60 p-3.5 space-y-1"
                >
                  <p className="font-mono text-2xl font-bold tracking-tight text-[var(--lcd-emerald)] tabular-nums">
                    {item.value}
                  </p>
                  <p className="text-xs font-medium text-slate-300 leading-snug">
                    {item.label}
                  </p>
                </div>
              ))}
            </Reveal>
          </section>
        </main>

        {/* Clean Footer CTA */}
        <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-6 space-y-4 safe-pb">
          <div className="space-y-1">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              Ready to test at the counter?
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Open Demo Shop for instant access with 14 days of seeded kirana data.
            </p>
          </div>
          <Link
            href="/login"
            className="flex w-full min-h-12 items-center justify-center rounded-xl bg-[var(--accent-teal)] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--accent-teal-hover)] motion-safe:active:scale-[0.98] transition"
          >
            Open Demo Shop
          </Link>
        </footer>
      </div>
    </div>
  );
}
