/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// RTI sums: the time limits in the RTI Act, 2005, and one office's letters
// added up from the month-by-month rows we hold.

import type { RtiStat } from "@/hooks/useRealtimeData";

const DAY = 86_400_000;
/** Section 7(1): a reply is due within 30 days. */
export const REPLY_DAYS = 30;
/** Section 19(1): the first appeal is due within 30 days after that. */
const APPEAL_DAYS = 30;

/** The reader's own dates from the day they sent the letter ("2026-12-01"); null until it is a real date. */
export function rtiDeadlines(sentOn: string): { sent: Date; replyBy: Date; appealBy: Date } | null {
  if (!sentOn) return null;
  const sent = new Date(`${sentOn}T00:00:00+05:30`);
  if (Number.isNaN(sent.getTime())) return null;
  const replyBy = new Date(sent.getTime() + REPLY_DAYS * DAY);
  return { sent, replyBy, appealBy: new Date(replyBy.getTime() + APPEAL_DAYS * DAY) };
}

/** The row as the API sends it: the month, the source, and a possibly missing average. */
export type RtiRow = Omit<RtiStat, "avgDays"> & { month?: number | null; avgDays: number | null; source?: string | null };

export interface OfficeTotals {
  office: string;
  filed: number;
  answered: number;
  waiting: number;
  avgDays: number | null;
}

/** Average days to reply, weighted by the letters answered when we know them. */
function weightedDays(rows: RtiRow[]): number | null {
  const known = rows.flatMap((r) => (r.avgDays == null ? [] : [{ days: r.avgDays, n: Math.max(0, r.disposed) }]));
  if (known.length === 0) return null;
  const weight = known.reduce((s, r) => s + r.n, 0);
  return weight > 0 ? known.reduce((s, r) => s + r.days * r.n, 0) / weight : known.reduce((s, r) => s + r.days, 0) / known.length;
}

/**
 * The newest year on file, one line per office, most letters waiting first.
 * Sent and answered are added over the months; "waiting" is a running
 * count, so the newest month's figure is used. Old fallback rows whose
 * source says "estimated" are left out.
 */
export function officeTotals(all: RtiRow[]): { year: number | null; months: number[]; rows: RtiRow[]; offices: OfficeTotals[] } {
  const real = all.filter((r) => !/estimated/i.test(r.source ?? ""));
  if (real.length === 0) return { year: null, months: [], rows: [], offices: [] };
  const year = Math.max(...real.map((r) => r.year));
  const rows = real.filter((r) => r.year === year);
  const byOffice = new Map<string, RtiRow[]>();
  for (const r of rows) byOffice.set(r.department, [...(byOffice.get(r.department) ?? []), r]);
  const offices = [...byOffice.entries()].map(([office, list]) => ({
    office,
    filed: list.reduce((s, r) => s + r.filed, 0),
    answered: list.reduce((s, r) => s + r.disposed, 0),
    waiting: [...list].sort((a, b) => (b.month ?? 0) - (a.month ?? 0))[0].pending,
    avgDays: weightedDays(list),
  }));
  return {
    year,
    months: [...new Set(rows.flatMap((r) => (r.month ? [r.month] : [])))].sort((a, b) => a - b),
    rows,
    offices: offices.sort((a, b) => b.waiting - a.waiting || b.filed - a.filed),
  };
}
