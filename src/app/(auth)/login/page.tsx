"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BolKhataLogo } from "@/components/shared/BolKhataLogo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<"demo" | "login" | null>(null);

  async function handleDemoLogin() {
    setError(null);
    setLoading("demo");
    try {
      const res = await fetch("/api/auth/demo-login", { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Demo login failed.");
        return;
      }
      router.replace("/calculator");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading("login");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Sign in failed.");
        return;
      }
      router.replace("/calculator");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <section className="flex-1 flex flex-col justify-center p-6 bg-slate-50">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-xl font-bold text-white shadow-sm">
          <BolKhataLogo className="h-12 w-12" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">BolKhata</h1>
        <p className="mt-1 text-sm text-slate-600">
          Voice-first kirana calculator &amp; udhaar khata
        </p>
      </div>

      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={loading !== null}
        className="w-full min-h-12 rounded-xl bg-amber-500 px-4 py-3 text-base font-bold text-slate-950 shadow-sm hover:bg-amber-400 motion-safe:active:scale-[0.99] transition disabled:opacity-60"
      >
        {loading === "demo" ? "Opening Demo Shop..." : "Continue as Demo Shop"}
      </button>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium text-slate-500">OR SIGN IN</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900"
          >
            <span className="font-bold">Error: </span>
            {error}
          </div>
        )}

        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="shop@example.com"
            className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-semibold text-slate-700 mb-1">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading !== null}
          className="w-full min-h-11 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {loading === "login" ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        New kirana store?{" "}
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center font-semibold text-teal-800 hover:underline"
        >
          Create a new shop
        </Link>
      </p>
    </section>
  );
}
