/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// District report card: a 0-100 score over 10 areas
//
// NOT SHOWN ANYWHERE (Dec 2026 audit, code-01). About half of the measures
// had no data and were filled with neutral 40-70 point placeholders, and
// some scored the length of lists we typed ourselves, so every district
// came out between 47 and 57: the grade described our gaps, not the
// district. The job still computes and stores it, with these rules:
//   - only measured items are scored; an item with no data has score null;
//   - counts of rows we typed (leaders, stations, offices, services,
//     schemes, projects) are never a score;
//   - breakdown.dataCoverage says how many items were measured, and
//     `ready` whether that is enough (REPORT_CARD_MIN_MEASURED) for a page
//     to show the grade again, beside "based on N of M measures".
// ═══════════════════════════════════════════════════════════
import { prisma } from "./db";
import { Prisma } from "@/generated/prisma";
import {
  JJM_DISTRICT_TOTAL,
  LOCAL_INFRA,
  NJDG_COURTSTAT,
  NOT_FROM_NEWS,
  NOT_FROM_NEWS_OPTIONAL,
  SHOWN_BUDGET_ALLOCATION,
  SHOWN_CRIME,
  VERIFIED_PANCHAYAT,
  shownCropPrices,
} from "@/lib/data-filters";
import { withPublishedSpend } from "@/lib/money/budget-shown";
import { readDistrictSnapshot } from "@/scraper/lib/district-snapshot";
import type { UdiseSnapshotData } from "@/scraper/lib/udise";
import type { CensusHistoryRow } from "@/lib/census-2011";
import { loadCensus2011 } from "@/lib/census-2011-db";
import { projectStage } from "@/lib/civic/project-facts";

const WEIGHTS = {
  governance: 15,
  education: 12,
  health: 12,
  infrastructure: 12,
  waterSanitation: 10,
  economy: 10,
  safety: 10,
  agriculture: 8,
  digitalAccess: 5,
  citizenWelfare: 6,
} as const;

type WeightMap = Record<keyof typeof WEIGHTS, number>;

/** Census urban share (%) below which a district is weighted as rural. */
const RURAL_BELOW_URBAN_PCT = 40;
/** Census urban share (%) from which a district is weighted as a metro (all-city districts). */
const METRO_FROM_URBAN_PCT = 90;
/** Population (Census 2011) from which a district is weighted as a metro. */
const METRO_FROM_POPULATION = 5_000_000;

/**
 * Which weights a district gets (getAdjustedWeights), from its Census 2011
 * row. The urban share decides first — Mandya has 1.8 million people but
 * is 83 % rural, so population alone called it "urban" (Sept 2026 audit):
 *   urban share < 40 %                        → rural
 *   urban share ≥ 90 % or population > 5 M    → metro
 *   otherwise                                 → urban
 * Without an urban share, the old rule: > 5 M metro, > 1 M urban,
 * density > 500 per km² semi-urban, else rural.
 */
export function getDistrictType(
  population?: number | null,
  density?: number | null,
  urbanPct?: number | null,
): "metro" | "urban" | "semi-urban" | "rural" {
  if (typeof urbanPct === "number" && Number.isFinite(urbanPct)) {
    if (urbanPct < RURAL_BELOW_URBAN_PCT) return "rural";
    if (urbanPct >= METRO_FROM_URBAN_PCT || (population ?? 0) > METRO_FROM_POPULATION) return "metro";
    return "urban";
  }
  if (population && population > METRO_FROM_POPULATION) return "metro";
  if (population && population > 1_000_000) return "urban";
  if (density && density > 500) return "semi-urban";
  return "rural";
}

// Adjust category weights slightly based on district type (always sums to 100)
function getAdjustedWeights(districtType: string): WeightMap {
  if (districtType === "metro") {
    return { governance: 15, education: 12, health: 12, infrastructure: 13,
      waterSanitation: 10, economy: 10, safety: 10, agriculture: 5,
      digitalAccess: 7, citizenWelfare: 6 };
  }
  if (districtType === "rural") {
    return { governance: 15, education: 12, health: 12, infrastructure: 9,
      waterSanitation: 12, economy: 10, safety: 10, agriculture: 11,
      digitalAccess: 3, citizenWelfare: 6 };
  }
  // urban / semi-urban: use base weights
  return { ...WEIGHTS };
}

