/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Taluk search in the header's place switcher, and what an address names.
 */
import { describe, expect, it } from "vitest";
import { searchTaluks } from "@/components/layout/place-search";
import { districtRoute } from "@/components/district/shell/path";

describe("searchTaluks", () => {
  it("finds a taluk by its English or its local name, with its district", () => {
    for (const q of ["Maddur", "madd", "ಮದ್ದೂರು"]) {
      const hit = searchTaluks(q)[0];
      expect([hit?.taluk.slug, hit?.district.slug, hit?.state.slug], q).toEqual(["maddur", "mandya", "karnataka"]);
    }
  });
  it("offers only taluks of live districts, and keeps to the limit", () => {
    const hits = searchTaluks("a", 4);
    expect(hits.length).toBeLessThanOrEqual(4);
    expect(hits.every((h) => h.district.active)).toBe(true);
  });
  it("finds nothing for an empty or unknown name", () => {
    expect(searchTaluks("  ")).toEqual([]);
    expect(searchTaluks("zzzz")).toEqual([]);
  });
});

describe("districtRoute", () => {
  it("names the state, the district and the page", () => {
    expect(districtRoute("/en/karnataka/mandya/weather")).toEqual({ kind: "module", module: "weather", taluk: null, state: "karnataka", district: "mandya" });
    expect(districtRoute("/en/karnataka/mandya/maddur")).toMatchObject({ kind: "taluk", taluk: "maddur", district: "mandya" });
    expect(districtRoute("/en/karnataka")).toMatchObject({ state: "karnataka", district: null });
  });
  it("does not take other pages for places", () => {
    expect(districtRoute("/en/india/economy")).toMatchObject({ state: null, district: null });
    expect(districtRoute("/en")).toMatchObject({ state: null, district: null });
    expect(districtRoute(null)).toMatchObject({ state: null, district: null });
  });
});
