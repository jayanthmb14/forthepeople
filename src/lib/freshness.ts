/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
//  Dataset freshness — pure helpers shared by /api/data/freshness, the
//  StaleDataNotice at the top of a module page and the VerifyPanel at the
//  bottom. No database, no React: safe to unit test (tests/freshness.test.ts).
// ═══════════════════════════════════════════════════════════════════════
//
//  A district page shows one or more DATASETS (Dams & rivers: dam levels +
//  canal releases). Each dataset has:
//    dataDate     the date the data describes (reading time, publish date,
//                 start of the financial year, end of the calendar year)
//    lastChecked  when we last collected or edited it
//    rows         how many rows we hold for this district (0 = not collected)
//  and a rule (registry MODULE_FRESHNESS, or its own for secondary datasets).
//
//  Status:
//    current        newer than the rule's maxAgeHours
//    late           older — the page says "This data is N days old …"
//    unknown        rows exist but no date ("date not published by the source")
//    not_collected  nothing for this district
//    reference      guides and templates written by our team; never stale

import {
  MODULE_FRESHNESS,
  type CollectMethod,
  type FreshnessRule,
  type UpdateEvery,
} from "@/lib/constants/sidebar-modules";
import { calendarDaysAgoIST } from "@/lib/utils/timeAgo";

export type DatasetStatus = "current" | "late" | "unknown" | "not_collected" | "reference";

/** How a dataset's period reads: "FY 2025-26", "2024", "Census 2011". */
export type PeriodKind = "fy" | "year" | "dataset";

/** One dataset on a district page, as returned by /api/data/freshness. */
export interface DatasetFreshness {
  /** Sidebar module slug the dataset belongs to. */
  module: string;
  /** Dataset key (message key `page_verify.dataset.<key>`). */
  key: string;
  /** The module's main dataset (drives the stale notice and the menus). */
  primary: boolean;
  rows: number;
  /** ISO date the data describes, or null when unknown. */
  dataDate: string | null;
  /** Period label shown instead of a date for yearly data ("2025-26", "2024", "Census 2011"). */
  period: string | null;
  periodKind: PeriodKind | null;
  /** ISO time we last collected or edited it, or null. */
  lastChecked: string | null;
  maxAgeHours: number | null;
  every: UpdateEvery;
  method: CollectMethod;
  /** Some figures are estimates (the source row says so). */
  estimate: boolean;
  status: DatasetStatus;
  ageDays: number | null;
  ageHours: number | null;
  /** Whole days past the expected maximum age (late only); 0 = late by less than a day. */
  lateByDays: number | null;
}

const HOUR = 1;
const DAY = 24 * HOUR;
const YEAR = 365 * DAY;

/** Written or typed-in lists with no source date: never stale, never "current". */
const REFERENCE_RULE: FreshnessRule = { maxAgeHours: null, every: "onChange", method: "manual" };

/**
 * Every dataset the freshness API reports, grouped by module, main dataset
 * first. Secondary datasets carry their own rule; main datasets use the
 * module's rule from the registry. Pages whose content does not depend on
 * one table ("What you can do": written guidance + news) have none.
 */
