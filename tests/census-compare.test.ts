/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import { compareCensus2011 } from "@/lib/census-compare";

describe("compareCensus2011", () => {
  it("puts the state and India on one side when both agree", () => {
    expect(compareCensus2011("literacy", "karnataka", 70.4)).toEqual([
      { side: "below", peers: [{ place: "karnataka", value: 75.4 }, { place: "india", value: 73 }] },
    ]);
  });

  it("keeps the two apart when they differ", () => {
    expect(compareCensus2011("literacy", "karnataka", 74)).toEqual([
      { side: "below", peers: [{ place: "karnataka", value: 75.4 }] },
      { side: "above", peers: [{ place: "india", value: 73 }] },
    ]);
  });

  it("compares the figures as the page shows them", () => {
    expect(compareCensus2011("literacy", "karnataka", 75.36)[0]).toEqual({ side: "same", peers: [{ place: "karnataka", value: 75.4 }] });
  });

  it("compares with India only where the state did not exist in 2011", () => {
    expect(compareCensus2011("sexRatio", "telangana", 954)).toEqual([{ side: "above", peers: [{ place: "india", value: 943 }] }]);
  });

  it("says nothing without a figure", () => {
    expect(compareCensus2011("literacy", "maharashtra", null)).toEqual([]);
  });
});
