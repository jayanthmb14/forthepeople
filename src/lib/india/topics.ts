/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Which India figures are shown, and where. Pure (no database, no React);
 * the rows come from src/lib/india/indicators.ts. Tested in
 * tests/india-topics.test.ts.
 *
 * The rules, in one place, for every India page:
 *   • A row with no number is never shown, so no page can print an empty cell.
 *   • A topic with no figure and no text of its own is listed by name only.
 *   • A fact is shown once on a page (listTopics).
 *   • A state list compares one measure, in one unit, for one crop.
 */

import { isStandingFact } from "./figure-dates";
import type { IndiaModuleDef } from "./india-modules";

export interface IndicatorRow {
  moduleSlug: string;
  metricKey: string;
  /** English label as stored; the page prefers its translation. */
  metricLabel: string;
  value: number | null;
  unit: string | null;
  asOf: string;
  source: string;
  sourceUrl: string;
  quality: "published" | "derived" | "estimated";
  previousValue: number | null;
  previousAsOf: string | null;
}

/** An IndicatorRow known to hold a number. */
export type Figure = IndicatorRow & { value: number };

export interface SeriesPoint {
  date: string;
  value: number;
}

export interface ModuleSeries {
  metricKey: string;
  unit: string | null;
  source: string;
  sourceUrl: string;
  points: SeriesPoint[];
}

export interface StateValue {
  stateSlug: string;
  stateName: string;
  value: number;
  unit: string | null;
  asOf: string;
  source: string;
  sourceUrl: string;
}

export const hasValue = (r: IndicatorRow): r is Figure => r.value !== null && Number.isFinite(r.value);

/** Rows about the dataset itself, and one share whose state is not named. */
const NOT_A_FIGURE = /^(data_year|estimate_year|isfr_year|isfr_edition|top_producer_state_pct)$/;

/** Rows a page may show: a number, and a measure of something. */
export function figuresOf(rows: readonly IndicatorRow[]): Figure[] {
  return rows.filter(hasValue).filter((r) => !NOT_A_FIGURE.test(r.metricKey));
}

// ── Lists of topics ─────────────────────────────────────────────────

/** Explainers that have text of their own on their page. */
const HAS_TEXT: ReadonlySet<string> = new Set(["know-india-constitution"]);

/** Does this topic's page have something to show? */
export function hasContent(slug: string, rows: readonly IndicatorRow[]): boolean {
  return HAS_TEXT.has(slug) || figuresOf(rows).length > 0;
}

export interface ListedTopic {
  module: IndiaModuleDef;
  /** Null when every figure of this topic is already on the page, or it is text. */
  row: Figure | null;
}

/** Two rows with the same number and unit are the same fact (543 seats is stored twice). */
const factKey = (r: Figure) => `${r.value}|${r.unit === "count" ? "" : (r.unit ?? "")}`;

/** The row that best stands for a topic: a measure before a rank or a year. */
const byWeight = (r: Figure) => (r.unit === "rank" || r.unit === "year" ? 1 : 0);

/** The one figure that stands for a topic. */
export function headlineOf(rows: readonly IndicatorRow[]): Figure | undefined {
  return [...figuresOf(rows)].sort((a, b) => byWeight(a) - byWeight(b))[0];
}

/**
 * One line per topic: those with content (each with a figure not yet on the
 * page) and those without. `shown` holds figures already on the page. Data
 * topics pick first, so an explainer never takes a figure from the topic it
 * belongs to.
 */
export function listTopics(
  modules: readonly IndiaModuleDef[],
  rowsBySlug: Readonly<Record<string, IndicatorRow[]>>,
  shown: readonly Figure[] = [],
): { topics: ListedTopic[]; empty: IndiaModuleDef[] } {
  const used = new Set(shown.map(factKey));
  const rowsOf = (m: IndiaModuleDef) => rowsBySlug[m.slug] ?? [];
  const listed = modules.filter((m) => hasContent(m.slug, rowsOf(m)));
  const pick = new Map<string, Figure>();
  for (const m of [...listed].sort((a, b) => Number(a.contentType !== "data") - Number(b.contentType !== "data"))) {
    const free = figuresOf(rowsOf(m)).filter((r) => !used.has(factKey(r)));
    const row = headlineOf(free);
    if (!row) continue;
    pick.set(m.slug, row);
    used.add(factKey(row));
  }
  return {
    topics: listed.map((module) => ({ module, row: pick.get(module.slug) ?? null })),
    empty: modules.filter((m) => !hasContent(m.slug, rowsOf(m))),
  };
}

