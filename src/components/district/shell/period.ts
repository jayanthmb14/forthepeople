/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The period a dataset is for ("2024-25", "Census 2011"), in the reader's
// language. Used under the title (StaleDataNotice) and in "How we know this".

import type { DatasetFreshness } from "@/lib/freshness";

/** `t` reads the page_verify messages. Null when the dataset has no period. */
export function periodText(
  d: Pick<DatasetFreshness, "period" | "periodKind">,
  t: (key: "periodFy" | "periodCensus", values: Record<string, string>) => string,
): string | null {
  if (!d.period) return null;
  if (d.periodKind === "fy") return t("periodFy", { period: d.period });
  // "Census 2011" is stored in English.
  const census = /^Census (\d{4})$/.exec(d.period);
  return census ? t("periodCensus", { year: census[1] }) : d.period;
}