interface SubMetric {
  value: number;
  max: number;
  /** 0-100, or null when nothing was measured (never a stand-in number). */
  score: number | null;
  label: string;
  /** True when no data backs this measure; it is then left out of every score. */
  noData?: true;
}

interface CategoryResult {
  /** Average of the measured items, or null when none was measured. */
  score: number | null;
  subMetrics: Record<string, SubMetric>;
}

/** Share of the measures that must be real before a page may show the grade. */
export const REPORT_CARD_MIN_MEASURED = 0.7;

/** A measure with no data behind it. */
function notMeasured(label: string): SubMetric {
  return { value: 0, max: 0, score: null, label, noData: true };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** One area: the average of its measured items only (null when there are none). */
export function categoryResult(subMetrics: Record<string, SubMetric>): CategoryResult {
  const scores = Object.values(subMetrics).flatMap((m) => (m.noData || m.score === null ? [] : [m.score]));
  return { score: scores.length > 0 ? round1(scores.reduce((a, b) => a + b, 0) / scores.length) : null, subMetrics };
}

/** The weighted average of the areas that have a score; an area without one gives up its weight. */
export function overallOf(categories: Record<string, { score: number | null }>, weights: Record<string, number>): number | null {
  let points = 0;
  let weight = 0;
  for (const [key, c] of Object.entries(categories)) {
    if (c.score === null) continue;
    points += c.score * (weights[key] ?? 0);
    weight += weights[key] ?? 0;
  }
  return weight > 0 ? Math.round((points / weight) * 100) / 100 : null;
}

/** Names of the measures that were really measured ("education.literacy"), sorted. */
export function measuredKeys(breakdown: unknown): string[] {
  if (!breakdown || typeof breakdown !== "object") return [];
  const out: string[] = [];
  for (const [area, value] of Object.entries(breakdown as Record<string, unknown>)) {
    const subs = value && typeof value === "object" ? (value as { subMetrics?: Record<string, SubMetric> }).subMetrics : undefined;
    for (const [key, m] of Object.entries(subs ?? {})) if (!m.noData) out.push(`${area}.${key}`);
  }
  return out.sort();
}

/**
 * How the score moved since the last run. Only when both runs measured the
 * same things: a new dataset on our side is not a better or worse district.
 */
export function scoreTrend(
  previous: { score: number; measured: readonly string[] } | null,
  current: { score: number; measured: readonly string[] },
): "improving" | "stable" | "declining" | null {
  if (!previous || previous.measured.join("|") !== current.measured.join("|")) return null;
  const change = current.score - previous.score;
  return change > 2 ? "improving" : change < -2 ? "declining" : "stable";
}

/**
 * What several categories share, read once per district: the checked
 * Census 2011 row (population, literacy, density — Sept 2026 audit:
 * District.population / literacy were typed constants, Mandya's literacy
 * was Mysuru's), the newest dam readings and the checked panchayat rows.
 */
interface Shared {
  census: CensusHistoryRow | null;
  dams: Array<{ storagePct: number }>;
  gps: Array<{ roadConnected: boolean | null; fundsUtilized: number | null }>;
}

/**
 * Share of the district's schools with a working toilet and a library or
 * reading corner, from UDISE+ (each part weighted by its schools). Null
 * when UDISE+ has no figures. The hand-seeded School rows' hasToilets /
 * hasLibrary were mostly empty, which scored four districts 0 %.
 */
export function udiseSchoolInfraPct(udise: UdiseSnapshotData | null): number | null {
  if (!udise) return null;
  let weighted = 0;
  let schools = 0;
  for (const p of udise.parts ?? []) {
    const toilet = p.facilitiesPct?.toiletFunctional;
    const library = p.facilitiesPct?.libraryOrReadingCorner;
    if (typeof toilet !== "number" || typeof library !== "number" || !(p.schools > 0)) continue;
    weighted += ((toilet + library) / 2) * p.schools;
    schools += p.schools;
  }
  return schools > 0 ? weighted / schools : null;
}

/**
 * Active health alerts. No official source publishes district health
 * advisories: the only LocalAlert writer (NDMA SACHET) never writes one,
 * and the old "health_advisory" rows came from news stories. Counting
 * them scored "0 alerts = 100" for every district, so this is not
 * measured until a collector exists (Sept 2026 audit).
 */
export function healthAlertsMetric(): SubMetric {
  return notMeasured("Active Health Alerts (lower is better)");
}

/**
 * Power outages in the last 30 days (lower is better). Not measured while
 * the district has no outage row from a checked source at all — an empty
 * table is "not collected", not "no outages".
 */
export function powerReliabilityMetric(everRecorded: number, last30Days: number): SubMetric {
  const label = "Power Outages (last 30 days, lower is better)";
  if (everRecorded === 0) return notMeasured(label);
  return { value: last30Days, max: 0, score: Math.max(0, 100 - last30Days * 5), label };
}

/** Agri advisories issued in the last 14 days (5 or more scores 100); none = not measured. */
export function agriAdvisoriesMetric(active: number): SubMetric {
  const label = "Active Agri Advisories";
  if (active === 0) return notMeasured(label);
  return { value: active, max: 5, score: Math.min(100, active * 20), label };
}

/** One mandi price, as the crops page may show it (shownCropPrices). */
export interface PricePoint {
  commodity: string;
  variety: string | null;
  market: string;
  date: Date;
  modalPrice: number;
}

/** Fewest market days a crop needs in one mandi before its prices say anything about stability. */
const MIN_PRICE_DAYS = 3;

/**
 * Crop price stability: for each crop (and variety) in each mandi with at
 * least three market days, how much its modal price moved (coefficient of
 * variation, %); the average across them is the value, lower is better.
 * The old measure took the spread of 30 rows of DIFFERENT crops (onion
 * against wheat against areca), which says nothing about stability and
 * scored 0 for Pune (Sept 2026 audit). Too few dated prices → not measured.
 */
export function cropPriceStability(prices: readonly PricePoint[]): SubMetric {
  const series = new Map<string, { days: Set<number>; values: number[] }>();
  for (const p of prices) {
    if (!(p.modalPrice > 0)) continue;
    const key = `${p.commodity}|${p.variety ?? ""}|${p.market}`;
    const s = series.get(key) ?? { days: new Set<number>(), values: [] };
    s.days.add(new Date(p.date).setUTCHours(0, 0, 0, 0));
    s.values.push(p.modalPrice);
    series.set(key, s);
  }
  const cvs: number[] = [];
  for (const { days, values } of series.values()) {
    if (days.size < MIN_PRICE_DAYS) continue;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const sd = Math.sqrt(values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length);
    cvs.push((sd / mean) * 100);
  }
  if (cvs.length === 0) return notMeasured("Crop Price Stability");
  const cv = cvs.reduce((a, b) => a + b, 0) / cvs.length;
  return { value: Math.round(cv), max: 0, score: Math.round(Math.max(0, 100 - cv * 3)), label: "Crop Price Stability (CV % — lower is better)" };
}

/** Average progress of the projects being built whose progress is known. */
export function projectProgressMetric(projects: ReadonlyArray<{ status: string | null; progressPct: number | null }>): SubMetric {
  const label = "Average Project Progress (%)";
  const known = projects.flatMap((p) => (projectStage(p.status) === "building" && p.progressPct !== null ? [p.progressPct] : []));
  if (known.length === 0) return notMeasured(label);
  const value = Math.round(known.reduce((a, b) => a + b, 0) / known.length);
  return { value, max: 100, score: value, label };
}

/** How many measures rest on real data, and whether that is enough to show the grade. */
export function dataCoverage(subs: readonly SubMetric[]): { measured: number; total: number; ready: boolean } {
  const measured = subs.filter((m) => !m.noData).length;
  return { measured, total: subs.length, ready: subs.length > 0 && measured / subs.length >= REPORT_CARD_MIN_MEASURED };
}

// ── 1. Governance ────────────────────────────────────────────
async function calcGovernance(districtId: string): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  // Budget utilization: only traceable rows with a published spend figure
  // (an allocation with spending "not published yet" says nothing about
  // how well money was used, so it is not scored as 0%).
  const budget = (await prisma.budgetAllocation.findMany({ where: { districtId, ...SHOWN_BUDGET_ALLOCATION } }))
    .map(withPublishedSpend)
    .filter((b) => b.spent > 0);
  const totalAllocated = budget.reduce((s, b) => s + b.allocated, 0);
  if (totalAllocated > 0) {
    const totalSpent = budget.reduce((s, b) => s + b.spent, 0);
    const util = (totalSpent / totalAllocated) * 100;
    const score = util >= 80 && util <= 95 ? 100
      : util >= 60 ? ((util - 60) / 20) * 80
      : (util / 60) * 50;
    sub.budgetUtilization = { value: Math.round(util), max: 100, score: Math.round(score), label: "Budget Utilization (%)" };

    const lapsed = budget.reduce((s, b) => s + (b.lapsed || 0), 0);
    const lapsedPct = (lapsed / totalAllocated) * 100;
    sub.lapsedFunds = { value: Math.round(lapsedPct), max: 0, score: Math.round(Math.max(0, 100 - lapsedPct * 5)), label: "Lapsed Funds (% — lower is better)" };
  } else {
    sub.budgetUtilization = notMeasured("Budget Utilization (%)");
    sub.lapsedFunds = notMeasured("Lapsed Funds (%)");
  }

  // Posts filled: we hold a list of leaders, not a list of posts, so its
  // length says how much we typed, not how many posts are filled.
  sub.leadershipCompleteness = notMeasured("Leadership Positions Filled");

  // RTI response rate
  const rti = await prisma.rtiStat.findMany({ where: { districtId }, orderBy: { year: "desc" }, take: 12 });
  const filed = rti.reduce((s, r) => s + r.filed, 0);
  if (filed > 0) {
    const disposed = rti.reduce((s, r) => s + r.disposed, 0);
    const rate = (disposed / filed) * 100;
    sub.rtiResponseRate = { value: Math.round(rate), max: 100, score: Math.round(rate), label: "RTI Response Rate (%)" };
  } else {
    sub.rtiResponseRate = notMeasured("RTI Response Rate (%)");
  }

  return categoryResult(sub);
}

