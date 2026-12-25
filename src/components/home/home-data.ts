/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  Home page — server-side loaders (database)
// ═══════════════════════════════════════════════════════════════════════
//
//  SERVER ONLY: imports Prisma. src/app/[locale]/page.tsx calls these (and
//  /api/data/homepage-stats reuses loadDataPointCount so the two agree).
//  Every loader is read-only and never throws: a failed query leaves its
//  part of the page out (or shows an empty state), it never invents a number.
//
//  The per-district figures follow the SAME rules as the district pages,
//  so a number on the home map matches the number one tap away:
//    population   DemographicProfile → Census row in PopulationHistory →
//                 the District row (labelled an estimate)   (= /api/data/glance)
//    building     InfraProject in the district (LOCAL_INFRA), renamings left
//                 out, stage "building"                     (= Projects page)
//    newest       newest weather reading / news story / dam or mandi row we
//                 collected for the district
//
import { prisma } from "@/lib/db";
import {
  ACTIVE_TRANSPORT,
  BORN_HERE_PERSONALITY,
  JJM_DISTRICT_TOTAL,
  LOCAL_INFRA,
  NJDG_COURTSTAT,
  NOT_FROM_NEWS,
  NOT_FROM_NEWS_OPTIONAL,
  NOT_STUB_TENDER,
  OFFICIAL_ALERTS,
  SHOWN_BUDGET_ALLOCATION,
  SHOWN_BUDGET_ENTRY,
  SHOWN_CRIME,
  SHOWN_SCHEME,
  SHOWN_SCHOOL,
  VERIFIED_PANCHAYAT,
  ECI_RESULT,
  electionResultsWithheld,
  shownCropPrices,
  shownIndustries,
} from "@/lib/data-filters";
import { tendersCollectedFor } from "@/lib/constants/tender-portals";
import { buildMapStat } from "./home-picks";
import type { IndiaFigure, MapDistrictStat, PlatformStats } from "./home-types";

/** A live district row as the page loads it. */
export interface LiveDistrictRow {
  id: string;
  slug: string;
  stateSlug: string;
  population: number | null;
}

const statKey = (stateSlug: string, slug: string) => `${stateSlug}/${slug}`;

// ─────────────────────────────────────────────────────────────────────
//  Per-district facts for the map
// ─────────────────────────────────────────────────────────────────────

export async function loadMapStats(districts: LiveDistrictRow[]): Promise<Record<string, MapDistrictStat>> {
  const out: Record<string, MapDistrictStat> = {};
  if (districts.length === 0) return out;
  const ids = districts.map((d) => d.id);
  const year = new Date().getFullYear();
  const safe = <T,>(p: Promise<T>, fallback: T) => p.catch(() => fallback);

  const [profiles, censusRows, projects, newest] = await Promise.all([
    safe(
      prisma.demographicProfile.findMany({
        where: { districtId: { in: ids }, totalPopulation: { not: null } },
        orderBy: [{ year: "desc" }, { updatedAt: "desc" }],
        select: { districtId: true, totalPopulation: true, dataset: true },
      }),
      [],
    ),
    safe(
      prisma.populationHistory.findMany({
        where: {
          districtId: { in: ids },
          source: { startsWith: "Census of India", mode: "insensitive" },
          NOT: [{ source: { contains: "estimat", mode: "insensitive" } }, { source: { contains: "postpon", mode: "insensitive" } }],
          year: { lte: year },
        },
        orderBy: { year: "desc" },
        select: { districtId: true, year: true, population: true },
      }),
      [],
    ),
    safe(
      prisma.infraProject.findMany({
        where: { districtId: { in: ids }, ...LOCAL_INFRA },
        select: { districtId: true, status: true, name: true, description: true },
        take: 5000,
      }),
      null,
    ),
    loadNewestPerDistrict(ids),
  ]);

  for (const d of districts) {
    const profile = profiles.find((p) => p.districtId === d.id) ?? null;
    const census = censusRows.find((p) => p.districtId === d.id) ?? null;
    out[statKey(d.stateSlug, d.slug)] = buildMapStat({
      profile,
      census,
      districtPopulation: d.population,
      projects: projects ? projects.filter((p) => p.districtId === d.id) : null,
      newest: newest.get(d.id) ?? null,
    });
  }
  return out;
}

