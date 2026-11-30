"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/calculator", label: "Calculator", kind: "calculator" as const },
  { href: "/khata", label: "Khata", kind: "khata" as const },
  { href: "/analytics", label: "Analytics", kind: "analytics" as const },
];

function TabIcon({ kind, active }: { kind: "calculator" | "khata" | "analytics"; active: boolean }) {
  if (kind === "calculator") {
    return active ? (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
        <path d="M6.5 2A2.5 2.5 0 0 0 4 4.5v15A2.5 2.5 0 0 0 6.5 22h11a2.5 2.5 0 0 0 2.5-2.5v-15A2.5 2.5 0 0 0 17.5 2h-11ZM8 5.5h8a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2ZM8 10.5h2a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2Zm6 0h2a1 1 0 1 1 0 2h-2a1 1 0 1 1 0-2ZM8 14.5h2a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2Zm6 0h2a1 1 0 1 1 0 2h-2a1 1 0 1 1 0-2Zm-6 4h8a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2Z" />
      </svg>
    ) : (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
        <rect x="4" y="2" width="16" height="20" rx="2.5" />
        <path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "khata") {
    return active ? (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
        <path d="M6.5 2A2.5 2.5 0 0 0 4 4.5v15A2.5 2.5 0 0 0 6.5 22H20a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1H6.5ZM8 6.5h8a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2Zm0 4h6a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2Zm-1.5 7.5H19v2H6.5a.5.5 0 0 1 0-1Z" />
      </svg>
    ) : (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        <path d="M8 7h8M8 11h6" strokeLinecap="round" />
      </svg>
    );
  }
  return active ? (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
      <path d="M3 3a1 1 0 0 1 1 1v16h16a1 1 0 1 1 0 2H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm4 9a1.5 1.5 0 0 1 3 0v5a1.5 1.5 0 0 1-3 0v-5Zm5-4a1.5 1.5 0 0 1 3 0v9a1.5 1.5 0 0 1-3 0V8Zm5-2a1.5 1.5 0 0 1 3 0v11a1.5 1.5 0 0 1-3 0V6Z" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
      <path d="M3 3v18h18" strokeLinecap="round" />
      <path d="M7 15v-3M12 15V8M17 15v-6" strokeLinecap="round" />
    </svg>
  );
}

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-0 z-20 border-t border-slate-200/80 bg-white/90 backdrop-blur-md safe-pb"
    >
      <div className="grid grid-cols-3">
        {TABS.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] transition-colors motion-safe:active:scale-95 ${
                active
                  ? "font-bold text-teal-700"
                  : "font-medium text-slate-600 hover:text-slate-900"
              }`}
            >
              <TabIcon kind={tab.kind} active={active} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
