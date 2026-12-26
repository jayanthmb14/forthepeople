/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Which figures the home page shows, kept apart from the queries so that they
// can be tested (tests/home.test.ts).
import { projectStage, realProjects } from "@/lib/civic/project-facts";
import { isStale, latestWithChange } from "@/lib/markets/compute";
import type { PriceKey, PriceSeries } from "@/lib/markets/prices";
import type { FuelSnapshot } from "@/scraper/lib/fuel-prices";
import type { BasicPrice, IndiaFigure, MapDistrictStat } from "./home-types";

/** One line for all the national figures: each source once, and the oldest day any of them was checked. */
export function sourceLine(figures: ReadonlyArray<Pick<IndiaFigure, "source" | "sourceUrl" | "asOf">>) {
  const sources: Array<{ name: string; url: string | null }> = [];
  for (const f of figures) if (!sources.some((s) => s.name === f.source)) sources.push({ name: f.source, url: f.sourceUrl });
  return { sources, checked: figures.map((f) => f.asOf).sort()[0] ?? null };
}

// ── Everyday prices ────────────────────────────────────────────────────

/**
 * Gold, silver, petrol and diesel (Delhi) for the line under the search, in the
 * units of the prices page. A price that is missing or more than a few days
 * old is left out; the prices page still has it, with its age.
 */
export function basicPrices(series: Partial<Record<PriceKey, PriceSeries>>, fuel: FuelSnapshot | null, nowMs: number = Date.now()): BasicPrice[] {
  const out: BasicPrice[] = [];
  for (const key of ["gold24", "silver"] as const) {
    const latest = latestWithChange(series[key]?.points ?? [])?.latest;
    if (latest) out.push({ key, value: latest.v, decimals: 0, day: latest.d });
  }
  const delhi = fuel?.cities.find((c) => c.city === "Delhi");
  if (fuel && delhi) for (const key of ["petrol", "diesel"] as const) out.push({ key, value: delhi[key], decimals: 2, day: fuel.asOf });
  return out.filter((p) => !isStale(p.day, nowMs));
}

// ── A live district's facts on the map card ────────────────────────────

export interface MapStatInput {
  /** Newest DemographicProfile with a head count, if any. */
  profile: { totalPopulation: number | null; dataset: string } | null;
  /** Newest Census row in PopulationHistory, if any. */
  census: { year: number; population: number } | null;
  /** The District row's own population (treated as an estimate). */
  districtPopulation: number | null;
  /** The district's local projects (LOCAL_INFRA), or null when the query failed. */
  projects: ReadonlyArray<{ status: string | null; name: string; description?: string | null }> | null;
  newest: string | null;
}

/**
 * Same rules as the district pages, so the map card agrees with the page one
 * tap away: population from the census profile, then the Census row, then
 * the District row as an estimate (= /api/data/glance); "being built" =
 * projects at the "building" stage, renamings left out (= the Projects page).
 */
export function buildMapStat(input: MapStatInput): MapDistrictStat {
  const { profile, census, districtPopulation, projects, newest } = input;
  const population: MapDistrictStat["population"] = profile?.totalPopulation
    ? { value: profile.totalPopulation, dataset: profile.dataset, estimate: false }
    : census?.population
      ? { value: census.population, dataset: `Census ${census.year}`, estimate: false }
      : districtPopulation
        ? { value: districtPopulation, dataset: null, estimate: true }
        : null;
  const real = projects ? realProjects(projects) : null;
  const building = real && real.length > 0 ? real.filter((p) => projectStage(p.status) === "building").length : null;
  return {
    population,
    building,
    newest,
  };
}
