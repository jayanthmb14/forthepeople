/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * One stored figure as words: name, value with its unit, date and source.
 * Every India page writes its figures through here, so none can lose its
 * unit, date or source.
 */

import { isStandingFact } from "@/lib/india/figure-dates";
import { nameKey } from "@/lib/name-key";
import { namedMonth, periodOf, shortSource, type Figure } from "@/lib/india/topics";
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

/** When a figure is about: the period or month its source names, else the source's date (`day`: with the day). */
export function whenText(locale: string, row: { source: string; asOf: string }, day = false): string {
  const month = namedMonth(row.source, row.asOf);
  return periodOf(row.source) ?? (day && !month ? fmtDate(locale, row.asOf) : fmtDate(locale, month ? `${month}-15T00:00:00Z` : row.asOf, { month: "short", year: "numeric" }));
}

/** Who published a figure, in the reader's language; a publisher without a translation keeps its own name. */
export function sourceText(t: Tr, source: string): string {
  const name = shortSource(source);
  const key = `source.${nameKey(name)}`;
  return t.has(key) ? t(key) : name;
}

const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Does a label only repeat the words beside it? "Lok Sabha", "543 seats", "Lok Sabha seats". */
export function onlyRepeats(label: string, ...beside: string[]): boolean {
  const said = new Set(beside.flatMap(wordsOf));
  return wordsOf(label).every((w) => said.has(w));
}

/**
 * @param t   translator for "page_india" (units, "checked")
 * @param tm  translator for "page_india-module" (metric names)
 */
export function figureText(t: Tr, tm: Tr, locale: string, row: Figure): FigureText {
  const key = `metric.${row.moduleSlug}.${row.metricKey}`;
  return {
    ...(tm.has(key) ? { label: tm(key) } : { label: row.metricLabel, labelLang: "en" as const }),
    value: formatIndicatorText(t, locale, row.value, row.unit),
    when: isStandingFact(row.metricKey) ? t("checked", { date: fmtDate(locale, row.asOf, { month: "short", year: "numeric" }) }) : whenText(locale, row),
    source: sourceText(t, row.source),
  };
}
