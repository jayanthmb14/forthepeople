/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// How to show an MGNREGA count that the NREGA "At a glance" page prints
// in lakh with two decimals (so it is rounded to the nearest 1,000).
// A small district can read "0.00" there: that means "fewer than 1,000",
// never "0 people". A missing figure stays missing (null → "none").
// Pure; the words come from the page's dictionary.

export type LakhDisplay =
  /** The source printed nothing: leave the figure out. */
  | { kind: "none" }
  /** The source printed 0.00 lakh: fewer than 1,000 (never "0"). */
  | { kind: "fewer" }
  /** Below one lakh: written out and rounded (0.16 lakh → about 16,000). */
  | { kind: "about"; count: number }
  /** A real figure, in lakh as printed (e.g. 1.92). */
  | { kind: "lakh"; lakh: number };

export function lakhDisplay(v: number | null | undefined): LakhDisplay {
  if (v === null || v === undefined || !Number.isFinite(v) || v < 0) return { kind: "none" };
  // 0.00 lakh as printed; anything below 0.005 lakh rounds to it.
  if (v < 0.005) return { kind: "fewer" };
  if (v < 1) return { kind: "about", count: Math.round(v * 100) * 1000 };
  return { kind: "lakh", lakh: v };
}

/** Whole numbers the source prints as plain counts (blocks, panchayats, households with 100 days). */
export function countDisplay(v: number | null | undefined): number | null {
  return v === null || v === undefined || !Number.isFinite(v) || v < 0 ? null : Math.round(v);
}

/**
 * The newest financial year ("2025-2026") that was over when the figures were
 * read. Part of a year next to a promise for a whole one misleads: three
 * months of work is not a poor year. Falls back to the newest year we hold.
 */
export function lastFullYear<T extends { fy: string }>(years: readonly T[], asOf: string | null | undefined): T | null {
  const over = asOf ? years.find((y) => `${Number(y.fy.slice(0, 4)) + 1}-03-31` < asOf.slice(0, 10)) : undefined;
  return over ?? years[0] ?? null;
}
