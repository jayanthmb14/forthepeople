/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A chart line never crosses weeks without readings.
import { describe, expect, it } from "vitest";
import { splitAtGaps } from "@/components/district/drawings/segments";

type P = { at: number; d0?: number; d1?: number };
const day = (iso: string) => Date.parse(iso);

describe("splitAtGaps", () => {
  it("joins close readings and stops at a long gap", () => {
    const rows: P[] = [
      { at: day("2026-11-10"), d0: 80 },
      { at: day("2026-11-12"), d0: 81, d1: 90 },
      { at: day("2026-12-09"), d0: 70 },
      { at: day("2026-12-13"), d1: 60 },
      { at: day("2026-12-14"), d0: 69, d1: 59 },
    ];
    const { data, runs } = splitAtGaps(rows, ["d0", "d1"]);
    expect(runs).toEqual([
      { key: "d0#0", of: "d0", points: 2 },
      { key: "d0#1", of: "d0", points: 1 },
      { key: "d0#2", of: "d0", points: 1 },
      { key: "d1#0", of: "d1", points: 1 },
      { key: "d1#1", of: "d1", points: 2 },
    ]);
    expect(data[2]).toEqual({ at: day("2026-12-09"), "d0#1": 70 });
  });

  it("adds no reading that was not there", () => {
    const rows: P[] = [{ at: 0, d0: 5 }, { at: 86_400_000 }];
    expect(splitAtGaps(rows, ["d0"]).data).toEqual([{ at: 0, "d0#0": 5 }, { at: 86_400_000 }]);
  });
});
