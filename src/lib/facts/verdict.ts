/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Is a figure better than, about the same as, or behind another place's?
// Pure and small: used by pages in the browser too. The words are in
// page_facts ("verdict.*").

export type GoodDirection = "higher" | "lower" | "none";
export type Verdict = "better" | "same" | "behind";

/** How far apart two figures must be before we say one is better. */
export interface Tolerance {
  /** In the unit of the figure: survey shares differ by chance, so 3 points. */
  points?: number;
  /** As a share of the figure compared with: 0.05 = 5 in 100. */
  share?: number;
}

const rounded = (n: number) => Math.round(n * 1e6) / 1e6;

/** null: neither high nor low is good, so there is nothing to judge. */
export function verdict(value: number, base: number, good: GoodDirection, tol: Tolerance = { share: 0.05 }): Verdict | null {
  if (good === "none" || !Number.isFinite(value) || !Number.isFinite(base)) return null;
  const gap = rounded(Math.abs(value - base));
  const enough = Math.max(tol.points ?? 0, Math.abs(base) * (tol.share ?? 0));
  if (gap <= rounded(enough)) return "same";
  return value > base === (good === "higher") ? "better" : "behind";
}

/** Place of `value` among `all`, 1 = best. Equal figures share a place. */
export function rankOf(value: number, all: readonly number[], good: GoodDirection): { n: number; of: number } | null {
  if (good === "none" || !all.includes(value)) return null;
  return { n: 1 + all.filter((x) => (good === "higher" ? x > value : x < value)).length, of: all.length };
}
