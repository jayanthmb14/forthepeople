import { describe, expect, it } from "vitest";
import { crimeSummary, isEstimate } from "@/lib/civic/crime-rows";

const row = (id: string, year: number, category: string, count: number, source = "NCRB") => ({ id, year, category, count, source });

describe("crimeSummary", () => {
  it("compares the newest NCRB year with the one before and lists the rest apart", () => {
    const s = crimeSummary([
      row("t1", 2023, "IPC Crimes Total", 500),
      row("t0", 2022, "IPC Crimes Total", 400),
      row("a1", 2023, "Theft", 90),
      row("a0", 2022, "Theft", 100),
      row("b1", 2023, "Murder", 9),
      row("c1", 2023, "Robbery", 120),
    ]);
    expect(s).toMatchObject({ year: 2023, prevYear: 2022, total: 500, prevTotal: 400 });
    expect(s.types.map((x) => [x.row.category, x.row.count, x.before])).toEqual([["Robbery", 120, null], ["Theft", 90, 100], ["Murder", 9, null]]);
    expect(s.rest.map((r) => r.id)).toEqual(["a0"]);
  });

  it("never counts an estimate or another source as an NCRB figure", () => {
    const s = crimeSummary([row("e", 2024, "Theft", 70, "NCRB (estimated)"), row("p", 2024, "Theft", 60, "City police annual report")]);
    expect(s).toMatchObject({ year: null, total: null, types: [] });
    expect(s.rest).toHaveLength(2);
    expect(isEstimate("Estimated from state totals")).toBe(true);
  });
});
