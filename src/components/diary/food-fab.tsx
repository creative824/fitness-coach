"use client";

import { Plus } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AddMealSheet } from "./add-meal-sheet";

const fmt = (n: number) => Math.round(n).toLocaleString("he-IL");

/**
 * The app's main button: "+ הוספת מנה", floating at the bottom right of every screen. It opens
 * the add sheet where you are, and the day's numbers (diary, home, daily score) update at once.
 */
export function FoodFab({ showNumbers }: { showNumbers: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toast]);

  // The coach has its own input at the bottom.
  if (path.startsWith("/coach")) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="הוספת מנה"
        className="fixed right-4 bottom-[calc(max(env(safe-area-inset-bottom),0.75rem)+4.75rem)] z-30 inline-flex h-16 cursor-pointer items-center gap-2 rounded-full bg-accent ps-4 pe-5 text-lg font-bold text-ink shadow-[0_14px_30px_-10px_rgba(18,21,19,0.65)] ring-4 ring-canvas transition-transform hover:brightness-95 active:scale-95 md:right-8 md:bottom-8"
      >
        <Plus aria-hidden="true" className="size-7" strokeWidth={2.75} />
        הוספת מנה
      </button>
      {open ? (
        <AddMealSheet
          onClose={() => setOpen(false)}
          onAdded={(m) => {
            setOpen(false);
            setToast(showNumbers && m.kcal ? `נוסף ליומן: ${fmt(m.kcal)} קלוריות, ${fmt(m.protein)} גרם חלבון.` : "נוסף ליומן.");
            router.refresh();
          }}
          showNumbers={showNumbers}
        />
      ) : null}
      {toast ? (
        <p
          role="status"
          className="fixed inset-x-4 bottom-[calc(max(env(safe-area-inset-bottom),0.75rem)+10rem)] z-40 mx-auto max-w-md rounded-2xl bg-night px-4 py-3 text-center text-white shadow-[var(--shadow-float)] md:bottom-28"
        >
          {toast}
        </p>
      ) : null}
    </>
  );
}
