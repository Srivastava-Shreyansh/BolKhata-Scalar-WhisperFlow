"use client";

import { useEffect, useState } from "react";
import type { StatusMessage } from "@/lib/state/calculatorStore";

interface VoiceStatusBannerProps {
  statusMessage?: StatusMessage | null;
  usingCachedData?: boolean;
}

export function VoiceStatusBanner({
  statusMessage,
  usingCachedData = false,
}: VoiceStatusBannerProps) {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncOnline = () => setIsOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  if (!isOffline && !usingCachedData && !statusMessage) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      {(isOffline || usingCachedData) && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-900"
        >
          {isOffline
            ? "Offline mode — showing last saved local data."
            : "Network slow — showing cached data."}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className={`rounded-xl border px-3 py-2 text-xs font-medium ${
            statusMessage.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : statusMessage.type === "warning"
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : statusMessage.type === "error"
                  ? "border-red-300 bg-red-50 text-red-900"
                  : "border-teal-200 bg-teal-50 text-teal-900"
          }`}
        >
          {statusMessage.text}
        </div>
      )}
    </div>
  );
}