// ── One topic's page ────────────────────────────────────────────────

/** Codes inside `top_state_<code>_…` keys → slugs of the shared "states" messages. */
const STATE_CODE: Record<string, string> = {
  mh: "maharashtra",
  gj: "gujarat",
  tn: "tamil-nadu",
  rj: "rajasthan",
  kn: "karnataka",
  ka: "karnataka",
  up: "uttar-pradesh",
  pb: "punjab",
  wb: "west-bengal",
  mp: "madhya-pradesh",
  ap: "andhra-pradesh",
  dl: "delhi",
  tg: "telangana",
  mizoram: "mizoram",
  arunachal: "arunachal-pradesh",
  meghalaya: "meghalaya",
  manipur: "manipur",
  nagaland: "nagaland",
};

export interface StateFigure {
  stateSlug: string;
  row: Figure;
}

export interface TopicFigures {
  /** Figures shown as numbers, in stored order. */
  figures: Figure[];
  /** Three or more states on one measure; largest first. Never ranked: a list may skip a state. */
  states: { crop: "wheat" | "rice" | null; items: StateFigure[] } | null;
  /** `mix_pct_<part>` shares, with the size of each part when it is stored; largest first. */
  mix: { part: string; row: Figure; size: Figure | null }[];
}

export function topicFigures(rows: readonly IndicatorRow[]): TopicFigures {
  const all = figuresOf(rows);
  const byKey = new Map(all.map((r) => [r.metricKey, r]));

  const mixRows = all.filter((r) => r.metricKey.startsWith("mix_pct_"));
  const mix =
    mixRows.length >= 2
      ? mixRows
          .map((row) => {
            const part = row.metricKey.slice("mix_pct_".length);
            return { part, row, size: byKey.get(`${part}_capacity_gw`) ?? null };
          })
          .sort((a, b) => b.row.value - a.row.value)
      : [];

  const lists = new Map<string, StateFigure[]>();
  for (const row of all) {
    const code = /^top_state_([a-z]+)_/.exec(row.metricKey)?.[1];
    if (!code || !STATE_CODE[code]) continue;
    const measure = row.metricKey.slice(`top_state_${code}_`.length);
    lists.set(measure, [...(lists.get(measure) ?? []), { stateSlug: STATE_CODE[code], row }]);
  }
  const [measure, items] = [...lists].sort((a, b) => b[1].length - a[1].length)[0] ?? ["", []];
  const states =
    items.length >= 3
      ? {
          crop: measure.startsWith("wheat") ? ("wheat" as const) : measure.startsWith("rice") ? ("rice" as const) : null,
          items: items.sort((a, b) => b.row.value - a.row.value),
        }
      : null;

  const inPictures = new Set<Figure>([
    ...mix.flatMap((m) => (m.size ? [m.row, m.size] : [m.row])),
    ...(states?.items.map((s) => s.row) ?? []),
  ]);
  return { figures: all.filter((r) => !inPictures.has(r)), states, mix };
}

/** What is left of 100 after the published shares, or 0 when nothing worth naming is. */
export function mixRest(mix: TopicFigures["mix"]): number {
  const rest = 100 - mix.reduce((sum, m) => sum + m.row.value, 0);
  return rest >= 0.5 ? Math.round(rest * 100) / 100 : 0;
}

// ── Dates and sources ───────────────────────────────────────────────

/** "2026-08" in India (dates are stored at Indian midnight, so UTC is a day early). */
export function monthKey(iso: string): string {
  return new Date(new Date(iso).getTime() + 5.5 * 3_600_000).toISOString().slice(0, 7);
}