// ── 2. Education ─────────────────────────────────────────────
async function calcEducation(districtId: string, districtSlug: string, { census }: Shared): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  const literacy = census?.literacy ?? null;
  sub.literacy = literacy !== null
    ? { value: Math.round(literacy), max: 95, score: Math.round(Math.min(100, (literacy / 95) * 100)), label: "Literacy Rate (%, Census 2011)" }
    : notMeasured("Literacy Rate (%, Census 2011)");

  const results = await prisma.schoolResult.findMany({
    where: { school: { districtId } },
    orderBy: { year: "desc" },
    take: 20,
  });
  if (results.length > 0) {
    const avgPass = results.reduce((s, r) => s + r.passPercentage, 0) / results.length;
    sub.passRate = { value: Math.round(avgPass), max: 100, score: Math.round(avgPass), label: "Avg Board Exam Pass Rate (%)" };
  } else {
    sub.passRate = notMeasured("Avg Board Exam Pass Rate (%)");
  }

  // Students per teacher and school facilities: the UDISE+ district totals
  // (collector) only. The schools listed by name were hand-seeded with
  // estimated enrolment and mostly empty facilities (Sept 2026 audit), so
  // they are never used as a stand-in.
  const udise = districtSlug ? await readDistrictSnapshot<UdiseSnapshotData>("udise", districtSlug) : null;
  const totalStudents = udise ? udise.data.totals.students : 0;
  const totalTeachers = udise ? udise.data.totals.teachers : 0;
  if (totalTeachers > 0) {
    const ratio = totalStudents / totalTeachers;
    const ratioScore = ratio <= 25 ? 100 : ratio <= 35 ? 70 : ratio <= 45 ? 40 : 20;
    sub.studentTeacherRatio = { value: Math.round(ratio), max: 25, score: ratioScore, label: "Student-Teacher Ratio (UDISE+, lower is better)" };
  } else {
    sub.studentTeacherRatio = notMeasured("Student-Teacher Ratio (lower is better)");
  }

  const infraPct = udiseSchoolInfraPct(udise?.data ?? null);
  sub.schoolInfra = infraPct !== null
    ? { value: Math.round(infraPct), max: 100, score: Math.round(infraPct), label: "Schools with working toilets and a library (%, UDISE+)" }
    : notMeasured("School Infrastructure (%)");

  return categoryResult(sub);
}

