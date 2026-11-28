import { Suspense } from "react";
import { FoodFab } from "@/components/diary/food-fab";
import { BottomNav, SideNav, TopBar } from "@/components/nav/app-nav";
import { loadDayContext } from "@/lib/day/context";
import { requireUser } from "@/lib/data/user";

/**
 * Personal area shell: floating side rail on desktop, floating pill bar on mobile, and the main
 * button "+ הוספת מנה" floating at the bottom right of every screen.
 * The auth guard lives in the proxy and in each page's requireUser().
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <main className="min-w-0 flex-1 px-4 pb-44 pt-5 md:px-10 md:pb-28 md:pt-8">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
          <TopBar />
          {children}
        </div>
      </main>
      <BottomNav />
      <Suspense fallback={null}>
        <Fab />
      </Suspense>
    </div>
  );
}

/** Only once the questionnaire is done: before that there is no day to add to. */
async function Fab() {
  const user = await requireUser().catch(() => null);
  if (!user) return null;
  const ctx = await loadDayContext(user.id).catch(() => null);
  return ctx?.ready ? <FoodFab showNumbers={ctx.showNumbers} /> : null;
}
