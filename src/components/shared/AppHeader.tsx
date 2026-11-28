"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SettingsModal } from "./SettingsModal";

interface AppHeaderProps {
  shopName: string;
  isDemoSeed: boolean;
}

export function AppHeader({ shopName, isDemoSeed }: AppHeaderProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-xs font-bold text-white">
            BK
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{shopName}</p>
          </div>
          {isDemoSeed && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
              DEMO
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="min-h-9 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="min-h-9 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </header>

      <SettingsModal
        open={settingsOpen}
        isDemoSeed={isDemoSeed}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}
