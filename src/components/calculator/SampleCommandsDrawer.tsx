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
    <div className="rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        <span>Sample Hinglish Commands (No Mic Needed)</span>
        <span className="text-slate-400">{open ? "Hide" : "Show"}</span>
      </button>

      {open && (
        <div className="border-t border-slate-100 p-2 flex flex-wrap gap-1.5">
          {SAMPLE_COMMANDS.map((cmd) => (
            <button
              key={cmd.phrase}
              type="button"
              onClick={() => onSelectPhrase(cmd.phrase)}
              className="rounded-lg border border-teal-200 bg-teal-50/60 px-2.5 py-1.5 text-left text-[11px] font-medium text-teal-900 hover:bg-teal-100 active:scale-95"
            >
              <span className="block font-bold text-teal-700">{cmd.label}</span>
              <span className="block text-slate-600">&ldquo;{cmd.phrase}&rdquo;</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
