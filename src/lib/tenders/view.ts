/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Small facts the tender pages say (pure; tests/tender-view.test.ts).

const DAY = 86_400_000;

/** Whole days left to bid, today counted as 0; null once the deadline has passed. */
export function daysLeft(deadline: string, now: number): number | null {
  const left = new Date(deadline).getTime() - now;
  return Number.isFinite(left) && left > 0 ? Math.floor(left / DAY) : null;
}

/** Tenders that state a value, and their sum in rupees; null when none does. */
export function statedValue(rows: readonly { estimatedValueInr?: string | null }[]): { n: number; sum: number } | null {
  const values = rows.map((r) => Number(r.estimatedValueInr ?? 0)).filter((v) => Number.isFinite(v) && v > 0);
  return values.length > 0 ? { n: values.length, sum: values.reduce((a, b) => a + b, 0) } : null;
}
