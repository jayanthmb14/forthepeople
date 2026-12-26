import { describe, expect, it } from "vitest";
import { meaningOf } from "@/lib/india/meaning";
import type { Figure } from "@/lib/india/topics";
import en from "@/dictionaries/en/page_india.json";
import hi from "@/dictionaries/hi/page_india.json";
import kn from "@/dictionaries/kn/page_india.json";

const row = (moduleSlug: string, metricKey: string, value: number, unit: string, source = "x"): Figure => ({
  moduleSlug, metricKey, metricLabel: metricKey, value, unit, source, asOf: "2026-09-27T00:00:00Z", sourceUrl: "", quality: "published", previousValue: null, previousAsOf: null,
});
const people = row("demographics-population", "population_total", 1_463_865_525, "people");
const budget = row("budget-union", "total_outlay_inr_lakh_crore", 53.47, "lakh_crore_inr", "MoF · Budget at a Glance 2026-27");
const all = { "demographics-population": [people], "budget-union": [budget] };
const n = (r: Figure) => meaningOf(r, all)?.n;

describe("what an India figure means for one person", () => {
  it("shares a large figure among the people the page counts", () => {
    expect(n(row("science-digital", "upi_txn_per_month_billion", 23.66, "billion_per_month"))).toBe(16);
    expect(n(row("justice-pendency", "total_pending_crore_cases", 5.21, "crore"))).toBe(28);
    expect(n(row("agriculture-production", "foodgrain_output_million_tonnes", 376.563, "million_tonnes"))).toBe(257);
    expect(n(row("livestock-fisheries", "fish_production_lakh_tonnes", 197.75, "lakh_tonnes"))).toBe(14);
    expect(n(budget)).toBe(36500);
  });
  it("compares without people where none are needed", () => {
    expect(meaningOf(row("economy-inflation", "cpi_inflation", 4.82, "percent"), {})).toEqual({ key: "prices", n: 105 });
    expect(meaningOf(row("infra-roads", "nh_length_km", 146560, "km"), {})).toEqual({ key: "aroundEarth", n: 3 });
    expect(meaningOf(row("science-rd", "rd_pct_gdp", 0.65, "percent"), {})).toEqual({ key: "paiseOf100", n: 65 });
  });
  it("compares defence with the budget of the same year only", () => {
    expect(n(row("defence-budget", "defence_allocation_lakh_cr", 7.85, "lakh_cr", "MoF · Expenditure Budget 2026-27"))).toBe(15);
    expect(n(row("defence-budget", "defence_allocation_lakh_cr", 7.85, "lakh_cr", "MoF · Expenditure Budget 2025-26"))).toBeUndefined();
  });
  it("says nothing when the count of people is missing", () => {
    expect(meaningOf(row("justice-pendency", "total_pending_crore_cases", 5.21, "crore"), {})).toBeNull();
  });
  it("has the same sentences in every language", () => {
    expect(Object.keys(hi.mean)).toEqual(Object.keys(en.mean));
    expect(Object.keys(kn.mean)).toEqual(Object.keys(en.mean));
  });
});