// ── 3. Health ────────────────────────────────────────────────
async function calcHealth({ census }: Shared): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  // Health centres per person: not measured. The old measure counted the
  // GovOffice rows we typed in whose department mentions "health" (Mandya:
  // one district hospital) and scored them as PHC coverage (Sept 2026
  // audit). Until a collector reads the PHC / CHC count (NHM / HMIS), this
  // is not measured.
  sub.healthFacilities = notMeasured("Health centres (not collected yet)");

  // Health alerts: not collected (healthAlertsMetric).
  sub.activeHealthAlerts = healthAlertsMetric();

  // Literacy as a proxy for health literacy (Census 2011)
  const literacy = census?.literacy ?? null;
  sub.healthLiteracyProxy = literacy !== null
    ? { value: Math.round(literacy), max: 90, score: Math.round(Math.min(100, (literacy / 90) * 100)), label: "Literacy (Health Literacy Proxy, %, Census 2011)" }
    : notMeasured("Literacy (Health Literacy Proxy, %)");

  return categoryResult(sub);
}

// ── 4. Infrastructure ─────────────────────────────────────────
async function calcInfrastructure(districtId: string, { gps }: Shared): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  // How far the projects being built have come, from the ones whose progress
  // is known. (A project with no known progress is not one at 0 %.)
  const projects = await prisma.infraProject.findMany({ where: { districtId, ...LOCAL_INFRA }, select: { status: true, progressPct: true } });
  sub.avgProgress = projectProgressMetric(projects);
  // Share of projects completed: the list is a selection we typed, so the
  // share says nothing about all the district's projects.
  sub.projectCompletionRate = notMeasured("Infrastructure Project Completion Rate (%)");

  // Road connectivity via gram panchayats (checked rows only; none yet)
  if (gps.length > 0) {
    const connected = gps.filter((g) => g.roadConnected).length;
    const roadPct = (connected / gps.length) * 100;
    sub.roadConnectivity = { value: Math.round(roadPct), max: 100, score: Math.round(roadPct), label: "Village Road Connectivity (%)" };
  } else {
    sub.roadConnectivity = notMeasured("Village Road Connectivity (%)");
  }

  // Power outage frequency (lower is better), from checked rows only.
  const [outagesEver, outages] = await Promise.all([
    prisma.powerOutage.count({ where: { districtId, ...NOT_FROM_NEWS } }),
    prisma.powerOutage.count({
      where: { districtId, ...NOT_FROM_NEWS, createdAt: { gte: new Date(Date.now() - 30 * 86400000) } },
    }),
  ]);
  sub.powerReliability = powerReliabilityMetric(outagesEver, outages);

  return categoryResult(sub);
}

