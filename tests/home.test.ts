/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Home page (v5.1) — the pure rules behind the map card and the source
 * line (src/components/home/home-picks.ts). No database, no React.
 */
import { describe, expect, it } from "vitest";
import { basicPrices, buildMapStat, sourceLine } from "@/components/home/home-picks";

describe("sourceLine", () => {
  it("names each source once and gives the oldest day anything was checked", () => {
    const mha = { source: "MHA", sourceUrl: "https://www.mha.gov.in/", asOf: "2026-09-27T00:00:00.000Z" };
    expect(sourceLine([mha, { ...mha, asOf: "2026-08-01T00:00:00.000Z" }, { source: "Survey of India", sourceUrl: null, asOf: "2026-09-30T00:00:00.000Z" }])).toEqual({
      sources: [{ name: "MHA", url: "https://www.mha.gov.in/" }, { name: "Survey of India", url: null }],
      checked: "2026-08-01T00:00:00.000Z",
    });
    expect(sourceLine([])).toEqual({ sources: [], checked: null });
  });
});

describe("buildMapStat", () => {
  const base = { profile: null, census: null, districtPopulation: null, projects: null, newest: null };

  it("population: census profile, then the Census row, then the district row as an estimate", () => {
    expect(buildMapStat({ ...base, profile: { totalPopulation: 1805769, dataset: "Census 2011" }, census: { year: 2011, population: 1 }, districtPopulation: 2 }).population).toEqual({
      value: 1805769,
      dataset: "Census 2011",
      estimate: false,
    });
    expect(buildMapStat({ ...base, census: { year: 2011, population: 1805769 }, districtPopulation: 1940428 }).population).toEqual({
      value: 1805769,
      dataset: "Census 2011",
      estimate: false,
    });
    expect(buildMapStat({ ...base, districtPopulation: 1940428 }).population).toEqual({ value: 1940428, dataset: null, estimate: true });
    expect(buildMapStat(base).population).toBeNull();
  });

  it("being built = the building stage only, renamings left out; null when there are no projects", () => {
    const projects = [
      { status: "In Progress", name: "Ring road" },
      { status: "UNDER_CONSTRUCTION", name: "Bus stand" },
      { status: "PROPOSED", name: "Metro" },
      { status: "COMPLETED", name: "Flyover" },
      { status: "Ongoing", name: "Station renamed to X" },
    ];
    expect(buildMapStat({ ...base, projects }).building).toBe(2);
    expect(buildMapStat({ ...base, projects: [] }).building).toBeNull();
    expect(buildMapStat({ ...base, projects: [{ status: "PROPOSED", name: "Metro" }] }).building).toBe(0);
  });
});

describe("everyday prices under the search", () => {
  const now = Date.parse("2026-12-25T06:00:00Z");
  const series = (v: number, d: string) => ({ points: [{ d, v }] }) as never;
  const fuel = { asOf: "2026-12-24", cities: [{ city: "Delhi", petrol: 102.12, diesel: 95.2 }] } as never;

  it("shows gold, silver and Delhi's petrol and diesel with their day", () => {
    const list = basicPrices({ gold24: series(12545, "2026-12-24"), silver: series(147800, "2026-12-24") }, fuel, now);
    expect(list.map((p) => [p.key, p.value, p.day])).toEqual([
      ["gold24", 12545, "2026-12-24"],
      ["silver", 147800, "2026-12-24"],
      ["petrol", 102.12, "2026-12-24"],
      ["diesel", 95.2, "2026-12-24"],
    ]);
  });
  it("leaves out an old or missing price", () => {
    expect(basicPrices({ gold24: series(12545, "2026-12-01") }, null, now)).toEqual([]);
  });
});
