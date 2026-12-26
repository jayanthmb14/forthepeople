/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Small pure rules the shared components follow (tests/kit-logic.test.ts).
import { Children, cloneElement, isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";

/** How many rows a list shows before "Show all N". */
export const FIRST_ROWS = 6;

/**
 * The rows to draw now. A list with up to three rows more than `first` is
 * shown whole: a button that reveals two or three rows is not worth pressing.
 */
export function firstRows<T>(rows: readonly T[], expanded: boolean, first = FIRST_ROWS): { shown: readonly T[]; folds: boolean } {
  const folds = rows.length > first + 3;
  return { shown: folds && !expanded ? rows.slice(0, first) : rows, folds };
}

/** False for "—", "-", "" and the like: such a figure is left out, not drawn. */
export function hasFigure(value: string | number | null | undefined): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "number") return Number.isFinite(value);
  return !/^[\s\u2010-\u2015-]*$/.test(value);
}

// Month names in the three languages. The Indian ones are stems, so a case
// ending may follow, but long enough not to be another word ("ಜನ" is people).
const MONTH =
  "(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|मई|ಮೇ)(?![\\p{L}\\p{M}])|जनव|फ़र|फर|मार्च|अप्रै|जून|जुल|अगस्|सितं|सितम्|अक्तू|अक्टू|नवं|नवम्|दिसं|दिसम्|ಜನವ|ಫೆಬ್ರ|ಮಾರ್ಚ್|ಏಪ್ರಿ|ಜೂನ್|ಜುಲೈ|ಆಗಸ್|ಸೆಪ್ಟೆಂ|ಅಕ್ಟೋ|ನವೆಂ|ಡಿಸೆಂ)";
const MONTH_AFTER = new RegExp(`^\\s?${MONTH}`, "u");
// No lookbehind in these two: Safari before 16.4 cannot read a script that has one.
const MONTH_BEFORE = new RegExp(`(?:^|[^\\p{L}\\p{M}])${MONTH}[\\p{L}\\p{M}]*\\s?$`, "u");
// A number with its sign and unit: "₹ 34,000", "62%", "₹12.5 Cr", "1:27".
// The first group is what may stand before it: with "₹" anything, else no letter, digit, "-" or "/".
const FIGURE = /(^|₹\s?|[^\p{L}\p{N}\-/])\d+(?:[.,:]\d+)*(?![\p{L}\p{N}\-/])(?:\s?(?:%|°C?|lakh|crore|Cr|L|km|mm|लाख|करोड़|ಲಕ್ಷ|ಕೋಟಿ)(?![\p{L}\p{M}]))?/gu;

/**
 * Cuts a sentence into plain text and its figures, so "In simple words" can
 * show the figures in bold. Dates and years are not figures: "24 Dec", "2011"
 * and "2024-25" stay plain.
 */
export function splitFigures(text: string): { text: string; figure: boolean }[] {
  const out: { text: string; figure: boolean }[] = [];
  let at = 0;
  for (const m of text.matchAll(FIGURE)) {
    const before = m[1].startsWith("₹") ? "" : m[1];
    const start = m.index + before.length;
    const figure = m[0].slice(before.length);
    const end = start + figure.length;
    const isYear = /^(?:19|20)\d\d$/.test(figure);
    if (isYear || MONTH_AFTER.test(text.slice(end)) || MONTH_BEFORE.test(text.slice(0, start))) continue;
    if (start > at) out.push({ text: text.slice(at, start), figure: false });
    out.push({ text: figure, figure: true });
    at = end;
  }
  if (at < text.length) out.push({ text: text.slice(at), figure: false });
  return out;
}

/** "Dr. Kumara M" → "KM": the first letters of the first and last word, without titles. */
export function initialsOf(name: string): string {
  const words = name
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^\p{L}\p{M}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !/^(?:dr|mr|mrs|ms|shri|sri|smt|prof|justice|ias|ips|kas|kps)$/i.test(w));
  // A letter with its vowel sign, but without a sign that joins it to the next letter.
  const first = (w: string | undefined) => (w?.match(/\p{L}\p{M}*/u)?.[0] ?? "").replace(/[\u094d\u0ccd]$/, "");
  return (first(words[0]) + (words.length > 1 ? first(words[words.length - 1]) : "")).toUpperCase();
}

/**
 * Who says how old the data is, so the header never gives two ages.
 * `old` / `unknown`: the page's own notice. `fresh`: the page checked its date
 * against its own limit, so nothing more is said. `record`: the page set no
 * limit; the topic's freshness record speaks (StaleDataNotice).
 */
export function headerAge(date: { given: unknown; daysOld: number | null; maxAgeDays?: number }): "old" | "unknown" | "fresh" | "record" {
  if (date.maxAgeDays === undefined) return "record";
  if (date.given === null) return "unknown";
  if (date.daysOld === null) return "record";
  return date.daysOld > date.maxAgeDays ? "old" : "fresh";
}

/** A chart's table is read out in full up to this many rows; longer ones are
 *  opened with the "Table view" button instead. */
export const TEXT_ROWS_MAX = 40;

export function readsAsText(rows: number): boolean {
  return rows > 0 && rows <= TEXT_ROWS_MAX;
}

const SERIES = new Set(["Bar", "Line", "Area", "Pie", "RadialBar", "Scatter"]);

function nameOf(el: ReactElement): string | undefined {
  return (el.type as { displayName?: string }).displayName;
}

/**
 * Prepares a Recharts tree passed as JSX: the series do not animate, and the
 * chart is not a keyboard stop of its own (ChartCard names it and gives a
 * table instead). Everything else is returned as it came.
 */
export function calmChart(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return Children.map(node, calmChart);
  if (!isValidElement<{ children?: ReactNode; accessibilityLayer?: boolean }>(node)) return node;
  if (SERIES.has(nameOf(node) ?? "")) {
    return cloneElement(node as ReactElement<{ isAnimationActive?: boolean }>, { isAnimationActive: false });
  }
  const kids = node.props.children;
  if (kids === undefined || typeof kids === "function") return node;
  const isChart = typeof node.type !== "string" && Children.toArray(kids).some((k) => isValidElement(k) && SERIES.has(nameOf(k) ?? ""));
  const extra = isChart ? { accessibilityLayer: false } : {};
  return Array.isArray(kids)
    ? cloneElement(node, extra, ...kids.map((k) => calmChart(k)))
    : cloneElement(node, extra, calmChart(kids));
}
