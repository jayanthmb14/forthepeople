/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What the comparison table shows: which rows, and the budget of one year.

export type CompareGroup = "people" | "place" | "finance" | "weather";

export interface MetricRow {
  /** Names the texts m_<key> and help_<key> in "page_compare". */
  key: string;
  a: number | null | undefined;
  b: number | null | undefined;
  show: (n: number) => string;
}

/**
 * The two districts to compare: the asked ones when we have them, and never
 * the same one twice. `known` is in the order to fall back on.
 */
export function twoDistricts(askedA: string | null, askedB: string | null, known: readonly string[]): [string, string] {
  const has = (x: string | null): x is string => !!x && known.includes(x);
  const other = (not: string | null) => known.find((x) => x !== not)!;
  const a = has(askedA) ? askedA : other(askedB);
  return [a, has(askedB) && askedB !== a ? askedB : other(a)];
}

/** The group that answers a topic's question; null when the topic is not compared. */
const GROUP_OF: Record<string, CompareGroup> = {
  overview: "people",
  population: "people",
  map: "place",
  "gram-panchayat": "place",
  infrastructure: "place",
  schemes: "place",
  schools: "place",
  police: "place",
  finance: "finance",
  weather: "weather",
};
export function groupForModule(slug: string): CompareGroup | null {
  return GROUP_OF[slug] ?? null;
}

/**
 * Rows with a figure on at least one side. A zero stands for "we have no
 * record" in counts and people, so it is no figure; in the weather it is one.
 */
export function shownRows(rows: MetricRow[], { zeroIsAFigure = false } = {}): MetricRow[] {
  const clean = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) && (zeroIsAFigure || n > 0) ? n : null);
  return rows.map((r) => ({ ...r, a: clean(r.a), b: clean(r.b) })).filter((r) => r.a !== null || r.b !== null);
}

/** Total, spending and share used in the newest year. Spending stored as 0 means "not published". */
export function latestBudget(entries: { fiscalYear: string; allocated: number; spent: number }[] | undefined) {
  const year = entries?.[0]?.fiscalYear;
  if (!entries || !year) return null;
  const rows = entries.filter((e) => e.fiscalYear === year);
  const total = rows.reduce((s, e) => s + e.allocated, 0);
  const spent = rows.reduce((s, e) => s + e.spent, 0);
  if (total <= 0) return null;
  return { year, total, spent: spent > 0 ? spent : null, usedPct: spent > 0 ? (spent / total) * 100 : null };
}
