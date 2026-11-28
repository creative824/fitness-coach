"use client";

import { Beef, ChevronLeft, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveDayScore } from "@/lib/day/score-actions";
import { calorieScore, dailyScore } from "@/lib/day/scores";
import { dayMessage } from "@/lib/day/message";
import { fmt, useDay } from "./day-context";

/** Minutes since local midnight, read on the client after hydration (the server's guess before). */
function useMinutes(initial: number) {
  const [m, setM] = useState(initial);
  useEffect(() => {
    const now = () => {
      const d = new Date();
      setM(d.getHours() * 60 + d.getMinutes());
    };
    now();
    const id = setInterval(now, 60_000);
    return () => clearInterval(id);
  }, []);
  return m;
}

/** Everything the summary needs from the day, worked out once for both cards. */
function useSummary(target: number | null, proteinTarget: number | null, minutes: number) {
  const { eatenKcal, eatenProtein, workout, tasks, activeMinutes } = useDay();
  const kcal = target ? { eaten: eatenKcal, target } : null;
  const protein = proteinTarget ? { eaten: eatenProtein, target: proteinTarget } : null;
  const fitness = { done: workout.done + tasks.moves.done, total: workout.total + tasks.moves.total };
  const allTasks = { done: tasks.moves.done + tasks.other.done, total: tasks.moves.total + tasks.other.total };
  const day = dailyScore({ calorie: calorieScore(eatenKcal, target, true), protein, fitness, tasks: tasks.other });
  const message = dayMessage({ minutes, kcal, protein, workout, tasks: allTasks, activeMinutes, score: day.score });
  return { kcal, protein, allTasks, day, message };
}

/**
 * The top of the day: the daily score with its four parts and one line on what matters now,
 * then three cards (calories, protein, tasks), each a tap away from its full view.
 */
export function DaySummary({
  target,
  proteinTarget,
  minutes,
  trackHref = "/progress?r=day",
  history,
  persist = false,
}: {
  /** Daily calorie target, or null when calories are not counted. */
  target: number | null;
  proteinTarget: number | null;
  /** Minutes since local midnight on the server, until the client knows. */
  minutes: number;
  /** Where the calorie and protein cards lead (null: not links, as in the demo). */
  trackHref?: string | null;
  /** Earlier scores to compare with (saved on their own days). */
  history?: { yesterday: number | null; weekAvg: number | null };
  /** Save today's score as it changes (off in the demo). */
  persist?: boolean;
}) {
  const now = useMinutes(minutes);
  const { kcal, protein, day, message } = useSummary(target, proteinTarget, now);
  const last = useRef("");
  useEffect(() => {
    if (!persist || day.score === null) return;
    const snap = { score: day.score, points: day.points, kcalTarget: target, proteinTarget };
    const key = JSON.stringify(snap);
    if (key === last.current) return;
    const id = setTimeout(() => {
      last.current = key;
      saveDayScore(snap).catch(() => {});
    }, 1500);
    return () => clearTimeout(id);
  }, [persist, day.score, day.points, target, proteinTarget]);
  return <TodayCard kcal={kcal} protein={protein} score={day.score} message={message.text} history={history} evening={now >= 20 * 60} href={trackHref} />;
}

/**
 * The top of the home screen, in the look of "יום האוכל שלי": eaten, target and left in big
 * numbers with one bar, then protein and the daily score as two small quiet rows.
 */
function TodayCard({
  kcal,
  protein,
  score,
  message,
  history,
  evening,
  href,
}: {
  kcal: { eaten: number; target: number } | null;
  protein: { eaten: number; target: number } | null;
  score: number | null;
  message: string;
  history?: { yesterday: number | null; weekAvg: number | null };
  evening: boolean;
  href: string | null;
}) {
  const over = kcal !== null && kcal.eaten > kcal.target;
  const left = kcal ? kcal.target - kcal.eaten : null;
  const share = kcal ? Math.min(1, kcal.eaten / kcal.target) : 0;
  const scoreTone = score === null ? "bg-white/20" : score >= 70 ? "bg-accent" : score >= 40 ? "bg-sky" : "bg-coral";
  const title = (
    <span className="flex items-center gap-1 font-semibold">
      {evening ? "סיכום היום" : "היום שלי"}
      {href ? <ChevronLeft aria-hidden="true" className="size-4 text-white/50" /> : null}
    </span>
  );
  return (
    <section aria-label="היום שלי" className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-night p-4 text-white shadow-[var(--shadow-float)]">
      <h2>{href ? <Link href={href} className="inline-flex rounded-lg">{title}</Link> : title}</h2>
      {kcal ? (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Figure label="נאכלו" value={fmt(kcal.eaten)} />
            <Figure label="היעד היומי" value={fmt(kcal.target)} />
            <Figure label={over ? "מעל היעד" : "נותרו"} value={fmt(Math.abs(left ?? 0))} tone={over ? "text-coral" : "text-accent"} />
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="קלוריות מהיעד" aria-valuenow={Math.round(share * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className={`h-full rounded-full transition-[width] duration-500 ${over ? "bg-coral" : "bg-accent"}`} style={{ width: `${share * 100}%` }} />
          </div>
        </>
      ) : null}
      <div className="flex flex-col gap-2 text-sm">
        {protein ? (
          <SmallRow
            icon={<Beef aria-hidden="true" className="size-4 text-white/60" />}
            label="חלבון:"
            value={fmt(protein.eaten)}
            of={`מתוך ${fmt(protein.target)} גרם`}
            share={protein.eaten / protein.target}
            bar="bg-sky"
          />
        ) : null}
        <SmallRow
          icon={<Star aria-hidden="true" className="size-4 text-white/60" />}
          label="ציון יומי:"
          value={score === null ? "–" : String(score)}
          of={
            history?.yesterday != null
              ? `מתוך 100 · אתמול ${history.yesterday}`
              : history?.weekAvg != null
                ? `מתוך 100 · ממוצע ${history.weekAvg}`
                : "מתוך 100"
          }
          share={(score ?? 0) / 100}
          bar={scoreTone}
        />
      </div>
      <p role="status" className="flex items-start gap-1.5 text-sm leading-snug text-white/75">
        <Sparkles aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-accent" />
        {message}
      </p>
    </section>
  );
}

function Figure({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <p className="flex flex-col gap-1">
      <span className="text-xs text-white/60">{label}</span>
      <span className={`num text-3xl leading-none font-bold ${tone}`}>{value}</span>
    </p>
  );
}

function SmallRow({ icon, label, value, of, share, bar }: { icon: React.ReactNode; label: string; value: string; of: string; share: number; bar: string }) {
  return (
    <p className="flex items-center justify-between gap-2">
      <span className="inline-flex min-w-0 items-center gap-1.5">
        {icon}
        {label} <span className="num font-semibold">{value}</span>
        <span className="num truncate text-white/60">{of}</span>
      </span>
      <span className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <span className={`block h-full rounded-full transition-[width] duration-500 ${bar}`} style={{ width: `${Math.min(100, share * 100)}%` }} />
      </span>
    </p>
  );
}
