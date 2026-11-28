"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/calculator", label: "Calculator" },
  { href: "/khata", label: "Khata" },
  { href: "/analytics", label: "Analytics" },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur safe-pb"
    >
      <div className="grid grid-cols-3">
        {TABS.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex min-h-12 items-center justify-center text-sm font-semibold transition-colors ${
                active
                  ? "text-teal-700 border-t-2 border-teal-700 bg-teal-50/40"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
