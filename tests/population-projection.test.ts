import { describe, expect, it } from "vitest";
import { nextCensusPlan, projectDistrictPopulation, STATE_PROJECTIONS } from "@/lib/population-projection";

describe("projectDistrictPopulation", () => {
  it("applies the state's official growth to the district's Census 2011 count", () => {
    // Karnataka: 61,095 → 68,962 thousand (Technical Group, Table 8, 1 March).
    const p = projectDistrictPopulation(3_001_127, "karnataka")!;
    expect(p.factor).toBeCloseTo(68_962 / 61_095, 10);
    expect(p.growthPct).toBe(12.9);
    expect(p.estimate).toBeCloseTo(3_387_572, 0);
    expect(p.rounded).toBe(3_390_000);
  });

  it("covers every state of the live districts", () => {
    for (const s of ["karnataka", "maharashtra", "telangana", "tamil-nadu", "west-bengal", "uttar-pradesh", "delhi"]) {
      const row = STATE_PROJECTIONS[s];
      expect(row.projected2026).toBeGreaterThan(row.census2011);
    }
  });

  it("is null without a verified state, or without a Census count", () => {
    expect(projectDistrictPopulation(1_000_000, "goa")).toBeNull();
    expect(projectDistrictPopulation(null, "karnataka")).toBeNull();
    expect(projectDistrictPopulation(0, "karnataka")).toBeNull();
  });

  it("keeps the districts of one state in the same proportion", () => {
    const a = projectDistrictPopulation(9_429_408, "maharashtra")!;
    const b = projectDistrictPopulation(12_442_373, "maharashtra")!;
    expect(a.estimate / b.estimate).toBeCloseTo(9_429_408 / 12_442_373, 10);
  });
});

describe("nextCensusPlan", () => {
  it("Uttar Pradesh was moved ahead; the rest follow the February 2027 plan", () => {
    expect(nextCensusPlan("uttar-pradesh")).toBe("advanced");
    expect(nextCensusPlan("karnataka")).toBe("february2027");
    expect(nextCensusPlan("delhi")).toBe("february2027");
  });
});
