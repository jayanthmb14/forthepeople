/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * One stored figure as words: name, value with its unit, date and source.
 * Every India page writes its figures through here, so none can lose its
 * unit, date or source.
 */

import { isStandingFact } from "@/lib/india/figure-dates";
import { periodOf, shortSource, type Figure } from "@/lib/india/topics";
import { fmtDate, formatIndicatorText } from "./format";
import type { Tr } from "./i18n";

export interface FigureText {
  label: string;
  /** "en" when the label has no translation yet. */
  labelLang?: "en";
  value: string;
  /** "2025-26", "Aug 2026" or "checked Sep 2026". */
  when: string;
  source: string;
}

/**
 * @param t   translator for "page_india" (units, "checked")
 * @param tm  translator for "page_india-module" (metric names)
 */
export function figureText(t: Tr, tm: Tr, locale: string, row: Figure): FigureText {
  const key = `metric.${row.moduleSlug}.${row.metricKey}`;
  const month = fmtDate(locale, row.asOf, { month: "short", year: "numeric" });
  return {
    ...(tm.has(key) ? { label: tm(key) } : { label: row.metricLabel, labelLang: "en" as const }),
    value: formatIndicatorText(t, locale, row.value, row.unit),
    when: isStandingFact(row.metricKey) ? t("checked", { date: month }) : (periodOf(row.source) ?? month),
    source: shortSource(row.source),
  };
}
