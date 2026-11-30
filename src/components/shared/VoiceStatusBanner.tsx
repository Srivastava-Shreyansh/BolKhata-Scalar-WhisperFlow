"use client";

import { useEffect, useState } from "react";
import type { StatusMessage } from "@/lib/state/calculatorStore";

interface VoiceStatusBannerProps {
  statusMessage?: StatusMessage | null;
  usingCachedData?: boolean;
}

const STATUS_META: Record<
  StatusMessage["type"],
  { prefix: string; classes: string; role: "status" | "alert" }
> = {
  success: {
    prefix: "Saved",
    classes: "border-emerald-300 bg-emerald-50 text-emerald-950",
    role: "status",
  },
  warning: {
    prefix: "Check",
    classes: "border-amber-300 bg-amber-50 text-amber-950",
    role: "status",
  },
  error: {
    prefix: "Error",
    classes: "border-red-300 bg-red-50 text-red-950",
    role: "alert",
  },
  info: {
    prefix: "Info",
    classes: "border-teal-300 bg-teal-50 text-teal-950",
    role: "status",
  },
};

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

  const meta = statusMessage ? STATUS_META[statusMessage.type] : null;

  return (
    <div className="space-y-1.5">
      {(isOffline || usingCachedData) && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950"
        >
          <span aria-hidden="true" className="font-bold shrink-0">!</span>
          <span>
            {isOffline
              ? "Offline — showing last saved local data. New bills and payments cannot be saved until internet returns."
              : "Network slow or unavailable — showing cached data. New saves require connection."}
          </span>
        </div>
      )}

      {statusMessage && meta && (
        <div
          role={meta.role}
          className={`rounded-xl border px-3 py-2 text-xs font-medium ${meta.classes}`}
        >
          <span className="font-bold uppercase tracking-wide mr-1.5">{meta.prefix}:</span>
          <span>{statusMessage.text}</span>
        </div>
      )}
    </div>
  );
}