export const DATASETS: ReadonlyArray<{ key: string; module: string; rule?: FreshnessRule }> = [
  { key: "news", module: "news" },
  { key: "alerts", module: "alerts" },
  { key: "weather", module: "weather" },
  { key: "rainfall", module: "weather", rule: { maxAgeHours: 2 * YEAR, every: "yearly", method: "manual" } },
  { key: "rtiTemplates", module: "file-rti" },
  { key: "rti", module: "rti" },
  { key: "leaders", module: "leadership" },
  { key: "elections", module: "elections" },
  // The dates of the next Lok Sabha, Assembly and local elections.
  { key: "electionDates", module: "elections", rule: { maxAgeHours: null, every: "election", method: "manual" } },
  { key: "panchayats", module: "gram-panchayat" },
  { key: "courts", module: "courts" },
  { key: "crime", module: "police" },
  { key: "traffic", module: "police", rule: { maxAgeHours: 400 * DAY, every: "monthly", method: "manual" } },
  { key: "stations", module: "police", rule: { maxAgeHours: null, every: "onChange", method: "manual" } },
  { key: "budget", module: "finance" },
  { key: "projects", module: "infrastructure" },
  { key: "tenders", module: "tenders" },
  // Hand-typed lists with no check date: @updatedAt moves on any bulk edit
  // (one clean-up pass on 28 Sep 2026 made March seed schemes and
  // industries read "current"), so it is not one (Sept 2026 audit).
  // Reference lists until a real checked-at column exists.
  { key: "industries", module: "industries", rule: REFERENCE_RULE },
  { key: "schemes", module: "schemes", rule: REFERENCE_RULE },
  { key: "housing", module: "housing" },
  { key: "services", module: "services", rule: REFERENCE_RULE },
  { key: "offices", module: "offices", rule: REFERENCE_RULE },
  { key: "exams", module: "exams" },
  { key: "jjm", module: "jjm" },
  { key: "dams", module: "water" },
  { key: "canals", module: "water", rule: { maxAgeHours: 30 * DAY, every: "weekly", method: "manual" } },
  { key: "power", module: "power" },
  { key: "buses", module: "transport" },
  { key: "trains", module: "transport", rule: { maxAgeHours: YEAR, every: "onChange", method: "manual" } },
  { key: "health", module: "health" },
  { key: "schools", module: "schools" },
  { key: "mandi", module: "crops" },
  { key: "advice", module: "farm" },
  { key: "soil", module: "farm", rule: { maxAgeHours: 3 * YEAR, every: "yearly", method: "manual" } },
  { key: "census", module: "population" },
  { key: "famous", module: "famous-personalities" },
];

const FALLBACK_RULE: FreshnessRule = { maxAgeHours: null, every: "onChange", method: "manual" };

/** The rule for a dataset: its own, else its module's. */
export function ruleFor(key: string): FreshnessRule {
  const d = DATASETS.find((x) => x.key === key);
  if (!d) return FALLBACK_RULE;
  return d.rule ?? MODULE_FRESHNESS[d.module] ?? FALLBACK_RULE;
}

/** True when `key` is the first (main) dataset of its module. */
export function isPrimary(key: string): boolean {
  const d = DATASETS.find((x) => x.key === key);
  if (!d) return false;
  return DATASETS.find((x) => x.module === d.module)?.key === key;
}

/**
 * Does a topic have something to show for this district? The ONE answer
 * for the tabs, "All topics", the overview, search and the page's own
 * notice. It looks at every dataset of the topic, not only the main one
 * (Bengaluru's police page has stations but no crime figures). Topics with
 * no dataset (maps, guides, our own pages) always do; so does everything
 * while the facts are still loading.
 */
export function topicHasContent(slug: string, datasets: readonly Pick<DatasetFreshness, "module" | "status">[]): boolean {
  const own = datasets.filter((d) => d.module === slug);
  return own.length === 0 || own.some((d) => d.status !== "not_collected");
}

/**
 * Start of an Indian financial year: "2025-26", "2025-2026" or "FY 2025-26"
 * → 1 April 2025 (UTC). null when the text has no year.
 */
export function fyStartDate(fy: string | null | undefined): Date | null {
  if (!fy) return null;
  const m = /(\d{4})/.exec(fy);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), 3, 1));
}

/**
 * The later of two financial years ("2025-26" vs "2026-27"), by the date
 * each starts; either may be missing. A tie keeps the first.
 */
export function newerFy(a: string | null | undefined, b: string | null | undefined): string | null {
  const da = fyStartDate(a);
  const db = fyStartDate(b);
  if (!da) return db ? (b ?? null) : (a ?? b ?? null);
  if (!db) return a ?? null;
  return db.getTime() > da.getTime() ? (b ?? null) : (a ?? null);
}

