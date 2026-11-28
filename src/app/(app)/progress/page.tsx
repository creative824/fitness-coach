import type { Metadata } from "next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DayBars } from "@/components/progress/day-bars";
import { FoodDay, type FoodDayProps } from "@/components/diary/food-day";
import { WeightCard } from "@/components/progress/weight-card";
import { Card } from "@/components/ui/card";
import { RangeNav } from "@/components/home/range-nav";
import { LoadingState } from "@/components/ui/states";
import { loadDayContext } from "@/lib/day/context";
import { requireUser } from "@/lib/data/user";
import { loadFoodDay, loadFoodRange } from "@/lib/food/data";
import { getDictionary } from "@/lib/i18n/he";
import { addDays, weekStartOf } from "@/lib/plan/week";
import { loadProgress } from "@/lib/progress/data";
import { localDay } from "@/lib/water/time";

const t = getDictionary();
const s = t.screens.progress;

export const metadata: Metadata = { title: s.title };

type Range = "day" | "week" | "month";
const monthName = new Intl.DateTimeFormat("he-IL", { month: "long", year: "numeric", timeZone: "UTC" });
const dayName = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "numeric", timeZone: "UTC" });
const fmt = (n: number) => Math.round(n).toLocaleString("he-IL");

export default function ProgressPage({ searchParams }: PageProps<"/progress">) {
  return (
    <Suspense fallback={<LoadingState label={t.common.loading} />}>
      <Progress searchParams={searchParams} />
    </Suspense>
  );
}

const mid = (r: [number, number] | null | undefined) => (r ? Math.round((r[0] + r[1]) / 2) : null);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function rangeOf(r: Range, today: string, back: number, day: string): [string, string] {
  if (r === "day") return [day, day];
  if (r === "week") {
    const start = addDays(weekStartOf(today), -7 * back);
    return [start, addDays(start, 6)];
  }
  const [y, m] = today.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 - back, 1));
  const last = new Date(Date.UTC(y, m - back, 0));
  return [first.toISOString().slice(0, 10), last.toISOString().slice(0, 10)];
}

/**
 * Tracking: one day (calories, protein, activity and the food diary by meal) or a week / month
 * (calories and protein per day, and their averages), and weight over time.
 */
async function Progress({ searchParams }: { searchParams: PageProps<"/progress">["searchParams"] }) {
  const user = await requireUser();
  const { date: today, minutes } = localDay(new Date());
  const sp = await searchParams;
  const askedDay = typeof sp.d === "string" && DATE.test(sp.d) && sp.d < today ? sp.d : null;
  // Today lives on the home screen; this page is the history: a past day, a week or a month.
  if (sp.r === "day" && !askedDay) redirect(sp.open === "add" || sp.open === "idea" ? `/today?open=${sp.open}` : "/today");
  const range: Range = sp.r === "day" ? "day" : sp.r === "month" ? "month" : "week";
  const back = range === "day" ? 0 : Math.min(24, Math.max(0, Number(sp.b) || 0));
  const [from, to] = rangeOf(range, today, back, askedDay ?? today);

  const [ctx, p, food, foodDay] = await Promise.all([
    loadDayContext(user.id),
    loadProgress(user.id, today),
    loadFoodRange(user.id, from, to).catch(() => ({ tracking: true, days: {} as Awaited<ReturnType<typeof loadFoodRange>>["days"] })),
    range === "day" && askedDay ? loadFoodDay(user.id, askedDay).catch(() => null) : Promise.resolve(null),
  ]);
  const target = ctx.showNumbers ? ctx.target : null;
  const protein = ctx.protein;

  return (
    <>
      <h1 className="sr-only">{s.title}</h1>
      <RangeNav active={range === "day" ? "date" : range} today={today} date={askedDay ?? undefined} />

      {range === "day" && askedDay ? (
        <DayView
          day={askedDay}
          today={today}
          target={target}
          protein={protein}
          foodDay={foodDay}
          tracking={ctx.showNumbers}
          diary={{
            ideaContext: { target, proteinTarget: protein, profile: ctx.profile, taste: ctx.taste, minutes },
            planned: ctx.planned,
            open: null,
          }}
        />
      ) : (
        <PeriodView
          range={range === "month" ? "month" : "week"}
          back={back}
          from={from}
          to={to}
          today={today}
          target={target}
          protein={protein}
          food={food.days}
        />
      )}

      {p.hideWeight || ctx.hideWeight ? (
        <Card>
          <p className="text-sm text-ink-muted">{s.weightHidden}</p>
        </Card>
      ) : (
        <WeightCard initial={p.weights} today={today} heightCm={ctx.heightCm} fallbackKg={ctx.weightKg} />
      )}
    </>
  );
}

function Stepper({ label, prev, next }: { label: string; prev: string | null; next: string | null }) {
  const btn = "flex size-10 items-center justify-center rounded-xl bg-surface shadow-[var(--shadow-card)] ring-1 ring-ink/[0.04] hover:bg-white";
  return (
    <div className="flex items-center justify-between gap-2">
      {prev ? (
        <Link href={prev} scroll={false} aria-label="הקודם" className={btn}>
          <ChevronRight aria-hidden="true" className="size-5" />
        </Link>
      ) : (
        <span className="size-10" />
      )}
      <span className="text-center font-semibold">{label}</span>
      {next ? (
        <Link href={next} scroll={false} aria-label="הבא" className={btn}>
          <ChevronLeft aria-hidden="true" className="size-5" />
        </Link>
      ) : (
        <span className="size-10" />
      )}
    </div>
  );
}