// ── 5. Water & Sanitation ────────────────────────────────────
async function calcWaterSanitation(districtId: string, { dams: latestDams }: Shared): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  // Dam storage (the five newest readings)
  if (latestDams.length > 0) {
    const avgStorage = latestDams.reduce((s, d) => s + d.storagePct, 0) / latestDams.length;
    // 70-100% = excellent, 40-70% = moderate, <40% = poor
    const storageScore = avgStorage >= 70 ? 100 : avgStorage >= 40 ? ((avgStorage - 40) / 30) * 70 + 30 : (avgStorage / 40) * 30;
    sub.damStorage = { value: Math.round(avgStorage), max: 100, score: Math.round(storageScore), label: "Dam Storage (%)" };
  } else {
    sub.damStorage = notMeasured("Dam Storage (%)");
  }

  // JJM coverage
  const jjm = await prisma.jJMStatus.findMany({ where: { districtId, ...JJM_DISTRICT_TOTAL } });
  if (jjm.length > 0) {
    const avgCoverage = jjm.reduce((s, j) => s + j.coveragePct, 0) / jjm.length;
    sub.jjmCoverage = { value: Math.round(avgCoverage), max: 100, score: Math.round(avgCoverage), label: "JJM Tap Water Coverage (%)" };
  } else {
    sub.jjmCoverage = notMeasured("JJM Tap Water Coverage (%)");
  }

  return categoryResult(sub);
}

