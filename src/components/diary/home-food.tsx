import { Lightbulb, Utensils } from "lucide-react";
import Link from "next/link";

/**
 * The food on the home screen: what was eaten today and a meal idea. Adding is the floating
 * "+ הוספת מנה" button.
 * No menu: nothing appears here that the user did not add.
 */
export function HomeFood({ meals }: { meals: number }) {
  return (
    <section aria-labelledby="home-food" className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] ring-1 ring-ink/[0.04]">
      <Link href="/progress?r=day" className="flex items-center justify-between gap-2 rounded-lg">
        <h2 id="home-food" className="flex items-center gap-1.5 font-semibold">
          <Utensils aria-hidden="true" className="size-4" />
          יום האוכל שלי
        </h2>
        <span className="text-sm text-ink-muted">
          {meals ? (
            <>
              <span className="num font-semibold text-ink">{meals}</span> {meals === 1 ? "מנה" : "מנות"} ביומן
            </>
          ) : (
            "עדיין לא הוספת מנות להיום"
          )}
        </span>
      </Link>
      <Link
        href="/progress?r=day&open=idea"
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-field font-medium hover:bg-line/70 active:scale-[0.98]"
      >
        <Lightbulb aria-hidden="true" className="size-5 text-warning" />
        תן לי רעיון למנה
      </Link>
    </section>
  );
}
