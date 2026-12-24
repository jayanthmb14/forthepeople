import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { electionGroups, resultSource, seatName, typeKey } from "@/lib/civic/election-results";
import { SEAT_CHANGES, seatChange } from "@/lib/civic/seat-changes";
import { ECI_RESULT_SOURCE_PREFIX, ELECTION_RESULTS_VERIFIED } from "@/lib/data-filters";
import type { Fix } from "../scripts/fix-records-2026-12/plan";

const seat = (electionType: string, year: number, winnerParty: string, votesPolled: number | null = 60, totalVoters = 100) => ({
  electionType, year, winnerParty, votesPolled, totalVoters, constituency: "X", source: "",
});

describe("electionGroups", () => {
  it("shows the newest election of each kind on its own, the one with most seats first", () => {
    const rows = [seat("LOK_SABHA", 2024, "A"), seat("ASSEMBLY", 2023, "A"), seat("Assembly", 2023, "B"), seat("assembly", 2023, "B"), seat("ASSEMBLY", 2018, "A")];
    const groups = electionGroups(rows);
    expect(groups.map((g) => [g.key, g.year, g.rows.length])).toEqual([["assembly", 2023, 3], ["loksabha", 2024, 1]]);
    expect(groups[0].parties).toEqual([{ party: "B", n: 2 }, { party: "A", n: 1 }]);
  });

  it("counts turnout over all voters, not as an average of seats, and only when every seat has a count", () => {
    expect(electionGroups([seat("ASSEMBLY", 2023, "A", 90, 100), seat("ASSEMBLY", 2023, "A", 150, 300)])[0].turnout).toBe(60);
    expect(electionGroups([seat("ASSEMBLY", 2023, "A"), seat("ASSEMBLY", 2023, "A", null)])[0].turnout).toBeNull();
    expect(electionGroups([])).toEqual([]);
  });

  it("reads every spelling of a type as one", () => {
    expect(typeKey("Lok Sabha")).toBe(typeKey("LOK_SABHA"));
  });
});

describe("seatName and resultSource", () => {
  it("separates a seat from the parts of the district in it", () => {
    expect(seatName("Mandya — covers K.R. Nagar")).toEqual({ name: "Mandya", covers: "K.R. Nagar" });
    expect(seatName("H.D. Kote (ST)")).toEqual({ name: "H.D. Kote (ST)", covers: null });
  });

  it("finds the report, its address and the day it was read", () => {
    expect(resultSource("ECI, Report 2023 (https://eci.gov.in/a), read 25 Dec 2026")).toEqual({ label: "ECI, Report 2023", href: "https://eci.gov.in/a", read: "25 Dec 2026" });
    expect(resultSource("ECI")).toEqual({ label: "ECI", href: null, read: null });
  });
});

describe("the checked rows and the seats that changed later", () => {
  const fixes = (JSON.parse(readFileSync(new URL("../scripts/fix-records-2026-12/elections.json", import.meta.url), "utf8")) as Fix[]).filter((f) => f.table === "ElectionResult" && !f.hide);

  it("names ECI's report on every row", () => {
    for (const f of fixes) expect(String((f.insert ?? f.set)!.source)).toMatch(new RegExp(`^${ECI_RESULT_SOURCE_PREFIX}, .+ \\(https://`));
  });

  it("covers exactly the districts that show results", () => {
    expect([...new Set(fixes.map((f) => f.match.district))].sort()).toEqual([...ELECTION_RESULTS_VERIFIED].sort());
  });

  it("puts each change on a seat that is shown, and on no other", () => {
    for (const c of SEAT_CHANGES) expect(fixes.some((f) => f.match.district === c.district && f.match.year === c.year && f.match.constituency === c.constituency), c.constituency).toBe(true);
    // The rows whose note speaks of a by-election or an empty seat are all in the list.
    const noted = fixes.filter((f) => /^(Seat vacant|Newer result)/.test(f.note ?? "")).map((f) => f.match.constituency).sort();
    expect(SEAT_CHANGES.map((c) => c.constituency).sort()).toEqual(noted);
    expect(seatChange("hyderabad", { electionType: "ASSEMBLY", year: 2023, constituency: "Jubilee Hills" })?.name).toBe("V. Naveen Yadav");
    expect(seatChange("pune", { electionType: "LOK_SABHA", year: 2024, constituency: "Baramati" })).toBeNull();
  });
});
