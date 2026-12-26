/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "How is my district doing?": at most eight measures of a district beside
// its state and India. Each keeps its own verdict; there is no total, no mark
// and no list of districts, because these few figures cannot say who is best.
// Server only, like the facts themselves. Words: page_scorecard.
import { compareFact, factRows, factSource, type AreaKey, type Comparison, type FactSource } from ".";
import { verdict, type GoodDirection, type Verdict } from "./verdict";

export const MEASURES = [
  { key: "short", id: "nfhs5-children-stunted", metric: "children-stunted", topic: "family-health", year: "2019-21" },
  { key: "blood", id: "nfhs5-women-anaemic", metric: "women-anaemic", topic: "family-health", year: "2019-21" },
  { key: "toilet", id: "nfhs5-improved-toilet", metric: "improved-toilet", topic: "family-health", year: "2019-21" },
  { key: "cooking", id: "nfhs5-clean-cooking-fuel", metric: "clean-cooking-fuel", topic: "family-health", year: "2019-21" },
  { key: "reading", id: "nfhs5-women-literate", metric: "women-literate", topic: "family-health", year: "2019-21" },
  { key: "water", id: "groundwater-extraction-2025", metric: "gw-stage-pct", topic: "groundwater", year: "2025" },
  { key: "trees", id: "forest-cover-2023", metric: "forest-cover-pct", topic: "trees", year: "2023" },
  { key: "income", id: "income-per-person-district", metric: "per-capita-district-income", topic: "income", year: null },
] as const;

export type MeasureKey = (typeof MEASURES)[number]["key"];

/** In the order the page shows them. */
export const GROUPS = ["better", "same", "behind"] as const satisfies readonly Verdict[];

export interface ScoreRow {
  key: MeasureKey;
  topic: string;
  /** Period of the figure ("2025"). */
  year: string;
  good: GoodDirection;
  value: number;
  /** What the figure is set beside; null where the source has none. */
  state: { value: number; verdict: Verdict } | null;
  india: { value: number; verdict: Verdict } | null;
  /** The card it stands in: against the state, or India where the state has no figure. */
  group: Verdict;
  /** One figure for both parts of a district that is otherwise counted apart (Mumbai's income). */
  both?: boolean;
}

export interface ScoreSheet {
  area: AreaKey | null;
  rows: ScoreRow[];
}

const yearOf = (text?: string) => text?.match(/\d{4}-\d{2}/)?.[0] ?? "";

/** One sheet for a district; two for Mumbai, City and Suburban, never added up. */
export function scoreSheets(state: string, district: string): ScoreSheet[] {
  const all = MEASURES.map((m) => {
    const c: Comparison = compareFact(m.id, m.metric, state, district);
    const year = m.year ?? yearOf(factRows(m.id, "district", district, m.metric)[0]?.asOf);
    // Two different years are not set side by side (Tamil Nadu's income book stops a year earlier).
    const india = m.year || yearOf(factRows(m.id, "india", "india", m.metric)[0]?.asOf) === year ? c.india : null;
    return { m, c, year, india };
  });
  const areas = [...new Set(all.flatMap(({ c }) => c.here.map((h) => h.area)))].filter((a) => a !== null).sort();
  return (areas.length ? areas : [null]).map((area) => ({
    area,
    rows: all.flatMap(({ m, c, year, india }) => {
      const h = c.here.find((x) => x.area === area) ?? c.here.find((x) => x.area === null);
      if (!h || h.smallSample) return [];
      const beside = (base: number | null) => {
        const v = base === null ? null : verdict(h.value, base, c.good, c.tolerance);
        return v === null || base === null ? null : { value: base, verdict: v };
      };
      const [s, i] = [beside(c.state), beside(india)];
      const group = s?.verdict ?? i?.verdict;
      if (!group) return [];
      return [{ key: m.key, topic: m.topic, year, good: c.good, value: h.value, state: s, india: i, group, ...(area && h.area === null ? { both: true } : {}) }];
    }),
  }));
}

export type ScoreSourceKey = "family" | "water" | "trees" | "income";

/** One source for each group of measures that the district has. */
export function scoreSources(sheets: ScoreSheet[], district: string): { key: ScoreSourceKey; source: FactSource; year: string }[] {
  const has = new Map(sheets.flatMap((s) => s.rows).map((r) => [r.key, r]));
  const pick = (key: ScoreSourceKey, first: MeasureKey) => {
    const row = has.get(first);
    const m = MEASURES.find((x) => x.key === first)!;
    return row ? [{ key, source: factSource(m.id, factRows(m.id, "district", district, m.metric)[0]), year: row.year }] : [];
  };
  return [...pick("family", "short"), ...pick("water", "water"), ...pick("trees", "trees"), ...pick("income", "income")];
}
