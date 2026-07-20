"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  {
    href: "/home",
    label: "Loggen",
    icon: (
      <svg viewBox="0 0 24 24" fill="none">
        <path
          d="M4 11.5 12 4l8 7.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: (
      <svg viewBox="0 0 24 24" fill="none">
        <rect x="4" y="12" width="4" height="8" rx="1" stroke="currentColor" strokeWidth="2" />
        <rect x="10" y="7" width="4" height="13" rx="1" stroke="currentColor" strokeWidth="2" />
        <rect x="16" y="3" width="4" height="17" rx="1" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    href: "/group",
    label: "Groep",
    icon: (
      <svg viewBox="0 0 24 24" fill="none">
        <circle cx="8" cy="9" r="3" stroke="currentColor" strokeWidth="2" />
        <circle cx="16" cy="9" r="3" stroke="currentColor" strokeWidth="2" />
        <path
          d="M2 20c0-3 2.5-5 6-5s6 2 6 5M10 20c0-3 2.5-5 6-5s6 2 6 5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    href: "/discover",
    label: "Ontdekken",
    icon: (
      <svg viewBox="0 0 24 24" fill="none">
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
        <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
];

export function TabBar() {
  const pathname = usePathname();
  return (
    <div
      className="fixed left-2.5 right-2.5 bottom-4 h-[68px] max-w-md mx-auto backdrop-blur-md rounded-3xl shadow-[0_12px_30px_rgba(30,42,32,0.18)] flex items-center justify-around z-40"
      style={{ background: "var(--bg-card-translucent)" }}
    >
      {TABS.map((tab) => {
        const active = pathname?.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-col items-center gap-0.5 ${
              active ? "text-leaf-dark" : "text-ink-soft"
            }`}
          >
            <span className="w-5 h-5">{tab.icon}</span>
            <span className="text-[0.6rem] font-semibold">{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
