/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Checked facts that change once a year or less: ground water, forest,
// family health, jobs, state budgets, holidays … Each was read from the
// official document twice (Obsidian notes 83-86) and lives in the repository
// (src/data/facts), so the pages need no database, collector or paid service.
//
// SERVER ONLY by habit: the files are ~700 KB. A page.tsx (server component)
// picks the few figures it shows and passes them to its view as props; a
// "use client" file imports types from here, never values
// (tests/facts.test.ts checks that).
//
// To update a figure: change its row, its `ref`, and the dataset's `asOf`.

import environment from "@/data/facts/environment.json";
import family from "@/data/facts/family.json";
import money from "@/data/facts/money.json";
import stateFacts from "@/data/facts/state.json";
import climate from "@/data/facts/climate-years.json";
import { rankOf, SURVEY_TOLERANCE, type GoodDirection, type Tolerance } from "./verdict";

export type FactLevel = "district" | "state" | "india";

export interface FactRow {
  level: FactLevel;
  /** The registry's slug of the district or state; "india" for the country. */
  slug: string;
  /** The name as the source prints it. */
  area: string;
  metric: string;
  label: string;
  value: number | string;
  /** Page, table and row in the source. */
  ref?: string;
  /** Where this row was read, when it is not the dataset's own file. */
  url?: string;
  unit?: string;
  asOf?: string;
  period?: string;
  note?: string;
  smallSample?: boolean;
  party?: string;
  since?: string;
  weekday?: string;
  /** The place inside the district that the source prints (protected monuments). */
  locality?: string;
}

export interface FactDataset {
  id: string;
  title: string;
  question: string;
  source: { name: string; url: string; file?: string; published?: string };
  asOf: string;
  unit: string;
  goodDirection: GoodDirection;
  plain: string;
  caution?: string;
  missing?: string[];
  rows: FactRow[];
}

export const FACT_DATASETS = [...environment, ...family, ...money, ...stateFacts] as unknown as FactDataset[];
const BY_ID = new Map(FACT_DATASETS.map((d) => [d.id, d]));

export function factDataset(id: string): FactDataset {
  const d = BY_ID.get(id);
  if (!d) throw new Error(`no fact dataset "${id}"`);
  return d;
}

/** Rows of one place, in the order of the source. */
export function factRows(id: string, level: FactLevel, slug: string, metric?: string): FactRow[] {
  return factDataset(id).rows.filter((r) => r.level === level && r.slug === slug && (!metric || r.metric === metric));
}

/** One figure of a place, or null. Never 0 for "not known". */
export function factNumber(id: string, level: FactLevel, slug: string, metric: string): number | null {
  const v = factRows(id, level, slug, metric)[0]?.value;
  return typeof v === "number" ? v : null;
}

/** Names of the parts of a district that a source counts apart (page_facts "area.*"). */
export type AreaKey = "mumbai-city" | "mumbai-suburban";
const areaKey = (r: FactRow): AreaKey => (/sub/i.test(r.area) ? "mumbai-suburban" : "mumbai-city");

export interface FactSource {
  name: string;
  url: string;
  asOf: string;
}

/** The dataset's source, for `FactNotes`. The link is the document itself when we have it. */
export function factSource(id: string, row?: Pick<FactRow, "url" | "asOf" | "period">): FactSource {
  const d = factDataset(id);
  return { name: d.source.name, url: row?.url ?? d.source.file ?? d.source.url, asOf: row?.asOf ?? row?.period ?? d.asOf };
}

/** A district beside its state and India. Plain data: safe to pass to a client component. */
export interface Comparison {
  id: string;
  metric: string;
  good: GoodDirection;
  tolerance: Tolerance;
  /** Mostly one; Mumbai has two where the source counts City and Suburban apart (never add them). */
  here: { area: AreaKey | null; value: number; smallSample?: boolean }[];
  state: number | null;
  india: number | null;
  /** Place of the state among all states and union territories with a figure; 1 = best. */
  stateRank: { n: number; of: number } | null;
  source: FactSource;
}

const toleranceOf = (id: string): Tolerance => (id.startsWith("nfhs") ? SURVEY_TOLERANCE : { share: 0.05 });

export function compareFact(id: string, metric: string, stateSlug: string, districtSlug?: string): Comparison {
  const d = factDataset(id);
  const numbers = (level: FactLevel, slug: string) => factRows(id, level, slug, metric).filter((r): r is FactRow & { value: number } => typeof r.value === "number");
  const here = districtSlug ? numbers("district", districtSlug) : [];
  const state = numbers("state", stateSlug)[0]?.value ?? null;
  const all = d.rows.filter((r) => r.level === "state" && r.metric === metric && typeof r.value === "number").map((r) => r.value as number);
  return {
    id,
    metric,
    good: d.goodDirection,
    tolerance: toleranceOf(id),
    here: here.map((r) => ({ area: here.length > 1 ? areaKey(r) : null, value: r.value, ...(r.smallSample ? { smallSample: true } : {}) })),
    state,
    india: numbers("india", "india")[0]?.value ?? null,
    // A place among a handful of states says nothing: only when most of the 36 have a figure.
    stateRank: state === null || all.length < 30 ? null : rankOf(state, all, d.goodDirection),
    source: factSource(id, here[0]),
  };
}

export interface ClimateYear { y: number; mean: number; hot: number; rain: number }
/** Every year since 1960 at the district's main town, from the ERA5 weather model. */
export function climateYears(districtSlug: string): ClimateYear[] {
  return (climate as Record<string, { years: ClimateYear[] }>)[districtSlug]?.years ?? [];
}

/** An average year of 1961 to 1970 and one of 2016 to 2025. */
export interface ThenNow { then: number; now: number }

/**
 * Then and now, from the years themselves and NOT rounded: a difference of two
 * rounded averages can be 0.1 off. Round where it is shown.
 */
export function climateChange(districtSlug: string): Record<"mean" | "hot" | "rain", ThenNow> | null {
  const years = climateYears(districtSlug);
  const span = (from: number, to: number) => years.filter((x) => x.y >= from && x.y <= to);
  const [then, now] = [span(1961, 1970), span(2016, 2025)];
  if (then.length < 10 || now.length < 10) return null;
  const pair = (key: "mean" | "hot" | "rain"): ThenNow => {
    // Sums of tenths stay exact to six places; without this 43.5 could become 43.499….
    const average = (list: ClimateYear[]) => Math.round((list.reduce((sum, x) => sum + x[key], 0) / list.length) * 1e6) / 1e6;
    return { then: average(then), now: average(now) };
  };
  return { mean: pair("mean"), hot: pair("hot"), rain: pair("rain") };
}
