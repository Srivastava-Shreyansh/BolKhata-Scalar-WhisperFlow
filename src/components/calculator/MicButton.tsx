"use client";

import type { FormEvent, RefObject } from "react";

interface MicButtonProps {
  inputRef: RefObject<HTMLInputElement | null>;
  text: string;
  onTextChange: (val: string) => void;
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

  return (
    <div className="space-y-2.5">
      {/* Dominant center push-to-talk / Wispr Flow focus button */}
      <div className="flex flex-col items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={onMicTap}
          aria-pressed={isListening}
          className={`relative flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition motion-safe:active:scale-95 ${
            isListening
              ? "bg-amber-500 text-slate-950 ring-4 ring-amber-300 motion-safe:animate-pulse"
              : "bg-teal-700 text-white hover:bg-teal-800 ring-4 ring-teal-100"
          }`}
          aria-label="Dictate with Wispr Flow or Mic"
        >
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
        </button>
        {isListening && (
          <p className="text-xs font-semibold text-amber-900" aria-live="polite">
            Listening... speak now
          </p>
        )}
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
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500"
        />
        {speechSupported && (
          <button
            type="button"
            onClick={onBrowserMicToggle}
            aria-pressed={isListening}
            title="Browser Mic Fallback"
            className={`min-h-11 shrink-0 rounded-xl border px-3 text-xs font-semibold transition ${
              isListening
                ? "border-amber-500 bg-amber-100 text-amber-950"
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
