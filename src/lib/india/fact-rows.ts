/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The all-India figures of the checked facts (src/data/facts) as rows of the
 * India pages: jobs (PLFS) and schools (UDISE+), the same numbers the state
 * pages compare with. SERVER ONLY, like src/lib/facts.
 */

import { factDataset, factNumber } from "@/lib/facts";
import type { IndicatorRow } from "./topics";

/** `source` is written like the stored rows ("MoSPI · …"), `asOf` is the last day the report counts. */
const PLFS = { moduleSlug: "economy-employment", source: "MoSPI · Periodic Labour Force Survey, 2025", asOf: "2025-12-31T00:00:00+05:30", unit: "percent" };
const UDISE = { moduleSlug: "education-schools", source: "MoE · UDISE+ 2025-26", asOf: "2026-03-31T00:00:00+05:30", unit: "percent" };

/** [the India page's key, dataset, the dataset's metric, what they share, unit when it is not a percentage] */
const ROWS = [
  ["workers_pct", "worker-population-ratio", "worker-population-ratio-15plus", PLFS],
  ["unemployed_pct", "unemployment-rate", "unemployment-rate-15plus", PLFS],
  ["unemployed_young_pct", "youth-unemployment-rate", "unemployment-rate-15to29", PLFS],
  ["schools_with_electricity_pct", "schools-with-electricity", "schools-functional-electricity", UDISE],
  ["schools_with_computers_pct", "schools-with-computers", "schools-computer-facility", UDISE],
  ["schools_with_internet_pct", "schools-with-internet", "schools-internet-facility", UDISE],
  ["school_leavers_9_10_pct", "school-dropout-secondary", "dropout-secondary", UDISE],
  ["school_students_per_teacher", "pupils-per-teacher-secondary", "pupil-teacher-ratio-secondary", { ...UDISE, unit: "count" }],
] as const;

/** A figure the facts do not have gives no row. */
export function indiaFactRows(): IndicatorRow[] {
  return ROWS.flatMap(([metricKey, id, metric, about]) => {
    const value = factNumber(id, "india", "india", metric);
    if (value === null) return [];
    const d = factDataset(id);
    return [{ ...about, asOf: new Date(about.asOf).toISOString(), metricKey, metricLabel: d.title, value, sourceUrl: d.source.file ?? d.source.url, quality: "published" as const, previousValue: null, previousAsOf: null }];
  });
}
