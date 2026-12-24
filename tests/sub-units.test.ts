/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Sub-district units a page may show (shownSubUnits, src/lib/constants/districts.ts).
// Counts and lists must be the official ones or not shown at all.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORMER_TALUKS, SUB_UNIT_CHECKS, getDistrict, getTaluk, shownSubUnits } from "@/lib/constants/districts";
import type { Fix } from "../scripts/fix-records-2026-12/plan";

const shown = (state: string, district: string) => shownSubUnits(state, getDistrict(state, district)!);

describe("shownSubUnits (Sept 2026 audit)", () => {
  it("lists the official units of the four metros, and no invented zone", () => {
    for (const [state, district, count, listed] of [["tamil-nadu", "chennai", 17, 17], ["maharashtra", "mumbai", null, 3], ["west-bengal", "kolkata", 16, 16], ["delhi", "new-delhi", 2, 2]] as const) {
      const s = shown(state, district);
      expect(s.count, district).toBe(count);
      expect(s.taluks, district).toHaveLength(listed);
      expect(s.missing).toEqual([]);
      for (const old of FORMER_TALUKS[`${state}/${district}`]) expect(getTaluk(state, district, old), old).toBeUndefined();
    }
  });

  it("names them as the checked database rows do", () => {
    const rows = (JSON.parse(readFileSync(new URL("../scripts/fix-records-2026-12/wrongrows.json", import.meta.url), "utf8")) as Fix[]).filter((f) => f.table === "Taluk" && !f.hide);
    const key = (r: Record<string, unknown>) => `${r.slug} ${r.name} ${r.nameLocal}`;
    const ours = [["tamil-nadu", "chennai"], ["maharashtra", "mumbai"], ["west-bengal", "kolkata"], ["delhi", "new-delhi"]].flatMap(([st, d]) => getDistrict(st, d)!.taluks.map((t) => key({ ...t })));
    expect(ours.sort()).toEqual(rows.map((f) => key({ ...f.match, ...f.set, ...f.insert })).sort());
  });

  it("uses the portal's count and names the units that have no page yet", () => {
    const mysuru = shown("karnataka", "mysuru");
    expect(mysuru.count).toBe(9);
    expect(mysuru.taluks.length + mysuru.missing.length).toBe(9);
    const lucknow = shown("uttar-pradesh", "lucknow");
    expect(lucknow.count).toBe(5);
    expect(lucknow.taluks.length + lucknow.missing.length).toBe(5);
    expect(lucknow.taluks.map((t) => t.name)).toContain("Lucknow Sadar");
    const pune = shown("maharashtra", "pune");
    expect(pune.count).toBe(16);
    expect(pune.taluks.length + pune.missing.length).toBe(16);
  });

  it("leaves districts that were not flagged as they were", () => {
    const mandya = shown("karnataka", "mandya");
    expect(mandya.count).toBe(7);
    expect(mandya.taluks).toHaveLength(7);
  });

  it("every check names its source", () => {
    for (const c of Object.values(SUB_UNIT_CHECKS)) expect(c.source).toMatch(/^https:\/\//);
  });
});

// From v54/fix-people-services (finding #11), adapted at the merge with
// v54/fix-news: its `subUnitsUnchecked` flag was folded into SUB_UNIT_CHECKS.
describe("sub-district counts and lists", () => {
  it("gives the official counts where checked", () => {
    expect(getDistrict("karnataka", "mysuru")?.talukCount).toBe(9); // incl. Saligrama, Sargur
    expect(getDistrict("uttar-pradesh", "lucknow")?.talukCount).toBe(5);
    expect(getDistrict("maharashtra", "pune")?.talukCount).toBe(16);
  });

  it("gives no count for Mumbai: the three talukas are those of one of its two districts", () => {
    expect(getDistrict("maharashtra", "mumbai")!.talukCount).toBeUndefined();
    expect(SUB_UNIT_CHECKS["karnataka/mandya"]).toBeUndefined();
  });
});