// ── 6. Economy ───────────────────────────────────────────────
async function calcEconomy(districtId: string, districtSlug: string): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  // Crop price stability over the last 30 days: only the prices the crops
  // page shows (shownCropPrices — no seed rows, only mandis in the district).
  const prices = await prisma.cropPrice.findMany({
    where: { districtId, date: { gte: new Date(Date.now() - 30 * 86400000) }, ...shownCropPrices(districtSlug) },
    select: { commodity: true, variety: true, market: true, date: true, modalPrice: true },
    orderBy: { date: "desc" },
    take: 3000,
  });
  sub.cropPriceStability = cropPriceStability(prices);

  // Revenue collection
  const revenue = await prisma.revenueCollection.findMany({
    where: { districtId, fiscalYear: new Date().getFullYear().toString() },
  });
  const totalTarget = revenue.reduce((s, r) => s + (r.target ?? 0), 0);
  if (totalTarget > 0) {
    const totalAmount = revenue.reduce((s, r) => s + r.amount, 0);
    const collectionRate = (totalAmount / totalTarget) * 100;
    sub.revenueCollection = { value: Math.round(collectionRate), max: 100, score: Math.round(Math.min(100, collectionRate)), label: "Revenue Collection Rate (%)" };
  } else {
    sub.revenueCollection = notMeasured("Revenue Collection Rate (%)");
  }

  // How well industry is doing: we only hold a list of factories.
  sub.industryHealth = notMeasured("Active Industries");

  return categoryResult(sub);
}

// ── 7. Safety ────────────────────────────────────────────────
async function calcSafety(districtId: string, { census }: Shared): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  // Crime rate per 100k population (Census 2011 population)
  const pop = census?.population ?? 0;
  const crimes = await prisma.crimeStat.findMany({
    where: { districtId, ...SHOWN_CRIME, year: new Date().getFullYear() - 1 },
  });
  if (crimes.length > 0 && pop > 0) {
    const totalCrimes = crimes.reduce((s, c) => s + c.count, 0);
    const crimePer100k = (totalCrimes / pop) * 100000;
    // National avg ~400/100k; low = good
    const crimeScore = Math.max(0, 100 - (crimePer100k / 400) * 50);
    sub.crimeRate = { value: Math.round(crimePer100k), max: 0, score: Math.round(crimeScore), label: "Crime Rate (per 100k — lower is better)" };
  } else {
    sub.crimeRate = notMeasured("Crime Rate (per 100k)");
  }

  // Police stations: the list is ours and not complete (New Delhi 7 rows
  // scored 99, Bengaluru 43 rows scored 9), so it is never scored.
  sub.policeCoverage = notMeasured("Police Stations");

  // Court disposal rate
  const courts = await prisma.courtStat.findMany({ where: { districtId, ...NJDG_COURTSTAT }, orderBy: { year: "desc" }, take: 5 });
  const filed = courts.reduce((s, c) => s + c.filed, 0);
  if (filed > 0) {
    const disposed = courts.reduce((s, c) => s + c.disposed, 0);
    const disposalRate = (disposed / filed) * 100;
    // A rate above 100 % is real (the backlog shrank); the score still tops out at 100.
    sub.courtDisposal = { value: Math.round(disposalRate), max: 100, score: Math.round(Math.min(100, disposalRate)), label: "Court Case Disposal Rate (%)" };
  } else {
    sub.courtDisposal = notMeasured("Court Case Disposal Rate (%)");
  }

  return categoryResult(sub);
}

