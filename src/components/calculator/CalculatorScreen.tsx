"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useCalculatorStore } from "@/lib/state/calculatorStore";
import { useVoiceInput } from "@/lib/stt/useVoiceInput";
import { speakConfirmation } from "@/lib/tts/speak";
import { TotalDisplay } from "./TotalDisplay";
import { ReceiptTape } from "./ReceiptTape";
import { ConfirmChip } from "./ConfirmChip";
import { MicButton } from "./MicButton";
import { QuickActions } from "./QuickActions";
import { SampleCommandsDrawer } from "./SampleCommandsDrawer";

export function CalculatorScreen() {
  const router = useRouter();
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
    setStatusMessage,
    resetTape,
  } = useCalculatorStore();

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
          const msg = `${amt} rupaye ${cust} ke khate mein jama ho gaye.`;
          setStatusMessage({ type: "success", text: msg });
          speakConfirmation(msg, ttsEnabled);
        } else {
          setStatusMessage({
            type: "warning",
            text: "Customer ka naam aur jama rashi bolein.",
          });
        }
      }
    },
    [processTranscript, router, setStatusMessage, ttsEnabled]
  );

  const voice = useVoiceInput(handleTranscript);

  const activeRows = tapeRows.filter((r) => r.status !== "corrected" && r.status !== "removed");
  const amberCount = activeRows.filter((r) => r.status === "amber").length;

  function handleSaveSplit() {
    if (!pendingSplit) return;
    if (pendingSplit.creditAmount > 0 && !pendingSplit.customerName.trim()) {
      setStatusMessage({ type: "warning", text: "Kis customer ke udhaar mein daalna hai?" });
      return;
    }

    const msg =
      pendingSplit.creditAmount > 0
        ? `${pendingSplit.creditAmount} rupaye ${pendingSplit.customerName} ke udhaar mein save ho gaye.`
        : `${pendingSplit.paidAmount} rupaye ${pendingSplit.mode} mein save ho gaye.`;

    resetTape();
    setStatusMessage({ type: "success", text: msg });
    speakConfirmation(msg, ttsEnabled);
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
        hasItems={activeRows.length > 0}
        onConfirm={pendingSplit ? handleSaveSplit : handleMarkPaid}
        onEditLast={handleEditLast}
        onMarkPaid={handleMarkPaid}
        onMarkUdhaar={handleMarkUdhaar}
      />

      <SampleCommandsDrawer onSelectPhrase={(phrase) => handleTranscript(phrase)} />
    </section>
  );
}
