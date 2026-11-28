import "server-only";
import { asksFor, type Ask } from "./asks";
import { AI_BUDGET_MS, estimateMeal } from "./estimate";
import { foldSalad } from "./diary";
import type { FoodItem } from "./items";
import { parseFood, toFoodItem } from "./parse";

export interface Analysis {
  items: FoodItem[];
  /** One question worth asking (an amount the count depends on), or null. */
  question: string | null;
  /** Focused one-tap questions about the database count (the size of a spoon, thick or thin slices). */
  asks: Ask[];
  /** Words neither the food database nor the AI could count. */
  unknown: string[];
  notFood: boolean;
  usedAi: boolean;
  /** Why the AI could not help, when it was needed. */
  aiProblem: string | null;
}

/**
 * Free text → foods, amounts and numbers.
 *
 * 1. With a Gemini key (and today's quota), Gemini reads the text first: which foods were eaten,
 *    how much of each, what a dish was made of ("חביתה של 2 ביצים" is one omelette), recipes and
 *    pots. It only understands the words: the numbers are counted in code from the food database
 *    (recipe.ts), with Gemini's own per-100 g guess only for a food no source has.
<<<<<<< HEAD
 *    It gets a few seconds at most (AI_BUDGET_MS); after that the database count is used.
 * 2. Without the AI (no key, daily limit, busy, too slow, an error), the database parser reads it
=======
 * 2. Without the AI (no key, daily limit, busy, an error), the database parser reads it
>>>>>>> 88d6da6e22511890283f423d12adb55afd9f7380
 *    (parse.ts), at once and for free, and the user is asked about what it does not know.
 */
export async function analyzeText(text: string, allowAi: () => Promise<boolean>): Promise<Analysis> {
  const local = parseFood(text);
  const folded = foldSalad(text, local.items);
  const items = folded.map(toFoodItem);
  const base: Analysis = { items, question: null, asks: asksFor(folded), unknown: local.unknown, notFood: !items.length && !local.unknown.length, usedAi: false, aiProblem: null };
  if (!process.env.GEMINI_API_KEY) return { ...base, aiProblem: local.unknown.length ? "no_key" : null };
  if (!(await allowAi())) return { ...base, aiProblem: local.unknown.length ? "limit" : null };

<<<<<<< HEAD
  const ai = await estimateMeal(text, AI_BUDGET_MS);
=======
  const ai = await estimateMeal(text);
>>>>>>> 88d6da6e22511890283f423d12adb55afd9f7380
  if (ai.ok) return { items: ai.items, question: ai.question, asks: [], unknown: [], notFood: false, usedAi: true, aiProblem: null };
  if (ai.reason === "not_food") return { ...base, unknown: items.length ? [] : local.unknown, notFood: !items.length, usedAi: true };
  return { ...base, aiProblem: local.unknown.length ? ai.reason : null };
}