// ── 8. Agriculture ───────────────────────────────────────────
async function calcAgriculture(districtId: string, { dams }: Shared): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  // Irrigation coverage (the five newest dam readings)
  const label = "Reservoir Storage (Irrigation Proxy, %)";
  if (dams.length > 0) {
    const avgStorage = dams.reduce((s, d) => s + d.storagePct, 0) / dams.length;
    sub.irrigationProxy = { value: Math.round(avgStorage), max: 80, score: Math.round(Math.min(100, avgStorage)), label };
  } else {
    sub.irrigationProxy = notMeasured(label);
  }

  // Soil records on file count our rows, not the soil.
  sub.soilHealthData = notMeasured("Soil Health Records");
  sub.agriAdvisories = agriAdvisoriesMetric(
    await prisma.agriAdvisory.count({
      where: { districtId, active: true, weekOf: { gte: new Date(Date.now() - 14 * 86400000) } },
    }),
  );

  return categoryResult(sub);
}

// ── 9. Digital Access ────────────────────────────────────────
function calcDigitalAccess(): CategoryResult {
  // Both would count rows we typed (service guides with a link, offices with
  // a website), so neither is measured until an official list is read.
  return categoryResult({
    onlineServices: notMeasured("Online Services Available"),
    govWebsites: notMeasured("Govt Offices with Website"),
  });
}

// ── 10. Citizen Welfare ──────────────────────────────────────
async function calcCitizenWelfare(districtId: string, { gps }: Shared): Promise<CategoryResult> {
  const sub: Record<string, SubMetric> = {};

  // Schemes: the list and its beneficiary figures are ours to complete.
  sub.schemeCoverage = notMeasured("Active Schemes with Beneficiary Data");

  // Housing completion
  const housing = await prisma.housingScheme.findMany({ where: { districtId } });
  const target = housing.reduce((s, h) => s + h.targetHouses, 0);
  if (target > 0) {
    const completed = housing.reduce((s, h) => s + h.completed, 0);
    const compRate = (completed / target) * 100;
    sub.housingCompletion = { value: Math.round(compRate), max: 100, score: Math.round(compRate), label: "Housing Scheme Completion (%)" };
  } else {
    sub.housingCompletion = notMeasured("Housing Scheme Completion (%)");
  }

  // MGNREGA utilization via gram panchayats (checked rows only; none yet)
  const withMgnrega = gps.filter((g) => (g.fundsUtilized ?? 0) > 0).length;
  const mgnregaLabel = "GPs with MGNREGA Funds Utilized";
  sub.mgnregaUtilization =
    gps.length > 0
      ? { value: withMgnrega, max: gps.length, score: Math.round((withMgnrega / gps.length) * 100), label: mgnregaLabel }
      : notMeasured(mgnregaLabel);

  return categoryResult(sub);
}

// ── Grade calculation ────────────────────────────────────────
function getGrade(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B+";
  if (score >= 60) return "B";
  if (score >= 50) return "C+";
  if (score >= 40) return "C";
  if (score >= 30) return "D";
  return "F";
}

const CATEGORY_LABELS: Record<string, string> = {
  governance: "Governance", education: "Education", health: "Health",
  infrastructure: "Infrastructure", waterSanitation: "Water & Sanitation",
  economy: "Economy", safety: "Safety", agriculture: "Agriculture",
  digitalAccess: "Digital Access", citizenWelfare: "Citizen Welfare",
};

// ── Main: Calculate and store health score ───────────────────
export interface HealthScoreSummary {
  /** Null when nothing at all was measured (nothing is stored then). */
  overallScore: number | null;
  grade: string | null;
  /** Sub-measures backed by data / all sub-measures. */
  measured: number;
  total: number;
  /** Enough measures are real for a page to show the grade. */
  ready: boolean;
}

