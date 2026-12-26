/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * What a large figure means for one person: "2,366 crore a month" is "about 16
 * payments for each person". Pure, worked out from figures the page already
 * shows, so the sentence follows the figure when it is updated. A figure that
 * has no such line gets its plain explanation instead (page-text.ts). Words:
 * page_india "mean.<key>". Tested in tests/india-meaning.test.ts.
 */

import { figuresOf, periodOf, type Figure, type IndicatorRow } from "./topics";

export interface Meaning {
  key: string;
  /** The numbers in the sentence, already rounded. */
  n: number;
}

/** The Earth around the equator, in km. */
const EARTH_KM = 40_075;

const PEOPLE_UNIT: Record<string, number> = { people: 1, million: 1e6, millions_people: 1e6, crore: 1e7, crore_people: 1e7 };

/** 36,523 → 36,500: a comparison is "about", so three digits are enough. */
const three = (n: number) => Number(n.toPrecision(3));

export function meaningOf(row: Figure, all: Readonly<Record<string, readonly IndicatorRow[]>>): Meaning | null {
  const find = (slug: string, key: string) => figuresOf(all[slug] ?? []).find((r) => r.metricKey === key);
  const count = find("demographics-population", "population_total");
  const people = count ? count.value * (PEOPLE_UNIT[count.unit ?? "people"] ?? NaN) : NaN;
  const v = row.value;
  const say = (key: string, n: number): Meaning | null => (Number.isFinite(n) && n > 0 ? { key, n } : null);
  const lakhCrore = row.unit === "lakh_crore_inr" || row.unit === "lakh_cr" ? v * 1e12 : NaN;

  switch (row.metricKey) {
    case "gdp_growth_yoy": // measured at constant prices
      return say("growth", Math.round(100 + v));
    case "cpi_inflation":
      return say("prices", Math.round(100 + v));
    case "population_growth_yoy":
      return say("morePeople", Math.round((people * v) / 100 / 1e6) / 10);
    case "total_outlay_inr_lakh_crore":
      return say("rupeesEach", three(lakhCrore / people));
    case "monthly_collection_inr_lakh_crore":
      return say("rupeesEachMonth", three(lakhCrore / people));
    case "world_rank_by_area":
      return say("largerCountries", v - 1);
    case "cards_issued_crore":
    case "subscribers_crore":
      return say(row.metricKey === "cards_issued_crore" ? "cardsPer100" : "phonesPer100", Math.round((v * 1e7 * 100) / people));
    case "higher_ed_enrolment_crore":
      return say("oneStudentIn", Math.round(people / (v * 1e7)));
    case "total_pending_crore_cases":
      return say("oneCaseFor", Math.round(people / (v * 1e7)));
    case "forest_cover_pct":
      return say("forestOf100", Math.round(v));
    case "foodgrain_output_million_tonnes":
      return say("grainEach", row.unit === "million_tonnes" ? Math.round((v * 1e9) / people) : NaN);
    case "fish_production_lakh_tonnes":
      return say("fishEach", row.unit === "lakh_tonnes" ? Math.round((v * 1e8) / people) : NaN);
    case "nh_length_km":
      return say("aroundEarth", Math.floor(v / EARTH_KM));
    case "defence_allocation_lakh_cr": {
      const budget = find("budget-union", "total_outlay_inr_lakh_crore");
      const sameYear = budget && periodOf(budget.source) !== null && periodOf(budget.source) === periodOf(row.source);
      return say("ofBudget", sameYear ? Math.round((v / budget.value) * 100) : NaN);
    }
    case "upi_txn_per_month_billion":
      return say("paymentsEach", Math.round((v * 1e9) / people));
    case "rd_pct_gdp":
      return say("paiseOf100", Math.round(v * 100));
    default:
      return null;
  }
}
