import { describe, expect, it } from "vitest";
import { nextCensusPlan, projectDistrictPopulation, STATE_PROJECTIONS } from "@/lib/population-projection";

describe("projectDistrictPopulation", () => {
  const est = (v: ReturnType<typeof projectDistrictPopulation>) => {
    if (!v || v.kind !== "estimate") throw new Error("expected an estimate");
    return v.projection;
  };

  it("applies the state's official growth to the district's Census 2011 count", () => {
    // Karnataka: 61,095 → 68,962 thousand (Technical Group, Table 8, 1 March). Mysuru 2001: 2,641,027.
    const p = est(projectDistrictPopulation(3_001_127, "karnataka", 2_641_027));
    expect(p.factor).toBeCloseTo(68_962 / 61_095, 10);
    expect(p.growthPct).toBe(12.9);
    expect(p.estimate).toBeCloseTo(3_387_572, 0);
    expect(p.rounded).toBe(3_390_000);
    expect(p.priorGrowthPct).toBe(13.6);
  });

  it("covers every state of the live districts", () => {
    for (const s of ["karnataka", "maharashtra", "telangana", "tamil-nadu", "west-bengal", "uttar-pradesh", "delhi"]) {
      const row = STATE_PROJECTIONS[s];
      expect(row.projected2026).toBeGreaterThan(row.census2011);
    }
  });

  it("is null without a verified state or without the Census counts it needs", () => {
    expect(projectDistrictPopulation(1_000_000, "goa", 900_000)).toBeNull();
    expect(projectDistrictPopulation(null, "karnataka", 900_000)).toBeNull();
    expect(projectDistrictPopulation(0, "karnataka", 900_000)).toBeNull();
    expect(projectDistrictPopulation(1_000_000, "karnataka", null)).toBeNull();
  });

  it("keeps the districts of one state in the same proportion", () => {
    const a = est(projectDistrictPopulation(9_429_408, "maharashtra", 7_232_555));
    const b = est(projectDistrictPopulation(12_442_373, "maharashtra", 7_232_555));
    expect(a.estimate / b.estimate).toBeCloseTo(9_429_408 / 12_442_373, 10);
  });

  it("gives no estimate to a district that shrank or grew far slower than its state", () => {
    // New Delhi district: 179,112 → 142,004. Kolkata: 4,572,876 → 4,496,694. Mandya: 1,763,705 → 1,805,769.
    expect(projectDistrictPopulation(142_004, "delhi", 179_112)?.kind).toBe("unreliable");
    expect(projectDistrictPopulation(4_496_694, "west-bengal", 4_572_876)?.kind).toBe("unreliable");
    const mandya = projectDistrictPopulation(1_805_769, "karnataka", 1_763_705);
    expect(mandya?.kind).toBe("unreliable");
    if (mandya?.kind === "unreliable") {
      expect(mandya.priorGrowthPct).toBe(2.4);
      expect(mandya.stateTenYearPct).toBe(8.4);
    }
  });

  it("still estimates fast-growing and keeping-pace districts", () => {
    expect(projectDistrictPopulation(9_621_551, "karnataka", 6_537_124)?.kind).toBe("estimate"); // Bengaluru Urban
    expect(projectDistrictPopulation(4_589_838, "uttar-pradesh", 3_647_834)?.kind).toBe("estimate"); // Lucknow
    expect(projectDistrictPopulation(4_646_732, "tamil-nadu", 4_343_645)?.kind).toBe("estimate"); // Chennai
    expect(projectDistrictPopulation(9_429_408, "maharashtra", 7_232_555)?.kind).toBe("estimate"); // Pune
  });
});

describe("nextCensusPlan", () => {
  it("Uttar Pradesh was moved ahead; the rest follow the February 2027 plan", () => {
    expect(nextCensusPlan("uttar-pradesh")).toBe("advanced");
    expect(nextCensusPlan("karnataka")).toBe("february2027");
    expect(nextCensusPlan("delhi")).toBe("february2027");
  });
});