export async function calculateDistrictHealthScore(districtId: string): Promise<HealthScoreSummary> {
  const district = (await prisma.district.findUnique({ where: { id: districtId }, select: { name: true, slug: true } })) ?? {
    name: districtId,
    slug: "",
  };
  const [census, dams, gps] = await Promise.all([
    loadCensus2011(districtId),
    prisma.damReading.findMany({ where: { districtId }, orderBy: { recordedAt: "desc" }, take: 5, select: { storagePct: true } }),
    prisma.gramPanchayat.findMany({ where: { districtId, ...VERIFIED_PANCHAYAT }, select: { roadConnected: true, fundsUtilized: true } }),
  ]);
  const shared: Shared = { census, dams, gps };
  // District-type-aware weights (getDistrictType)
  const districtType = getDistrictType(census?.population, census?.density, census?.urbanPct);
  const weights = getAdjustedWeights(districtType);

  const [gov, edu, hlt, inf, wat, eco, saf, agr, dig, wel] = await Promise.all([
    calcGovernance(districtId),
    calcEducation(districtId, district.slug, shared),
    calcHealth(shared),
    calcInfrastructure(districtId, shared),
    calcWaterSanitation(districtId, shared),
    calcEconomy(districtId, district.slug),
    calcSafety(districtId, shared),
    calcAgriculture(districtId, shared),
    calcDigitalAccess(),
    calcCitizenWelfare(districtId, shared),
  ]);

  const categories = {
    governance: gov, education: edu, health: hlt, infrastructure: inf,
    waterSanitation: wat, economy: eco, safety: saf, agriculture: agr,
    digitalAccess: dig, citizenWelfare: wel,
  };

  const breakdown: Record<string, unknown> = {};
  for (const [key, result] of Object.entries(categories)) {
    breakdown[key] = { score: result.score, weight: weights[key as keyof WeightMap], subMetrics: result.subMetrics };
  }
  // How much of the score rests on real data.
  const coverage = dataCoverage(Object.values(categories).flatMap((c) => Object.values(c.subMetrics)));
  const overallScore = overallOf(categories, weights);
  if (overallScore === null) return { overallScore: null, grade: null, ...coverage };
  const grade = getGrade(overallScore);

  // A score made of other measures is not a "previous score" of this one.
  const existing = await prisma.districtHealthScore.findUnique({ where: { districtId } });
  const measured = measuredKeys(breakdown);
  const before = existing ? { score: existing.overallScore, measured: measuredKeys(existing.breakdown) } : null;
  const trend = scoreTrend(before, { score: overallScore, measured });
  const previousScore = trend ? before!.score : null;
  const change = previousScore !== null ? round1(overallScore - previousScore) : null;

  // Trend details: which categories moved significantly
  const previousBreakdown = trend ? (existing?.breakdown as Record<string, { score: number | null }> | null) : null;
  const trendDetails: string[] = [];
  if (previousBreakdown) {
    for (const [key, result] of Object.entries(categories)) {
      const prevCatScore = previousBreakdown[key]?.score;
      if (result.score === null || typeof prevCatScore !== "number") continue;
      const catChange = result.score - prevCatScore;
      if (Math.abs(catChange) > 0.5) {
        trendDetails.push(
          `${CATEGORY_LABELS[key]} ${catChange > 0 ? "+" : ""}${catChange.toFixed(1)}`
        );
      }
    }
  }

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  // The area columns cannot hold null; breakdown keeps "not measured" (score null).
  const scoreData = {
    overallScore,
    grade,
    governance: gov.score ?? 0,
    education: edu.score ?? 0,
    health: hlt.score ?? 0,
    infrastructure: inf.score ?? 0,
    waterSanitation: wat.score ?? 0,
    economy: eco.score ?? 0,
    safety: saf.score ?? 0,
    agriculture: agr.score ?? 0,
    digitalAccess: dig.score ?? 0,
    citizenWelfare: wel.score ?? 0,
    weights: weights as unknown as Prisma.InputJsonValue,
    breakdown: {
      ...breakdown,
      districtType,
      trendChange: change,
      trendDetails,
      dataCoverage: coverage,
    } as unknown as Prisma.InputJsonValue,
    previousScore,
    trend,
    generatedAt: new Date(),
    expiresAt,
  };

  await prisma.districtHealthScore.upsert({
    where: { districtId },
    create: { districtId, ...scoreData },
    update: scoreData,
  });

  console.log(
    `[Health Score] ${district.name}: ${overallScore}/100 (${grade})${trend ? ` — ${trend}` : ""}` +
      ` — ${coverage.measured} of ${coverage.total} measures backed by data`,
  );
  return { overallScore, grade, ...coverage };
}
