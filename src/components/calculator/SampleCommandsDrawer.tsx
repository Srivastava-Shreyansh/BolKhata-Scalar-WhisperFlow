"use client";

import { useState } from "react";

const SAMPLE_COMMANDS = [
  {
    label: "Multi-item + correction",
    phrase: "2 kilo chini 90, 1 tel 145, namak 20, nahi namak 15 kar do",
  },
  {
    label: "Explicit rate memory",
    phrase: "2 kilo chini 45 ka",
  },
  {
    label: "Full Cash / UPI",
    phrase: "cash mila",
  },
  {
    label: "Full Udhaar",
    phrase: "Ramesh ke udhaar mein daal do",
  },
  {
    label: "Partial split udhaar",
    phrase: "100 cash diya, baaki Sharma ji ke udhaar mein",
  },
  {
    label: "Customer repayment",
    phrase: "Sharma ji ne 200 jama kiye",
  },
  {
    label: "Hisab query",
    phrase: "aaj ka hisab batao",
  },
];

interface SampleCommandsDrawerProps {
  onSelectPhrase: (phrase: string) => void;
}

export function SampleCommandsDrawer({ onSelectPhrase }: SampleCommandsDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl bg-white/80">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-white hover:text-slate-900"
      >
        <span>Try sample commands</span>
        <span className="text-slate-500">{open ? "Hide" : "Show"}</span>
      </button>

      {open && (
        <div className="border-t border-slate-100 p-2 flex flex-wrap gap-2">
          {SAMPLE_COMMANDS.map((cmd) => (
            <button
              key={cmd.phrase}
              type="button"
              onClick={() => onSelectPhrase(cmd.phrase)}
              className="min-h-11 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 text-left text-xs font-medium text-teal-950 hover:bg-teal-100 motion-safe:active:scale-95"
            >
              <span className="block font-bold text-teal-800">{cmd.label}</span>
              <span className="block text-slate-700">&ldquo;{cmd.phrase}&rdquo;</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
