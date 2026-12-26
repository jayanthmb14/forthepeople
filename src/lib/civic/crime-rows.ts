/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Which crime figures the Police page may show as facts. Only NCRB rows
// (source mentions NCRB or "Crime in India") make the sentence and the list;
// a police department's own report and older years are listed below with
// their source; a row whose source says it is an estimate is never a fact.
// Pure, tested in tests/crime-rows.test.ts.

export interface CrimeRow {
  id: string;
  year: number;
  category: string;
  count: number;
  source: string;
}

const NCRB_RE = /ncrb|crime in india/i;
const ESTIMATE_RE = /estimat/i;
/** The all-crimes row ("IPC Crimes Total", "IPC Crimes"), which already contains the other categories. */
const TOTAL_RE = /\btotal\b|^ipc crimes?$/i;

/** A source that calls its own figure an estimate. */
export const isEstimate = (source: string | null | undefined): boolean => ESTIMATE_RE.test(source ?? "");

export interface CrimeSummary<C extends CrimeRow> {
  /** The newest NCRB year, and the one before it on file. */
  year: number | null;
  prevYear: number | null;
  total: number | null;
  prevTotal: number | null;
  /** The newest year by type, biggest first, each with the count of the year before (null when not on file). */
  types: { row: C; before: number | null }[];
  /** Every other row: older years, other sources, estimates; newest first. */
  rest: C[];
}

export function crimeSummary<C extends CrimeRow>(crime: readonly C[]): CrimeSummary<C> {
  const ncrb = crime.filter((c) => NCRB_RE.test(c.source) && !isEstimate(c.source));
  const [year = null, prevYear = null] = [...new Set(ncrb.map((c) => c.year))].sort((a, b) => b - a);
  const totalRow = (y: number | null) => ncrb.find((c) => c.year === y && TOTAL_RE.test(c.category));
  const types = ncrb
    .filter((c) => c.year === year && !TOTAL_RE.test(c.category))
    .sort((a, b) => b.count - a.count)
    .map((row) => ({ row, before: ncrb.find((p) => p.year === prevYear && p.category === row.category)?.count ?? null }));
  const now = totalRow(year);
  const prev = totalRow(prevYear);
  const shown = new Set([...types.map((x) => x.row.id), ...[now, prev].flatMap((r) => (r ? [r.id] : []))]);
  return {
    year,
    prevYear,
    total: now?.count ?? null,
    prevTotal: prev?.count ?? null,
    types,
    rest: crime.filter((c) => !shown.has(c.id)).sort((a, b) => b.year - a.year || b.count - a.count),
  };
}
