import { describe, expect, it } from "vitest";
import { electionRows, nextDated, type CalendarElection } from "@/lib/election-rows";
import { nextElectionsFor } from "@/lib/next-elections";

const NOW = Date.parse("2026-12-25T00:00:00Z");
const event = (id: string, type: string, extra: Partial<CalendarElection> = {}): CalendarElection => ({ id, type, district: null, pollingDate: null, nextExpected: null, ...extra });
const CALENDAR = [
  event("ls", "LOK_SABHA", { nextExpected: "2029-05-01T00:00:00Z" }),
  event("vs", "STATE_ASSEMBLY", { nextExpected: "2028-05-01T00:00:00Z" }),
];

describe("electionRows", () => {
  it("lists each election once, soonest first and undated ones after", () => {
    const rows = electionRows(nextElectionsFor("karnataka", "mandya"), CALENDAR, NOW);
    expect(rows.map((r) => r.key)).toEqual(["assemblyKarnataka", "lokSabha", "zpTpKarnataka"]);
    expect(rows[0].event?.id).toBe("vs");
    expect(rows[2].at).toBeNull();
    expect(nextDated(rows, NOW)?.key).toBe("assemblyKarnataka");
  });

  it("puts an announced polling day before a due month", () => {
    const rows = electionRows(nextElectionsFor("karnataka", "mandya"), [event("ls", "LOK_SABHA", { pollingDate: "2027-01-20T00:00:00Z" })], NOW);
    expect(rows[0].key).toBe("lokSabha");
  });

  it("keeps calendar rows of a district we have not checked, and past ones last", () => {
    const rows = electionRows([], [event("old", "MUNICIPAL", { pollingDate: "2026-01-15T00:00:00Z" }), ...CALENDAR], NOW);
    expect(rows.map((r) => r.key)).toEqual(["vs", "ls", "old"]);
    expect(nextDated([], NOW)).toBeNull();
  });

  it("does not call a due month past until the month is over", () => {
    const rows = electionRows(nextElectionsFor("karnataka", "bengaluru-urban"), [], NOW);
    expect(nextDated(rows, NOW)?.key).toBe("bengaluruCorporations");
  });
});
