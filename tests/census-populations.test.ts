/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it, vi } from "vitest";

const row = (population: number, source: string | null) => ({ year: 2011, population, source, sexRatio: null, literacy: null, urbanPct: null, density: null });
const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ prisma: { district: { findMany } } }));

import { loadCensusPopulations } from "@/lib/census-2011-db";

describe("loadCensusPopulations (state page)", () => {
  it("gives every live district its checked Census row, and nothing for an unsourced one", async () => {
    findMany.mockResolvedValue([
      // Pune has no DemographicProfile row, so the state page used to leave its people out.
      { slug: "pune", populationHistory: [row(9429408, "Census of India 2011")] },
      { slug: "x", populationHistory: [row(5, "estimate")] },
      { slug: "y", populationHistory: [] },
    ]);
    expect([...(await loadCensusPopulations("maharashtra"))]).toEqual([["pune", 9429408]]);
  });
});
