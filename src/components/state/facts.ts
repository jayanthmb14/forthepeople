/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// What the state page shows of the checked facts (src/lib/facts): one state
// beside India, its place among all states where most of them have a figure.
// Server only, like the facts themselves. No words here, only figures.

import { compareFact, factDataset, factNumber, factRows, type FactRow } from "@/lib/facts";
import { verdict, type Tolerance, type Verdict } from "@/lib/facts/verdict";

export interface Measure {
  value: number;
  india: number | null;
  verdict: Verdict | null;
  rank: { n: number; of: number } | null;
}

/** A state's figure beside India's; null when the state has none. */
export function measure(id: string, metric: string, state: string, tol?: Tolerance): Measure | null {
  const c = compareFact(id, metric, state);
  if (c.state === null) return null;
  return {
    value: c.state,
    india: c.india,
    verdict: c.india === null ? null : verdict(c.state, c.india, c.good, tol ?? c.tolerance),
    rank: c.stateRank,
  };
}

/** The newest family survey that covers the state: NFHS-6, or NFHS-5 for Manipur. */
export const surveyOf = (state: string): "nfhs6" | "nfhs5" => (factNumber("nfhs6-children-stunted", "state", state, "children-stunted") === null ? "nfhs5" : "nfhs6");

const BUDGET = "state-budget-2026-27";

export interface Budget {
  /** Rs crore, loan repayment left out. */
  total: number;
  /** Rupees of every 100 planned to be spent that will be borrowed. */
  borrowed: number | null;
  own: number | null;
  centre: number | null;
  /** Biggest first. `all`: every state together, a year earlier; not for Delhi, whose police the Centre pays. */
  parts: { key: string; value: number; all: number | null }[];
  /** What the named parts leave of 100. */
  rest: number;
}

export function budgetOf(state: string): Budget | null {
  const n = (metric: string) => factNumber(BUDGET, "state", state, metric);
  const total = n("total-spending");
  if (!total) return null;
  const parts = factRows(BUDGET, "state", state)
    .filter((r): r is FactRow & { value: number } => r.metric.startsWith("share-") && typeof r.value === "number")
    .map((r) => ({ key: r.metric.slice(6), value: r.value, all: state === "delhi" ? null : factNumber(BUDGET, "india", "india", r.metric) }))
    .sort((a, b) => b.value - a.value);
  const deficit = n("fiscal-deficit");
  return {
    total,
    borrowed: deficit === null ? null : (deficit / total) * 100,
    own: n("own-resources-share"),
    centre: n("centre-share"),
    parts,
    rest: 100 - parts.reduce((sum, x) => sum + x.value, 0),
  };
}

/** The state's own list of closed days, else the central government's. Days kept in a few districts only are left out. */
export function holidaysOf(state: string): { own: boolean; rows: { label: string; date: string }[] } {
  const own = factRows("public-holidays-2027", "state", state);
  const rows = own.length > 0 ? own : factRows("public-holidays-2027", "india", "india");
  return {
    own: own.length > 0,
    rows: rows
      .filter((r) => !/(districts|Kalimpong) only/i.test(r.note ?? ""))
      .map((r) => ({ label: r.label, date: String(r.value) }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/** The date in a dataset's `asOf` ("2026-12-25"), as a Date at noon in India. */
export const checkedOn = (id: string): Date | null => {
  const day = /\d{4}-\d{2}-\d{2}/.exec(factDataset(id).asOf)?.[0];
  return day ? new Date(`${day}T12:00:00+05:30`) : null;
};
