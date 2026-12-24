/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// One rule for every "Most … are about …" sentence and the small count
// chart under it. Pages used to name the first row whatever its share:
// "Most guides are about Certificates: 1 of 3" (Dec 2026 audit).

/** Fewer items than this say nothing about what the district is like. */
export const SHARE_MIN_ITEMS = 5;

/** Two of nine is no "largest group". */
const LARGEST_MIN = 3;

export interface TopShare<T> {
  row: T;
  count: number;
  total: number;
  /** "most" = more than half; "largest" = clearly first, but not half. */
  share: "most" | "largest";
}

/**
 * The group to name, or null when nothing should be said (or drawn):
 * fewer than five items, two groups tied for first, a first group of one or two,
 * or a first group whose name says nothing (`unnamed`: "General" news).
 */
export function topShare<T>(rows: readonly T[], countOf: (row: T) => number, unnamed?: (row: T) => boolean): TopShare<T> | null {
  const total = rows.reduce((s, r) => s + countOf(r), 0);
  if (total < SHARE_MIN_ITEMS) return null;
  const sorted = [...rows].sort((a, b) => countOf(b) - countOf(a));
  const count = countOf(sorted[0]);
  if (sorted.length > 1 && countOf(sorted[1]) === count) return null;
  if (unnamed?.(sorted[0])) return null;
  const most = count * 2 > total;
  if (!most && count < LARGEST_MIN) return null;
  return { row: sorted[0], count, total, share: most ? "most" : "largest" };
}
