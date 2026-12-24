import { describe, expect, it } from "vitest";
import { seatsByParty, typeKey } from "@/lib/civic/election-results";

const seat = (electionType: string, year: number, winnerParty: string) => ({ electionType, year, winnerParty });

describe("seatsByParty", () => {
  it("counts the newest election with two or more seats, most seats first", () => {
    const rows = [seat("ASSEMBLY", 2023, "A"), seat("Assembly", 2023, "B"), seat("assembly", 2023, "B"), seat("LOK_SABHA", 2024, "A"), seat("ASSEMBLY", 2018, "A"), seat("ASSEMBLY", 2018, "A")];
    expect(seatsByParty(rows)).toEqual({ type: "ASSEMBLY", year: 2023, parties: [{ party: "B", n: 2 }, { party: "A", n: 1 }] });
  });

  it("says nothing when no election filled two seats", () => {
    expect(seatsByParty([seat("LOK_SABHA", 2024, "A")])).toBeNull();
  });

  it("reads every spelling of a type as one", () => {
    expect(typeKey("Lok Sabha")).toBe(typeKey("LOK_SABHA"));
  });
});
