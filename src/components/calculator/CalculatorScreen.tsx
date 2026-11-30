"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCalculatorStore } from "@/lib/state/calculatorStore";
import { useVoiceInput } from "@/lib/stt/useVoiceInput";
import { speakConfirmation } from "@/lib/tts/speak";
import { CACHE_KEYS, readCache, writeCache } from "@/lib/state/indexedDbCache";
import { VoiceStatusBanner } from "@/components/shared/VoiceStatusBanner";
import { formatINR } from "@/lib/format/currency";
import type { ParsedLineItem, RememberedRate } from "@/types/parser";
import { TotalDisplay } from "./TotalDisplay";
import { ReceiptTape } from "./ReceiptTape";
import { ConfirmChip } from "./ConfirmChip";
import { MicButton } from "./MicButton";
import { QuickActions } from "./QuickActions";
import { SampleCommandsDrawer } from "./SampleCommandsDrawer";

export function CalculatorScreen() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [usingCache, setUsingCache] = useState(false);
  const {
    tapeRows,
    runningTotal,
    rateMemory,
    pendingSplit,
    statusMessage,
    ttsEnabled,
    processTranscript,
    resolveAmberRow,
    editRow,
    removeRow,
    deleteRow,
    setPendingSplit,
    setRateMemory,
    setStatusMessage,
    resetTape,
  } = useCalculatorStore();

  // Hydrate cached tape & rate memory immediately, then refresh rates from API
  useEffect(() => {
    let active = true;

    async function hydrate() {
      const [cachedTape, cachedRates] = await Promise.all([
        readCache<{ tapeRows: ParsedLineItem[]; runningTotal: number }>(CACHE_KEYS.TAPE),
        readCache<Record<string, RememberedRate>>(CACHE_KEYS.RATE_MEMORY),
      ]);

      if (!active) return;
      if (cachedRates && Object.keys(cachedRates).length > 0) {
        setRateMemory(cachedRates);
      }
      if (cachedTape && cachedTape.tapeRows.length > 0 && useCalculatorStore.getState().tapeRows.length === 0) {
        useCalculatorStore.setState({
          tapeRows: cachedTape.tapeRows,
          runningTotal: cachedTape.runningTotal,
        });
      }

      try {
        const res = await fetch("/api/item-rates");
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as { itemRates?: RememberedRate[] };
        if (!active || !data.itemRates) return;
        const map: Record<string, RememberedRate> = {};
        for (const r of data.itemRates) {
          map[r.itemName.toLowerCase()] = r;
        }
        setRateMemory(map);
        setUsingCache(false);
        await writeCache(CACHE_KEYS.RATE_MEMORY, map);
      } catch {
        if (active) setUsingCache(true);
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [setRateMemory]);

  // Persist live tape & rateMemory to IndexedDB cache
  useEffect(() => {
    void writeCache(CACHE_KEYS.TAPE, { tapeRows, runningTotal });
  }, [tapeRows, runningTotal]);

  useEffect(() => {
    if (Object.keys(rateMemory).length > 0) {
      void writeCache(CACHE_KEYS.RATE_MEMORY, rateMemory);
    }
  }, [rateMemory]);

  const handleVoiceRepayment = useCallback(
    async (customerName: string, amount: number) => {
      setSaving(true);
      try {
        const res = await fetch("/api/transactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "REPAYMENT",
            items: [],
            total: amount,
            paidAmount: amount,
            creditAmount: 0,
            customerName,
          }),
        });
        const data = (await res.json()) as { customerBalance?: number | null; error?: string };
        if (!res.ok) {
          setStatusMessage({ type: "error", text: data.error ?? "Repayment save nahi hua." });
          return;
        }
        const balText =
          typeof data.customerBalance === "number"
            ? `, naya balance ${formatINR(data.customerBalance)}`
            : "";
        const msg = `${formatINR(amount)} ${customerName} ke khate mein jama ho gaye${balText}.`;
        setStatusMessage({ type: "success", text: msg });
        speakConfirmation(msg, ttsEnabled);
      } catch {
        setStatusMessage({
          type: "error",
          text: "Not saved — internet connection required to save repayments.",
        });
      } finally {
        setSaving(false);
      }
    },
    [setStatusMessage, ttsEnabled]
  );

  const handleTranscript = useCallback(
    (phrase: string) => {
      const res = processTranscript(phrase);

      if (res.intent === "hisab-query") {
        setStatusMessage({
          type: "info",
          text: `Hisab query: "${res.hisabQuery?.rawQuery ?? phrase}"`,
        });
        router.push("/analytics");
        return;
      }

      if (res.intent === "repayment" && res.repayment) {
        const cust = res.repayment.customerName;
        const amt = res.repayment.amount;
        if (cust && amt) {
          void handleVoiceRepayment(cust, amt);
        } else {
          setStatusMessage({
            type: "warning",
            text: "Customer ka naam aur jama rashi bolein.",
          });
        }
      }
    },
    [handleVoiceRepayment, processTranscript, router, setStatusMessage]
  );

  const voice = useVoiceInput(handleTranscript);

  const activeRows = tapeRows.filter((r) => r.status !== "corrected" && r.status !== "removed");
  const amberCount = activeRows.filter((r) => r.status === "amber").length;

  async function persistSale(split: {
    mode: "CASH" | "UPI";
    paidAmount: number;
    creditAmount: number;
    customerName: string;
  }) {
    if (saving || activeRows.length === 0) return;
    if (amberCount > 0) {
      setStatusMessage({
        type: "warning",
        text: `Pehle ${amberCount} amber ${amberCount === 1 ? "item" : "items"} ka rate confirm karein.`,
      });
      return;
    }
    if (split.creditAmount > 0 && !split.customerName.trim()) {
      setStatusMessage({ type: "warning", text: "Kis customer ke udhaar mein daalna hai?" });
      return;
    }

    setSaving(true);
    try {
      const rateUpdates = activeRows
        .filter((r) => r.status === "confirmed" && r.unitRate > 0)
        .map((r) => ({
          itemName: r.itemName,
          lastRate: r.unitRate,
          unit: r.unit,
        }));

      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "SALE",
          items: activeRows.map((r) => ({
            itemName: r.itemName,
            displayName: r.displayName,
            quantity: r.quantity,
            unit: r.unit,
            unitRate: r.unitRate,
            lineTotal: r.lineTotal,
          })),
          total: runningTotal,
          paidAmount: split.paidAmount,
          creditAmount: split.creditAmount,
          customerName: split.customerName.trim() || undefined,
          rateUpdates,
        }),
      });

      const data = (await res.json()) as { customerBalance?: number | null; error?: string };
      if (!res.ok) {
        setStatusMessage({ type: "error", text: data.error ?? "Bill save nahi hua." });
        return;
      }

      const balText =
        typeof data.customerBalance === "number"
          ? `, naya balance ${formatINR(data.customerBalance)}`
          : "";
      const msg =
        split.creditAmount > 0
          ? `${formatINR(split.creditAmount)} ${split.customerName} ke udhaar mein save ho gaye${balText}.`
          : `${formatINR(split.paidAmount)} ${split.mode} mein save ho gaye.`;

      resetTape();
      void writeCache(CACHE_KEYS.TAPE, { tapeRows: [], runningTotal: 0 });
      setStatusMessage({ type: "success", text: msg });
      speakConfirmation(msg, ttsEnabled);
    } catch {
      setStatusMessage({
        type: "error",
        text: "Not saved — internet connection required to save bills. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  function handleSaveSplit() {
    if (!pendingSplit) return;
    void persistSale(pendingSplit);
  }

  function handleEditLast() {
    const lastActive = [...activeRows].pop();
    if (lastActive) removeRow(lastActive.id);
  }

  function handleMarkUdhaar() {
    if (runningTotal <= 0) return;
    if (amberCount > 0) {
      setStatusMessage({
        type: "warning",
        text: `Pehle ${amberCount} amber ${amberCount === 1 ? "item" : "items"} ka rate confirm karein.`,
      });
      return;
    }
    setPendingSplit({
      mode: "CASH",
      paidAmount: 0,
      creditAmount: runningTotal,
      customerName: "",
      needsCustomerPrompt: true,
    });
  }

  return (
    <section className="flex-1 flex flex-col gap-3 p-3 bg-slate-100/70">
      <TotalDisplay
        total={runningTotal}
        activeCount={activeRows.length}
        amberCount={amberCount}
      />

      <VoiceStatusBanner statusMessage={statusMessage} usingCachedData={usingCache} />

      <ReceiptTape
        rows={tapeRows}
        onResolveAmber={resolveAmberRow}
        onEdit={editRow}
        onDelete={deleteRow}
      />

      {pendingSplit ? (
        <ConfirmChip
          split={pendingSplit}
          saving={saving}
          onUpdateCustomer={(name) =>
            setPendingSplit({
              ...pendingSplit,
              customerName: name,
              needsCustomerPrompt: name.trim() === "",
            })
          }
          onSave={handleSaveSplit}
          onCancel={() => setPendingSplit(null)}
        />
      ) : (
        <QuickActions
          hasItems={activeRows.length > 0}
          saving={saving}
          onPaid={() =>
            void persistSale({
              mode: "CASH",
              paidAmount: runningTotal,
              creditAmount: 0,
              customerName: "",
            })
          }
          onUdhaar={handleMarkUdhaar}
          onUndo={handleEditLast}
        />
      )}

      <MicButton
        inputRef={voice.inputRef}
        text={voice.text}
        onTextChange={voice.setText}
        isReadyToSpeak={voice.isReadyToSpeak}
        isListening={voice.isListening}
        speechSupported={voice.speechSupported}
        onMicTap={voice.toggleWisprMode}
        onBrowserMicToggle={voice.toggleBrowserMic}
        onSubmit={() => voice.submitText()}
      />

      <SampleCommandsDrawer onSelectPhrase={(phrase) => handleTranscript(phrase)} />
    </section>
  );
}
