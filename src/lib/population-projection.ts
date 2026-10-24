/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Projected population (2026) — pure helpers, no DB.
//
// What is official and what is not:
//   - Official: the Census of India 2011 count of the district, and the
//     Technical Group's STATE projections for 1 March 2026
//     (Report of the Technical Group on Population Projections 2011–2036,
//     National Commission on Population, Ministry of Health and Family
//     Welfare; report dated November 2019, published July 2020).
//   - NOT official: any district figure for 2026. The Technical Group
//     projects India and the states only; no all-India district projection
//     exists (Karnataka's Directorate of Economics and Statistics has been
//     reported to publish its own district estimates; they are not in a
//     public file we could check, so they are not used here).
//   - So the district's 2026 figure is OUR ESTIMATE and is always shown as
//     one: district Census 2011 population × (state projected 2026 ÷ state
//     Census 2011). This is the district's 2011 share of the state, applied
//     to the official state projection for 1 March 2026 (the same date the
//     Census uses as its reference day).
//
// The state numbers are in thousands, copied from Table 8 ("Projected total
// population by sex as on 1st March, 2011–2036"; Telangana from Table 21,
// same basis) of the report, and checked against the Census 2011 state
// totals (the report's 2011 base is the Census count).

/** The official source of the state projections, as shown on the page. */
export const STATE_PROJECTION_SOURCE = {
  name: "Report of the Technical Group on Population Projections 2011–2036",
  publisher: "National Commission on Population, Ministry of Health and Family Welfare",
  /** The report's cover date; the file went online in July 2020. */
  reportDate: "2019-11",
  publishedDate: "2020-07",
  /** Reference day of the figures used (Table 8): the Census reference day. */
  referenceDate: "1 March",
  url: "https://nhm.gov.in/New_Updates_2018/Report_Population_Projection_2019.pdf",
} as const;

/** Year of the projection shown on the page. */
export const PROJECTION_YEAR = 2026;

/** State population, in thousands: Census 2011 base and projection for 1 March 2026. */
export interface StateProjection {
  census2011: number;
  projected2026: number;
}

export const STATE_PROJECTIONS: Record<string, StateProjection> = {
  karnataka: { census2011: 61_095, projected2026: 68_962 },
  maharashtra: { census2011: 112_374, projected2026: 129_308 },
  telangana: { census2011: 35_004, projected2026: 38_636 },
  "tamil-nadu": { census2011: 72_147, projected2026: 77_546 },
  "west-bengal": { census2011: 91_276, projected2026: 100_522 },
  "uttar-pradesh": { census2011: 199_812, projected2026: 242_859 },
  delhi: { census2011: 16_788, projected2026: 22_540 },
};

export interface DistrictProjection {
  /** The estimate, unrounded. */
  estimate: number;
  /** The estimate rounded to the nearest 10,000 (what the page shows). */
  rounded: number;
  /** State growth 2011 → 2026 as a ratio (1.129 = +12.9 %). */
  factor: number;
  /** State growth in per cent, one decimal. */
  growthPct: number;
  state: StateProjection;
}

/**
 * Our estimate of a district's population on 1 March 2026: its Census 2011
 * population grown by its state's official projected growth. Null when the
 * state has no verified projection here or the Census figure is missing.
 */
export function projectDistrictPopulation(census2011: number | null | undefined, stateSlug: string): DistrictProjection | null {
  const state = STATE_PROJECTIONS[stateSlug];
  if (!state || !census2011 || census2011 <= 0) return null;
  const factor = state.projected2026 / state.census2011;
  const estimate = census2011 * factor;
  return {
    estimate,
    rounded: Math.round(estimate / 10_000) * 10_000,
    factor,
    growthPct: Math.round((factor - 1) * 1000) / 10,
    state,
  };
}

// ── Next census ──────────────────────────────────────────────────────────

/**
 * Census 2027 timetable, from official sources only (checked 24 Oct 2026).
 *  - Reference date (nationwide): 00:00 hours on 1 March 2027 — Gazette
 *    notification S.O. 2681(E) of 16 June 2025 (Registrar General).
 *  - Population count (nationwide): February 2027 — Cabinet approval of the
 *    scheme (PIB, 12 Dec 2025). Exact February days are NOT stated on an
 *    official page we could open (only a Wikipedia line says 9–28 Feb), so
 *    none are shown.
 *  - Goa, Uttar Pradesh, Punjab and non-snow-bound Uttarakhand were moved
 *    ahead — Gazette notification S.O. 4729(E) of 5 Sept 2026: door-to-door
 *    count 1 Dec 2026 – 4 Jan 2027, self-enumeration 16–30 Nov 2026,
 *    revisional round 5–9 Jan 2027, reference date 00:00 hours on 5 Jan 2027.
 */
export type NextCensusPlan = "february2027" | "advanced";

/** States whose count was brought forward (those of the live districts only). */
const ADVANCED_STATES = new Set(["uttar-pradesh"]);

export function nextCensusPlan(stateSlug: string): NextCensusPlan {
  return ADVANCED_STATES.has(stateSlug) ? "advanced" : "february2027";
}

/** Official pages behind each plan, shown as source links. */
export const NEXT_CENSUS_SOURCES: Record<NextCensusPlan, Array<{ label: string; href: string }>> = {
  february2027: [
    { label: "Gazette notification, 16 June 2025", href: "https://censusindia.gov.in/nada/index.php/catalog/45572" },
    { label: "Cabinet approval (PIB, 12 Dec 2025)", href: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2202983&reg=3&lang=1" },
  ],
  advanced: [
    { label: "Gazette notification, 5 Sept 2026", href: "https://censusindia.gov.in/nada/index.php/catalog/47171" },
    { label: "Census of India", href: "https://censusindia.gov.in" },
  ],
};
