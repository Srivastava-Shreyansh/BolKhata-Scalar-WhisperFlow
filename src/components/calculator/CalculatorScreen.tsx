"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCalculatorStore } from "@/lib/state/calculatorStore";
import { useVoiceInput } from "@/lib/stt/useVoiceInput";
import { speakConfirmation } from "@/lib/tts/speak";
import type { RememberedRate } from "@/types/parser";
import { TotalDisplay } from "./TotalDisplay";
import { ReceiptTape } from "./ReceiptTape";
import { ConfirmChip } from "./ConfirmChip";
import { MicButton } from "./MicButton";
import { QuickActions } from "./QuickActions";
import { SampleCommandsDrawer } from "./SampleCommandsDrawer";

export function CalculatorScreen() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const {
    tapeRows,
    runningTotal,
    pendingSplit,
    statusMessage,
    ttsEnabled,
    processTranscript,
    resolveAmberRow,
    editRow,
    removeRow,
    setPendingSplit,
    setRateMemory,
    setStatusMessage,
    resetTape,
  } = useCalculatorStore();

  useEffect(() => {
    let active = true;
    fetch("/api/item-rates")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { itemRates?: RememberedRate[] } | null) => {
        if (!active || !data?.itemRates) return;
        const map: Record<string, RememberedRate> = {};
        for (const r of data.itemRates) {
          map[r.itemName.toLowerCase()] = r;
        }
        setRateMemory(map);
      })
      .catch(() => {
        // Offline / cache fallback handled in Module 7
      });
    return () => {
      active = false;
    };
  }, [setRateMemory]);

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
            ? `, naya balance ${new Intl.NumberFormat("en-IN").format(data.customerBalance)}`
            : "";
        const msg = `${amount} rupaye ${customerName} ke khate mein jama ho gaye${balText}.`;
        setStatusMessage({ type: "success", text: msg });
        speakConfirmation(msg, ttsEnabled);
      } catch {
        setStatusMessage({ type: "error", text: "Network error while saving repayment." });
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
          ? `, naya balance ${new Intl.NumberFormat("en-IN").format(data.customerBalance)}`
          : "";
      const msg =
        split.creditAmount > 0
          ? `${split.creditAmount} rupaye ${split.customerName} ke udhaar mein save ho gaye${balText}.`
          : `${split.paidAmount} rupaye ${split.mode} mein save ho gaye.`;

      resetTape();
      setStatusMessage({ type: "success", text: msg });
      speakConfirmation(msg, ttsEnabled);
    } catch {
      setStatusMessage({ type: "error", text: "Network error. Please try again." });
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

  function handleMarkPaid() {
    if (runningTotal <= 0) return;
    setPendingSplit({
      mode: "CASH",
      paidAmount: runningTotal,
      creditAmount: 0,
      customerName: "",
      needsCustomerPrompt: false,
    });
  }

  function handleMarkUdhaar() {
    if (runningTotal <= 0) return;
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

      <ReceiptTape
        rows={tapeRows}
        onResolveAmber={resolveAmberRow}
        onEdit={editRow}
        onRemove={removeRow}
      />

      {pendingSplit && (
        <ConfirmChip
          split={pendingSplit}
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
      )}

      <MicButton
        inputRef={voice.inputRef}
        text={voice.text}
        onTextChange={voice.setText}
        isListening={voice.isListening}
        speechSupported={voice.speechSupported}
        onMicTap={voice.focusForWisprFlow}
        onBrowserMicToggle={voice.toggleBrowserMic}
        onSubmit={() => voice.submitText()}
      />

      <QuickActions
        hasItems={activeRows.length > 0 && !saving}
        onConfirm={
          pendingSplit
            ? handleSaveSplit
            : () =>
                void persistSale({
                  mode: "CASH",
                  paidAmount: runningTotal,
                  creditAmount: 0,
                  customerName: "",
                })
        }
        onEditLast={handleEditLast}
        onMarkPaid={handleMarkPaid}
        onMarkUdhaar={handleMarkUdhaar}
      />

      <SampleCommandsDrawer onSelectPhrase={(phrase) => handleTranscript(phrase)} />
    </section>
  );
}
