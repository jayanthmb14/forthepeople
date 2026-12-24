/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { describe, expect, it } from "vitest";
import { hoursOf, kindOf, sortOutages, statusOf, type Outage } from "@/lib/civic/outages";

const NOW = Date.parse("2026-12-25T06:00:00Z");
const cut = (id: string, startTime: string, endTime?: string, more?: Partial<Outage>): Outage => ({ id, area: id, startTime, endTime, ...more });

describe("power-cut notices", () => {
  it("reads the status from the clock", () => {
    expect(statusOf(cut("a", "2026-12-25T05:00:00Z", "2026-12-25T09:00:00Z"), NOW)).toBe("now");
    expect(statusOf(cut("a", "2026-12-26T05:00:00Z"), NOW)).toBe("soon");
    expect(statusOf(cut("a", "2026-12-24T05:00:00Z", "2026-12-24T09:00:00Z"), NOW)).toBe("over");
    expect(statusOf(cut("a", "2026-12-20T05:00:00Z"), NOW)).toBe("unclear");
    expect(statusOf(cut("a", "2026-12-20T05:00:00Z", undefined, { active: false }), NOW)).toBe("over");
    expect(statusOf(cut("a", "2026-12-26T05:00:00Z"), 0)).toBe("unclear");
  });

  it("never guesses a length", () => {
    expect(hoursOf(cut("a", "2026-12-25T05:00:00Z", "2026-12-25T09:30:00Z"))).toBe(4.5);
    expect(hoursOf(cut("a", "2026-12-25T05:00:00Z", undefined, { duration: "30 minutes" }))).toBe(0.5);
    expect(hoursOf(cut("a", "2026-12-25T05:00:00Z", undefined, { duration: "till evening" }))).toBeNull();
  });

  it("tells unplanned from planned", () => {
    expect(kindOf(cut("a", "", undefined, { type: "Unscheduled" }))).toBe("unplanned");
    expect(kindOf(cut("a", "", undefined, { type: "MAINTENANCE" }))).toBe("planned");
    expect(kindOf(cut("a", "", undefined, { type: "news" }))).toBeNull();
  });

  it("lists cuts on now, then the next to come, then the latest of the past", () => {
    const list = [
      cut("old", "2026-12-01T05:00:00Z", "2026-12-01T09:00:00Z"),
      cut("later", "2026-12-28T05:00:00Z"),
      cut("next", "2026-12-26T05:00:00Z"),
      cut("past", "2026-12-24T05:00:00Z", "2026-12-24T09:00:00Z"),
      cut("on", "2026-12-25T05:00:00Z", "2026-12-25T09:00:00Z"),
    ];
    expect(sortOutages(list, NOW).map((x) => x.o.id)).toEqual(["on", "next", "later", "past", "old"]);
  });
});
