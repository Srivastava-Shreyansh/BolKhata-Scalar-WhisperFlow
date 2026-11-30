"use client";

import type { FormEvent, RefObject } from "react";

interface MicButtonProps {
  inputRef: RefObject<HTMLInputElement | null>;
  text: string;
  onTextChange: (val: string) => void;
  isReadyToSpeak: boolean;
  isListening: boolean;
  speechSupported: boolean;
  onMicTap: () => void;
  onBrowserMicToggle: () => void;
  onSubmit: () => void;
}

export function MicButton({
  inputRef,
  text,
  onTextChange,
  isReadyToSpeak,
  isListening,
  speechSupported,
  onMicTap,
  onBrowserMicToggle,
  onSubmit,
}: MicButtonProps) {
  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }

  const active = isReadyToSpeak || isListening;

  return (
    <div className="space-y-2.5">
      {/* Dominant center push-to-talk / Cancel toggle button */}
      <div className="flex flex-col items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={onMicTap}
          aria-pressed={active}
          className={`relative flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition motion-safe:active:scale-95 ${
            active
              ? "bg-red-600 text-white ring-4 ring-red-200 motion-safe:animate-pulse"
              : "bg-teal-700 text-white hover:bg-teal-800 ring-4 ring-teal-100"
          }`}
          aria-label={active ? "Cancel dictation" : "Speak with Wispr Flow"}
        >
          {active ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              className="h-8 w-8"
            >
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              className="h-9 w-9"
            >
              <rect x="9" y="2" width="6" height="12" rx="3" />
              <path d="M5 10a7 7 0 0 0 14 0" strokeLinecap="round" />
              <path d="M12 17v5M8 22h8" strokeLinecap="round" />
            </svg>
          )}
        </button>

        {isListening ? (
          <p className="text-xs font-semibold text-amber-900" aria-live="polite">
            Listening... speak now
          </p>
        ) : isReadyToSpeak ? (
          <p className="text-[11px] font-medium text-teal-800" aria-live="polite">
            Ready — press Wispr Flow hotkey &amp; speak (auto-adds)
          </p>
        ) : null}
      </div>

      {/* Wispr Flow / Text Dictation Input Bar */}
      <form onSubmit={handleFormSubmit} className="flex items-center gap-1.5">
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          placeholder="Wispr Flow se bolein ya type karein..."
          aria-label="Voice or Wispr Flow transcript input"
          className={`min-h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none ${
            isReadyToSpeak ? "border-teal-600 ring-2 ring-teal-100" : "border-slate-300 focus:border-teal-600"
          }`}
        />
        {speechSupported && (
          <button
            type="button"
            onClick={onBrowserMicToggle}
            aria-pressed={isListening}
            title="Browser Mic Fallback"
            className={`min-h-11 shrink-0 rounded-xl border px-3 text-xs font-semibold transition ${
              isListening
                ? "border-red-400 bg-red-50 text-red-700"
                : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100"
            }`}
          >
            {isListening ? "Stop" : "WebMic"}
          </button>
        )}
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 motion-safe:active:scale-95"
        >
          Add
        </button>
      </form>
    </div>
  );
}