export const yearOf = (iso: string): string => monthKey(iso).slice(0, 4);

/**
 * The period a figure covers, when its source names one ("… Estimates 2025-26"
 * → "2025-26"). In brackets first: "Economic Survey 2025-26 (2024-25 final)" is
 * a 2024-25 figure. A yearly report's own year counts too: "SRS Statistical
 * Report 2024" came out in 2026 but is about 2024. Null: see namedMonth.
 */
export function periodOf(source: string): string | null {
  // No lookbehind: Safari before 16.4 cannot read it.
  const years = /(?:^|\D)(20\d\d-\d\d)(?!\d)/;
  const inBrackets = (source.match(/\([^)]*\)/g) ?? []).join(" ");
  return years.exec(inBrackets)?.[1] ?? years.exec(source)?.[1] ?? /, (20\d\d)\)?$/.exec(source)?.[1] ?? /\b(?:Statistical Report|Status of Tigers|ISFR) (20\d\d)\b/.exec(source)?.[1] ?? null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * The month a figure is about ("2026-07"), when its source names one that is
 * not the month it came out: "Telecom Subscription Data, end of July 2026" was
 * published in August. Null when the stored date already is that month.
 */
export function namedMonth(source: string, asOf: string): string | null {
  const named = [...source.matchAll(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (20\d\d)\b/g)].map((m) => `${m[2]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, "0")}`);
  return named.length === 1 && named[0] !== monthKey(asOf) ? named[0] : null;
}

/** Who published it, without the report's name: "CEA · Installed Capacity Report" → "CEA". */
export function shortSource(source: string): string {
  return source
    .split(/ · | via | \(|, | \/ | Installed Capacity/)[0]
    .replace(/ [A-Z]{2}(\.[A-Z0-9]+)+$/, "") // World Bank series codes
    .trim();
}

/** One state, one share of a mix, or a goal: shown in its chart, not in the list of updates. */
const PART_OF_A_CHART = /^(top_state|mix_pct)_|_target_/;

/** The figures with the newest source dates, each once, without facts whose date is only a check date. */
export function newestFigures(rowsBySlug: Readonly<Record<string, IndicatorRow[]>>, limit: number): Figure[] {
  return Object.values(rowsBySlug)
    .flatMap((rows) => figuresOf(rows))
    .filter((r) => !isStandingFact(r.metricKey) && !PART_OF_A_CHART.test(r.metricKey))
    .sort((a, b) => b.asOf.localeCompare(a.asOf))
    // Two topics can hold the same figure ("renewables, 243.49 GW").
    .filter((r, i, all) => all.findIndex((x) => x.value === r.value && x.unit === r.unit && x.asOf === r.asOf && x.source.split(" ")[0] === r.source.split(" ")[0]) === i)
    .slice(0, limit);
}

/** Rows that share a month, months newest first; the order inside a month is kept. */
export function groupByMonth<T extends { month: string }>(rows: readonly T[]): { month: string; rows: T[] }[] {
  const by = new Map<string, T[]>();
  for (const r of rows) by.set(r.month, [...(by.get(r.month) ?? []), r]);
  return [...by].sort((a, b) => b[0].localeCompare(a[0])).map(([month, list]) => ({ month, rows: list }));
}

/**
 * A group's topics under their small headings, in the order they first
 * appear. A heading needs at least two topics; the others share one list
 * without a heading, at the end.
 */
export function groupBySubGroup(topics: readonly ListedTopic[]): { subGroup: string | null; topics: ListedTopic[] }[] {
  const by = new Map<string | null, ListedTopic[]>();
  for (const x of topics) {
    const g = x.module.subGroup;
    const key = g && topics.filter((y) => y.module.subGroup === g).length > 1 ? g : null;
    by.set(key, [...(by.get(key) ?? []), x]);
  }
  return [...by].sort((a, b) => Number(a[0] === null) - Number(b[0] === null)).map(([subGroup, list]) => ({ subGroup, topics: list }));
}
