"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";

export type RangeView = "today" | "week" | "month" | "date";

const TABS: [Exclude<RangeView, "date">, string, string][] = [
  ["today", "היום", "/today"],
  ["week", "שבוע", "/progress?r=week"],
  ["month", "חודש", "/progress?r=month"],
];

/**
 * The switch at the top of the one main page: today (the full day), a week, a month, or any
 * past date. The other views show only weight, calories and protein.
 */
export function RangeNav({ active, today, date }: { active: RangeView; today: string; date?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const tab = "flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg px-3 text-sm font-medium transition-colors";
  const on = "bg-night text-white";
  const off = "text-ink-muted hover:text-ink";
  return (
    <nav aria-label="תצוגה" className="flex rounded-xl bg-surface p-1 shadow-[var(--shadow-card)] ring-1 ring-ink/[0.04]">
      {TABS.map(([k, label, href]) => (
        <Link key={k} href={href} scroll={false} aria-current={active === k ? "page" : undefined} className={`${tab} ${active === k ? on : off}`}>
          {label}
        </Link>
      ))}
      <label className={`relative ${tab} cursor-pointer ${active === "date" ? on : off}`}>
        <CalendarDays aria-hidden="true" className="size-4" />
        תאריך
        <input
          ref={input}
          type="date"
          aria-label="בחירת תאריך"
          max={today}
          value={date ?? today}
          onClick={() => input.current?.showPicker?.()}
          onChange={(e) => {
            const d = e.target.value;
            if (!d) return;
            router.push(d >= today ? "/today" : `/progress?r=day&d=${d}`, { scroll: false });
          }}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </nav>
  );
}