/** 31 December of a calendar year (UTC); null for a missing year. */
export function yearEndDate(year: number | null | undefined): Date | null {
  if (year === null || year === undefined || !Number.isFinite(year)) return null;
  return new Date(Date.UTC(year, 11, 31));
}

export interface Judgement {
  status: DatasetStatus;
  ageDays: number | null;
  ageHours: number | null;
  lateByDays: number | null;
}

/**
 * Decide a dataset's status.
 *
 * @param rows          rows we hold for this district
 * @param dataDate      the date the data describes (null = unknown)
 * @param rule          the dataset's freshness rule
 * @param notCollected  force "not collected" (e.g. tenders switched off for the district)
 */
export function judgeDataset({
  rows,
  dataDate,
  rule,
  notCollected = false,
  now = new Date(),
}: {
  rows: number;
  dataDate: Date | null;
  rule: FreshnessRule;
  notCollected?: boolean;
  now?: Date;
}): Judgement {
  if (notCollected || rows <= 0) return { status: "not_collected", ageDays: null, ageHours: null, lateByDays: null };
  const ageHours = dataDate ? Math.max(0, (now.getTime() - dataDate.getTime()) / 3_600_000) : null;
  // Calendar days, as every other "N days old" on the site counts them.
  const ageDays = calendarDaysAgoIST(dataDate, now.getTime());
  if (rule.maxAgeHours === null) return { status: "reference", ageDays, ageHours, lateByDays: null };
  if (ageHours === null) return { status: "unknown", ageDays: null, ageHours: null, lateByDays: null };
  if (ageHours > rule.maxAgeHours) {
    return { status: "late", ageDays, ageHours, lateByDays: Math.floor((ageHours - rule.maxAgeHours) / 24) };
  }
  return { status: "current", ageDays, ageHours, lateByDays: null };
}

/**
 * The same dataset judged at another moment. The site is served as files, so
 * the status inside one is as old as the file: without this, "no warnings
 * right now" would stay on the alerts page for as long as updates are broken.
 * A dataset that was already late stays late, whatever made it so.
 */
export function rejudged(d: DatasetFreshness, now: Date = new Date()): DatasetFreshness {
  if (d.status === "not_collected" || !d.dataDate) return d;
  const j = judgeDataset({ rows: d.rows, dataDate: new Date(d.dataDate), rule: d, now });
  if (d.status === "late" && j.status !== "late") return { ...d, ageDays: j.ageDays, ageHours: j.ageHours };
  return { ...d, ...j };
}

/**
 * Election results are behind when a Lok Sabha or Assembly election has
 * declared results AFTER the newest result year we hold (Sept 2026 audit:
 * Kolkata and Chennai said "2024 · On time" although both states voted in
 * April 2026). Returns the whole days since that result date (at least 1),
 * or null when the results we hold are not behind.
 */
export function electionResultsBehind(
  newestResultYear: number | null,
  lastResultDate: Date | null,
  now: Date = new Date(),
): number | null {
  if (!lastResultDate || lastResultDate.getTime() > now.getTime()) return null;
  if (newestResultYear !== null && lastResultDate.getUTCFullYear() <= newestResultYear) return null;
  return Math.max(1, Math.floor((now.getTime() - lastResultDate.getTime()) / 86_400_000));
}

/**
 * How complete and how fresh a district is, counted in topics: the one
 * count the site shows ("19 of 25 topics have data, 2 are out of date").
 * Topics with no dataset of their own (maps, guides, our own pages) are
 * not counted. A topic goes by its main dataset, or the first one it has.
 */
export function topicSummary(datasets: readonly Pick<DatasetFreshness, "module" | "status" | "primary">[]): {
  topics: number;
  withData: number;
  late: number;
} {
  const topics = [...new Set(datasets.map((d) => d.module))];
  const main = topics
    .map((slug) => {
      const held = datasets.filter((d) => d.module === slug && d.status !== "not_collected");
      return held.find((d) => d.primary) ?? held[0];
    })
    .filter((d) => d !== undefined);
  return { topics: topics.length, withData: main.length, late: main.filter((d) => d.status === "late").length };
}
