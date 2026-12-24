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
 * The rows to draw now. A list that is only one row longer than `first` is
 * shown whole: a button that reveals a single row is not worth pressing.
 */
export function firstRows<T>(rows: readonly T[], expanded: boolean, first = FIRST_ROWS): { shown: readonly T[]; folds: boolean } {
  const folds = rows.length > first + 1;
  return { shown: folds && !expanded ? rows.slice(0, first) : rows, folds };
}

/** False for "—", "-", "" and the like: such a figure is left out, not drawn. */
export function hasFigure(value: string | number | null | undefined): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "number") return Number.isFinite(value);
  return !/^[\s\u2010-\u2015-]*$/.test(value);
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
