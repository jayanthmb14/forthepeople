/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { describe, expect, it } from "vitest";
import { amountOf, givenTime, runningDays } from "@/lib/civic/timetable";

describe("timetable rows", () => {
  it("reads the running days, Monday first", () => {
    expect(runningDays(["Mon", "Saturday", " sun "])).toEqual([0, 5, 6]);
    expect(runningDays(["Daily"])).toHaveLength(7);
    expect(runningDays([])).toEqual([]);
  });

  it("never shows a dash as a time", () => {
    expect(givenTime("--")).toBeNull();
    expect(givenTime("–")).toBeNull();
    expect(givenTime(null)).toBeNull();
    expect(givenTime("08:10")).toBe("08:10");
  });

  it("reads plain amounts and leaves other wordings alone", () => {
    expect(amountOf("Every 30 min")).toEqual({ n: 30, unit: "min" });
    expect(amountOf("6 hours")).toEqual({ n: 6, unit: "h" });
    expect(amountOf("4 trips a day")).toBeNull();
  });
});
