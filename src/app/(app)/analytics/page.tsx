"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AnalyticsSummaryCards,
  HisabAnswer,
  TrendPoint,
} from "@/lib/analytics/summary";
import type { StatusMessage } from "@/lib/state/calculatorStore";
import { SummaryCards } from "@/components/analytics/SummaryCards";
import { TrendChart } from "@/components/analytics/TrendChart";
import { HisabVoiceQuery } from "@/components/analytics/HisabVoiceQuery";
import { VoiceStatusBanner } from "@/components/shared/VoiceStatusBanner";
import { CACHE_KEYS, readCache, writeCache } from "@/lib/state/indexedDbCache";
import { speakConfirmation } from "@/lib/tts/speak";
import { useCalculatorStore } from "@/lib/state/calculatorStore";

interface AnalyticsResponse {
  cards: AnalyticsSummaryCards;
  dailySeries: TrendPoint[];
  monthlySeries: TrendPoint[];
  hisab: HisabAnswer | null;
}

const EMPTY_CARDS: AnalyticsSummaryCards = {
  todaysSales: 0,
  paidCashUpi: 0,
  newUdhaar: 0,
  udhaarRecovered: 0,
  totalPendingUdhaar: 0,
};

export default function AnalyticsPage() {
  const ttsEnabled = useCalculatorStore((s) => s.ttsEnabled);
  const [data, setData] = useState<AnalyticsResponse>({
    cards: EMPTY_CARDS,
    dailySeries: [],
    monthlySeries: [],
    hisab: null,
  });
  const [usingCache, setUsingCache] = useState(false);
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);

  const loadAnalytics = useCallback(
    async (query?: string) => {
      if (query) setAsking(true);
      setStatusMessage(null);
      try {
        const url = query
          ? `/api/analytics?query=${encodeURIComponent(query)}`
          : "/api/analytics";
        const res = await fetch(url);
        if (!res.ok) throw new Error("fetch failed");
        const json = (await res.json()) as AnalyticsResponse;
        setData(json);
        setUsingCache(false);
        await writeCache(CACHE_KEYS.ANALYTICS, json);
        if (json.hisab?.answerText) {
          speakConfirmation(json.hisab.answerText, ttsEnabled);
        }
      } catch {
        const cached = await readCache<AnalyticsResponse>(CACHE_KEYS.ANALYTICS);
        if (cached) {
          setData(cached);
          setUsingCache(true);
          if (query) {
            setStatusMessage({
              type: "warning",
              text: "Offline — live hisab query requires internet; showing cached summary.",
            });
          }
        } else {
          setStatusMessage({
            type: "error",
            text: "Could not load analytics. Check your internet connection.",
          });
        }
      } finally {
        setLoading(false);
        setAsking(false);
      }
    },
    [ttsEnabled]
  );

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return (
    <section className="flex-1 p-3 bg-slate-100/70 space-y-3">
      <VoiceStatusBanner usingCachedData={usingCache} statusMessage={statusMessage} />

      <HisabVoiceQuery
        hisab={data.hisab}
        loading={asking}
        onAsk={(q) => void loadAnalytics(q)}
      />

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-600">Loading Analytics...</p>
      ) : (
        <>
          <SummaryCards
            cards={data.cards}
            highlighted={data.hisab?.highlightCards ?? []}
          />
          <TrendChart
            dailySeries={data.dailySeries}
            monthlySeries={data.monthlySeries}
          />
        </>
      )}
    </section>
  );
}
