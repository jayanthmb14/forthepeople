/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The answers for the question tiles of the home page, from the same rows as
// the pages they open. Server only. The questions name Mandya and its KRS
// dam, so the tile about the dam goes when the reading is of another one.
import { getSeries } from "@/lib/india/indicators";
import { overviewQueries, type CourtLine, type DamLine } from "@/lib/overview";
import { loadPageData } from "@/lib/page-data";

export interface HomeQuestion {
  key: "dam" | "tigers" | "courts";
  value: number;
  /** The day of the figure (ISO). */
  day: string;
}

export function homeQuestions(dam: DamLine | null, courts: CourtLine | null, tigers: { date: string; value: number } | undefined): HomeQuestion[] {
  const out: HomeQuestion[] = [];
  if (dam && /\bKRS\b/.test(dam.name)) out.push({ key: "dam", value: dam.pct, day: dam.date });
  if (tigers) out.push({ key: "tigers", value: tigers.value, day: tigers.date });
  if (courts) out.push({ key: "courts", value: courts.waiting, day: courts.date });
  return out;
}

export async function loadHomeQuestions(locale: string): Promise<HomeQuestion[]> {
  const q = overviewQueries({ state: "karnataka", district: "mandya", locale, name: "Mandya" });
  const [[dam], [courts], tigers] = await Promise.all([loadPageData([q.dam]), loadPageData([q.courts]), getSeries("wildlife-tigers")]);
  return homeQuestions((dam?.[1] as DamLine | null) ?? null, (courts?.[1] as CourtLine | null) ?? null, tigers?.points.at(-1));
}
