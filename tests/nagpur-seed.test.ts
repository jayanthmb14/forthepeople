/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// seedNagpurDemographics against an in-memory stand-in for the Prisma
// client: no database, only the calls the seed makes. Covers the review
// findings: existing PopulationHistory rows (1991, 2001, 2011) are repaired
// on re-runs, and re-running never duplicates rows.
import { describe, expect, it, vi } from "vitest";
import { seedNagpurDemographics } from "../prisma/seed-nagpur-demographics";

type Row = Record<string, unknown> & { id: string; districtId: string; year: number };
type Profile = Record<string, unknown> & { districtId: string; year: number; dataset: string };

const DISTRICT_ID = "nagpur-id";

function fakeClient(history: Row[] = [], profiles: Profile[] = []) {
  let nextId = 1;
  const client = {
    district: {
      findFirstOrThrow: async () => ({ id: DISTRICT_ID }),
    },
    demographicProfile: {
      upsert: async ({ where, update, create }: {
        where: { districtId_year_dataset: { districtId: string; year: number; dataset: string } };
        update: Record<string, unknown>;
        create: Profile;
      }) => {
        const k = where.districtId_year_dataset;
        const hit = profiles.find((p) => p.districtId === k.districtId && p.year === k.year && p.dataset === k.dataset);
        if (hit) Object.assign(hit, update);
        else profiles.push({ ...create });
      },
    },
    populationHistory: {
      findFirst: async ({ where }: { where: { districtId: string; year: number } }) =>
        history.find((r) => r.districtId === where.districtId && r.year === where.year) ?? null,
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        Object.assign(history.find((r) => r.id === where.id)!, data);
      },
      create: async ({ data }: { data: Omit<Row, "id"> }) => {
        history.push({ id: `new-${nextId++}`, ...data } as Row);
      },
    },
    $disconnect: vi.fn(),
  };
  return { client: client as unknown as Parameters<typeof seedNagpurDemographics>[0], history, profiles };
}

const byYear = (history: Row[], year: number) => history.filter((r) => r.year === year);

describe("seedNagpurDemographics", () => {
  beforeAllQuiet();

  it("creates the three Census history rows on a fresh database", async () => {
    const { client, history } = fakeClient();
    await seedNagpurDemographics(client);
    expect(history.map((r) => [r.year, r.population])).toEqual([
      [1991, 3287139],
      [2001, 4067637],
      [2011, 4653570],
    ]);
  });

  it("repairs a stale existing 2011 row: population, sex ratio, literacy, density, source", async () => {
    const stale: Row = {
      id: "h2011", districtId: DISTRICT_ID, year: 2011,
      population: 4600000, sexRatio: 948, literacy: 80, density: 400, urbanPct: 68.3, source: "old",
    };
    const { client, history } = fakeClient([stale]);
    await seedNagpurDemographics(client);
    const row = byYear(history, 2011)[0];
    expect(row).toMatchObject({
      population: 4653570,
      sexRatio: 951,
      literacy: 88.39,
      density: 470,
      source: "Census of India 2011 — Primary Census Abstract",
    });
    // A field this seed does not supply keeps its stored value.
    expect(row.urbanPct).toBe(68.3);
  });

  it("corrects an existing 1991 row to 3,287,139", async () => {
    const { client, history } = fakeClient([
      { id: "h1991", districtId: DISTRICT_ID, year: 1991, population: 3287000, source: "old" },
    ]);
    await seedNagpurDemographics(client);
    expect(byYear(history, 1991)[0].population).toBe(3287139);
    expect(byYear(history, 1991)[0].source).toContain("nagpur.gov.in/demography");
  });

  it("syncs an existing 2001 row without adding optional values the seed does not supply", async () => {
    const { client, history } = fakeClient([
      { id: "h2001", districtId: DISTRICT_ID, year: 2001, population: 4000000, source: "old" },
    ]);
    await seedNagpurDemographics(client);
    const row = byYear(history, 2001)[0];
    expect(row.population).toBe(4067637);
    expect(row.source).toBe("Census of India 2001 (via nagpur.gov.in/demography)");
    for (const key of ["sexRatio", "literacy", "density", "urbanPct"]) expect(key in row).toBe(false);
  });

  it("is idempotent: a second run adds no rows and changes nothing", async () => {
    const { client, history, profiles } = fakeClient();
    await seedNagpurDemographics(client);
    const afterFirst = JSON.stringify({ history, profiles });
    await seedNagpurDemographics(client);
    expect(history).toHaveLength(3);
    expect(new Set(history.map((r) => r.year)).size).toBe(3);
    expect(JSON.stringify({ history, profiles })).toBe(afterFirst);
  });

  it("updates an existing Census 2011 demographic profile", async () => {
    const { client, profiles } = fakeClient([], [
      {
        districtId: DISTRICT_ID, year: 2011, dataset: "Census 2011",
        totalPopulation: 1, sexRatio: 900, literacyTotal: 70, density: 1, areaSqKm: 1,
      },
    ]);
    await seedNagpurDemographics(client);
    const census = profiles.filter((p) => p.dataset === "Census 2011");
    expect(census).toHaveLength(1);
    expect(census[0]).toMatchObject({
      totalPopulation: 4653570,
      malePopulation: 2384975,
      femalePopulation: 2268595,
      sexRatio: 951,
      literacyTotal: 88.39,
      areaSqKm: 9892,
      density: 470,
    });
  });
});

function beforeAllQuiet() {
  // The seed logs one summary line per run; keep test output clean.
  vi.spyOn(console, "log").mockImplementation(() => {});
}
