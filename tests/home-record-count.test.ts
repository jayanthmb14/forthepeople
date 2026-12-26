/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const wheres: Record<string, Record<string, unknown>> = {};
  const prisma = new Proxy({} as Record<string, unknown>, {
    get(_, model: string) {
      if (model === "$transaction") return async (counts: number[]) => counts;
      if (model === "district") return { findMany: async () => [
        { slug: "mandya", name: "Mandya", tendersActive: true, state: { slug: "karnataka" } },
        { slug: "mysuru", name: "Mysuru", tendersActive: true, state: { slug: "karnataka" } },
        { slug: "mumbai", name: "Mumbai", tendersActive: false, state: { slug: "maharashtra" } },
        { slug: "patna", name: "Patna", tendersActive: false, state: { slug: "bihar" } },
      ] };
      return { count: ({ where }: { where: Record<string, unknown> }) => ((wheres[model] = where), 1) };
    },
  });
  return { wheres, prisma };
});
vi.mock("@/lib/db", () => ({ prisma: db.prisma, default: db.prisma }));

import { loadDataPointCount } from "@/components/home/home-data";
import { ECI_RESULT } from "@/lib/data-filters";

describe("the home page's record count", () => {
  beforeEach(() => Object.keys(db.wheres).forEach((k) => delete db.wheres[k]));

  it("counts only rows a page can show", async () => {
    expect(await loadDataPointCount()).toBe(Object.keys(db.wheres).length);
    // Switched-off rows used to be counted: 1,518 ended alerts, 376 leaders, 199 buses and trains.
    for (const model of ["localAlert", "leader", "busRoute", "trainSchedule", "serviceGuide", "govOffice", "famousPersonality", "scheme", "sugarFactory"]) {
      expect(db.wheres[model], model).toMatchObject({ active: true });
    }
    // Election results: only the districts and rows checked against ECI.
    expect(db.wheres.electionResult).toEqual({ ...ECI_RESULT, district: { active: true, slug: { in: ["mandya", "mysuru", "mumbai"] } } });
    // Tenders only where the tender page is open and collected; budgets only with their source.
    expect(db.wheres.tender).toMatchObject({ locationDistrict: { in: expect.arrayContaining(["Mysuru"]) } });
    expect(JSON.stringify(db.wheres.tender)).not.toContain("Mumbai");
    expect(db.wheres.budgetAllocation).toMatchObject({ sourceUrl: { not: null } });
  });
});