function DayView({
  day,
  today,
  target,
  protein,
  foodDay,
  tracking,
  diary,
}: {
  day: string;
  today: string;
  target: number | null;
  protein: number | null;
  diary: Pick<FoodDayProps, "ideaContext" | "planned" | "open">;
  foodDay: Awaited<ReturnType<typeof loadFoodDay>> | null;
  tracking: boolean;
}) {
  const label = day === today ? "היום" : day === addDays(today, -1) ? "אתמול" : dayName.format(new Date(`${day}T12:00:00Z`));
  const next = addDays(day, 1) >= today ? "/today" : `/progress?r=day&d=${addDays(day, 1)}`;
  return (
    <>
      <Stepper label={label} prev={`/progress?r=day&d=${addDays(day, -1)}`} next={next} />
      <FoodDay
        dateLabel={dayName.format(new Date(`${day}T12:00:00Z`))}
        isToday={day === today}
        meals={(foodDay?.logs ?? []).map((l) => ({ id: l.id, mealType: l.mealType, text: l.text, loggedAt: l.loggedAt, status: l.status, items: l.items, source: l.source }))}
        target={target}
        proteinTarget={protein}
        showNumbers={tracking}
        {...diary}
      />
    </>
  );
}

function PeriodView({
  range,
  back,
  from,
  to,
  today,
  target,
  protein,
  food,
}: {
  range: "week" | "month";
  back: number;
  from: string;
  to: string;
  today: string;
  target: number | null;
  protein: number | null;
  food: Awaited<ReturnType<typeof loadFoodRange>>["days"];
}) {
  const dates: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) dates.push(d);
  const kcal = dates.map((d) => ({ date: d, value: mid(food[d]?.totals.kcal) }));
  const prot = dates.map((d) => ({ date: d, value: food[d]?.totals.protein ? Math.round(food[d]!.totals.protein!) : null }));
  const loggedK = kcal.filter((d) => d.value && d.date <= today);
  const loggedP = prot.filter((d) => d.value && d.date <= today);
  const avgK = loggedK.length ? loggedK.reduce((a, d) => a + d.value!, 0) / loggedK.length : null;
  const avgP = loggedP.length ? loggedP.reduce((a, d) => a + d.value!, 0) / loggedP.length : null;
  const onTarget = target ? loggedK.filter((d) => d.value! <= target * 1.1 && d.value! >= target * 0.8).length : 0;
  const balance = target ? loggedK.reduce((a, d) => a + d.value! - target, 0) : 0;
  const label =
    range === "month"
      ? monthName.format(new Date(`${from}T00:00:00Z`))
      : back === 0
        ? "השבוע"
        : back === 1
          ? "השבוע שעבר"
          : `${shortDate.format(new Date(`${from}T12:00:00Z`))}–${shortDate.format(new Date(`${to}T12:00:00Z`))}`;
  return (
    <>
      <Stepper label={label} prev={`/progress?r=${range}&b=${back + 1}`} next={back > 0 ? `/progress?r=${range}${back > 1 ? `&b=${back - 1}` : ""}` : null} />
      <dl className="grid grid-cols-2 gap-2.5">
        <Stat label="ממוצע קלוריות ליום" value={target && avgK ? fmt(avgK) : "–"} />
        <Stat label="ממוצע חלבון ליום" value={protein && avgP ? `${fmt(avgP)} ג׳` : "–"} />
      </dl>
      {target ? (
        <Card className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">קלוריות לפי ימים</h2>
            <span className="text-xs text-ink-muted">
              <span className="num">{onTarget}</span> ימים ביעד
            </span>
          </div>
          <DayBars days={kcal} target={target} today={today} kind="calories" label="קלוריות לפי יום" />
          {loggedK.length ? (
            <p className={`rounded-xl px-3 py-2 text-sm ${balance <= 0 ? "bg-accent-soft" : "bg-coral-soft"}`}>
              מאזן מול היעד:{" "}
              <span className="num font-semibold" dir="ltr">
                {balance > 0 ? "+" : balance < 0 ? "−" : ""}
                {fmt(Math.abs(balance))}
              </span>{" "}
              קל׳
              {Math.abs(balance) >= 770 ? (
                <>
                  {" "}
                  (בערך <span className="num">{(Math.abs(balance) / 7700).toFixed(1)}</span> ק״ג {balance < 0 ? "פחות" : "יותר"})
                </>
              ) : null}
            </p>
          ) : null}
        </Card>
      ) : null}
      {protein ? (
        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">חלבון לפי ימים</h2>
          <DayBars days={prot} target={protein} today={today} kind="protein" label="חלבון לפי יום" />
        </Card>
      ) : null}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-surface p-3 shadow-[var(--shadow-card)] ring-1 ring-ink/[0.04]">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="num mt-0.5 text-xl font-bold">{value}</dd>
    </div>
  );
}
