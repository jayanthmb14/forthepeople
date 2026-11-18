import { describe, expect, it } from "vitest";
import { nextElectionsFor, NEXT_ELECTIONS_CHECKED } from "@/lib/next-elections";

const LIVE: Array<[string, string]> = [
  ["karnataka", "mysuru"],
  ["karnataka", "mandya"],
  ["karnataka", "bengaluru-urban"],
  ["maharashtra", "pune"],
  ["maharashtra", "mumbai"],
  ["telangana", "hyderabad"],
  ["tamil-nadu", "chennai"],
  ["west-bengal", "kolkata"],
  ["uttar-pradesh", "lucknow"],
  ["delhi", "new-delhi"],
];

describe("nextElectionsFor", () => {
  it("every live district has a Lok Sabha row first and an assembly row second", () => {
    for (const [s, d] of LIVE) {
      const rows = nextElectionsFor(s, d);
      expect(rows[0].level, d).toBe("lokSabha");
      expect(rows[1].level, d).toBe("assembly");
    }
  });

  it("every row carries at least one source, and only well-formed due dates", () => {
    for (const [s, d] of LIVE) {
      for (const r of nextElectionsFor(s, d)) {
        expect(r.sources.length, `${d}/${r.id}`).toBeGreaterThan(0);
        for (const src of r.sources) expect(src.href).toMatch(/^https:\/\//);
        if (r.kind === "dueBy" || r.kind === "courtOrder") {
          expect(r.due, `${d}/${r.id}`).toBeDefined();
          if (r.due?.month !== undefined) expect(r.due.month).toBeGreaterThanOrEqual(1);
          if (r.due?.month !== undefined) expect(r.due.month).toBeLessThanOrEqual(12);
        } else {
          // "not yet announced" / "none" never carry a date.
          expect(r.due, `${d}/${r.id}`).toBeUndefined();
        }
      }
    }
  });

  it("row ids are unique within a district", () => {
    for (const [s, d] of LIVE) {
      const ids = nextElectionsFor(s, d).map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("Karnataka's assembly is due by May 2028, the Lok Sabha by June 2029", () => {
    const rows = nextElectionsFor("karnataka", "mysuru");
    expect(rows[0].due).toEqual({ year: 2029, month: 6 });
    expect(rows[1].due).toEqual({ year: 2028, month: 5 });
  });

  it("Mysuru's city corporation is 'not announced' (no guessed date)", () => {
    const corp = nextElectionsFor("karnataka", "mysuru").find((r) => r.id === "mysuruCorporation")!;
    expect(corp.kind).toBe("notAnnounced");
    expect(corp.due).toBeUndefined();
  });

  it("an unknown state shows nothing rather than a guess", () => {
    expect(nextElectionsFor("goa", "north-goa")).toEqual([]);
  });

  it("records the day the statuses were checked", () => {
    expect(NEXT_ELECTIONS_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
