/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/** The four figures that say most about a family, in the order of a child's life. */
export const LEAD = [
  { key: "births", metric: "births-in-hospital" },
  { key: "vaccines", metric: "children-fully-vaccinated" },
  { key: "short", metric: "children-stunted" },
  { key: "blood", metric: "women-anaemic" },
] as const;

/** What a home has, shown smaller. */
export const HOME = [
  { key: "electricity", metric: "homes-electricity" },
  { key: "toilet", metric: "improved-toilet" },
  { key: "cooking", metric: "clean-cooking-fuel" },
  { key: "reading", metric: "women-literate" },
  { key: "insurance", metric: "health-insurance" },
] as const;

export type LeadKey = (typeof LEAD)[number]["key"];
export type HomeKey = (typeof HOME)[number]["key"];