/** Newest time we collected anything per district (weather, news, dams, mandi). */
async function loadNewestPerDistrict(ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  try {
    const [weather, news, dams, crops] = await Promise.all([
      prisma.weatherReading.groupBy({ by: ["districtId"], where: { districtId: { in: ids } }, _max: { recordedAt: true } }),
      prisma.newsItem.groupBy({ by: ["districtId"], where: { districtId: { in: ids } }, _max: { fetchedAt: true } }),
      prisma.damReading.groupBy({ by: ["districtId"], where: { districtId: { in: ids } }, _max: { fetchedAt: true } }),
      prisma.cropPrice.groupBy({ by: ["districtId"], where: { districtId: { in: ids } }, _max: { fetchedAt: true } }),
    ]);
    const bump = (id: string | null, d: Date | null | undefined) => {
      // A reading stamped in the future is a source error; never show it as "newest".
      if (!id || !d || d.getTime() > Date.now() + 5 * 60_000) return;
      const prev = out.get(id);
      if (!prev || d.toISOString() > prev) out.set(id, d.toISOString());
    };
    weather.forEach((r) => bump(r.districtId, r._max.recordedAt));
    news.forEach((r) => bump(r.districtId, r._max.fetchedAt));
    dams.forEach((r) => bump(r.districtId, r._max.fetchedAt));
    crops.forEach((r) => bump(r.districtId, r._max.fetchedAt));
  } catch {
    /* the map simply shows no "newest" line */
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────
//  Platform stats line
// ─────────────────────────────────────────────────────────────────────

interface LiveRow {
  slug: string;
  name: string;
  tendersActive: boolean;
  state: { slug: string };
}

/**
 * The rows of a live district that its pages can show, one count per table:
 * one row = one reading, price, project, office, leader, story... Every
 * filter is the one the pages use (src/lib/data-filters.ts), so a row no
 * page shows (switched off, ended, seeded, lifted from a news story) is
 * not counted. Seeded demo tables (rainfall history, traffic fines) are left
 * out; tenders count only where the tender page is open.
 */
function shownRowCounts(districts: LiveRow[]) {
  const slugs = districts.map((d) => d.slug);
  const tenderPlaces = districts.filter((d) => d.tendersActive && tendersCollectedFor(d.state.slug, d.slug)).map((d) => d.name);
  const live = { district: { active: true } };
  const active = { ...live, active: true };
  const perDistrict = <T extends object>(filter: (slug: string) => T) => ({
    OR: slugs.map((slug) => ({ AND: [{ district: { slug } }, filter(slug)] })),
  });
  return [
    prisma.cropPrice.count({ where: perDistrict(shownCropPrices) }),
    prisma.weatherReading.count({ where: live }),
    prisma.damReading.count({ where: live }),
    prisma.canalRelease.count({ where: live }),
    prisma.newsItem.count({ where: { ...live, duplicateOf: null } }),
    prisma.localAlert.count({ where: { ...active, ...OFFICIAL_ALERTS } }),
    prisma.leader.count({ where: { ...active, ...NOT_FROM_NEWS_OPTIONAL } }),
    prisma.electionResult.count({ where: { ...ECI_RESULT, district: { active: true, slug: { in: slugs.filter((s) => !electionResultsWithheld(s)) } } } }),
    prisma.gramPanchayat.count({ where: { ...live, ...VERIFIED_PANCHAYAT } }),
    prisma.courtStat.count({ where: { ...live, ...NJDG_COURTSTAT } }),
    prisma.policeStation.count({ where: live }),
    prisma.crimeStat.count({ where: { ...live, ...SHOWN_CRIME } }),
    prisma.infraProject.count({ where: { ...live, ...LOCAL_INFRA } }),
    prisma.budgetEntry.count({ where: { ...live, ...SHOWN_BUDGET_ENTRY } }),
    prisma.budgetAllocation.count({ where: { ...live, ...SHOWN_BUDGET_ALLOCATION } }),
    prisma.tender.count({ where: { locationDistrict: { in: tenderPlaces }, ...NOT_STUB_TENDER } }),
    prisma.scheme.count({ where: { ...live, ...SHOWN_SCHEME } }),
    prisma.housingScheme.count({ where: live }),
    prisma.serviceGuide.count({ where: active }),
    prisma.govOffice.count({ where: active }),
    prisma.jJMStatus.count({ where: { ...live, ...JJM_DISTRICT_TOTAL } }),
    prisma.powerOutage.count({ where: { ...live, ...NOT_FROM_NEWS } }),
    prisma.busRoute.count({ where: { ...live, ...ACTIVE_TRANSPORT } }),
    prisma.trainSchedule.count({ where: { ...live, ...ACTIVE_TRANSPORT } }),
    prisma.school.count({ where: { ...live, ...SHOWN_SCHOOL } }),
    prisma.soilHealth.count({ where: live }),
    prisma.agriAdvisory.count({ where: live }),
    prisma.localIndustry.count({ where: perDistrict(shownIndustries) }),
    prisma.sugarFactory.count({ where: active }),
    prisma.populationHistory.count({ where: live }),
    prisma.demographicProfile.count({ where: live }),
    prisma.famousPersonality.count({ where: { ...live, ...BORN_HERE_PERSONALITY } }),
    prisma.rtiStat.count({ where: live }),
  ];
}

/** Rows of district data the pages of the live districts can show, or null when the count failed. */
export async function loadDataPointCount(): Promise<number | null> {
  try {
    const live = await prisma.district.findMany({ where: { active: true }, select: { slug: true, name: true, tendersActive: true, state: { select: { slug: true } } } });
    // One transaction, so the counts use one connection.
    const counts = await prisma.$transaction(shownRowCounts(live));
    const total = counts.reduce((sum, n) => sum + n, 0);
    return total > 0 ? total : null;
  } catch {
    return null;
  }
}

/**
 * The tiles under the search: the live District rows the page loaded (the same
 * rows as the list, so the two always agree), loadDataPointCount() (null →
 * left out) and the newest collection time among the live districts.
 */
export function platformStats(
  mapStats: Record<string, MapDistrictStat>,
  dataPoints: number | null,
  live: ReadonlyArray<{ state: { slug: string } }>,
): PlatformStats {
  const lastUpdate =
    Object.values(mapStats)
      .map((s) => s.newest)
      .filter((x): x is string => Boolean(x))
      .sort()
      .at(-1) ?? null;
  return {
    activeDistricts: live.length,
    states: new Set(live.map((d) => d.state.slug)).size,
    dataPoints,
    lastUpdate,
  };
}

// ─────────────────────────────────────────────────────────────────────
//  Explore India: four national figures
// ─────────────────────────────────────────────────────────────────────

/**
 * Four figures that stay true until the Constitution or the map changes,
 * so the "checked" date beside them is honest. (The population, GDP and
 * Union Budget rows carry the date they were typed in, not the year they
 * describe, so they are not shown here until those rows are corrected.)
 */
const INDIA_ROWS = [
  { moduleSlug: "national-snapshot", metricKey: "states_count" },
  { moduleSlug: "national-snapshot", metricKey: "uts_count" },
  { moduleSlug: "elections-loksabha", metricKey: "loksabha_seats_total" },
  { moduleSlug: "national-snapshot", metricKey: "scheduled_languages" },
  { moduleSlug: "know-india-geography-physical", metricKey: "area_total_million_km2" },
] as const;

export async function loadIndiaFigures(): Promise<IndiaFigure[]> {
  let rows: Array<{ metricKey: string; numericValue: unknown; source: string; sourceUrl: string; asOfDate: Date }> = [];
  try {
    rows = await prisma.indiaIndicator.findMany({
      where: { OR: INDIA_ROWS.map((r) => ({ moduleSlug: r.moduleSlug, metricKey: r.metricKey })) },
      select: { metricKey: true, numericValue: true, source: true, sourceUrl: true, asOfDate: true },
    });
  } catch {
    return [];
  }
  const get = (metricKey: string) => {
    const r = rows.find((x) => x.metricKey === metricKey);
    const value = r && r.numericValue != null ? Number(r.numericValue) : NaN;
    return r && Number.isFinite(value) ? { ...r, value } : null;
  };
  const link = (url: string | null | undefined) => (url && url.startsWith("https://") ? url : null);

  const out: IndiaFigure[] = [];
  const states = get("states_count");
  const uts = get("uts_count");
  if (states && uts) {
    out.push({
      id: "states",
      values: { a: states.value, b: uts.value },
      source: states.source,
      sourceUrl: link(states.sourceUrl),
      asOf: (states.asOfDate > uts.asOfDate ? states.asOfDate : uts.asOfDate).toISOString(),
    });
  }
  const seats = get("loksabha_seats_total");
  if (seats) {
    out.push({ id: "seats", values: { n: seats.value }, source: seats.source, sourceUrl: link(seats.sourceUrl), asOf: seats.asOfDate.toISOString() });
  }
  const langs = get("scheduled_languages");
  if (langs) {
    out.push({ id: "languages", values: { n: langs.value }, source: langs.source, sourceUrl: link(langs.sourceUrl), asOf: langs.asOfDate.toISOString() });
  }
  const area = get("area_total_million_km2");
  if (area) {
    // 3.29 million sq km = 32.9 lakh sq km (1 million = 10 lakh).
    out.push({ id: "area", values: { n: Math.round(area.value * 100) / 10 }, source: area.source, sourceUrl: link(area.sourceUrl), asOf: area.asOfDate.toISOString() });
  }
  return out;
}
