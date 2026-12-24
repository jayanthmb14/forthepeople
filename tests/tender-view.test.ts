/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import { daysLeft, statedValue } from "@/lib/tenders/view";
import { tenderList } from "@/lib/page-queries";

const NOW = new Date("2026-12-25T06:00:00Z").getTime();

describe("daysLeft", () => {
  it("counts whole days and says nothing after the deadline", () => {
    expect(daysLeft("2026-12-25T18:00:00Z", NOW)).toBe(0);
    expect(daysLeft("2026-12-28T07:00:00Z", NOW)).toBe(3);
    expect(daysLeft("2026-12-24T07:00:00Z", NOW)).toBeNull();
    expect(daysLeft("not a date", NOW)).toBeNull();
  });
});

describe("statedValue", () => {
  it("adds only the values the portals state", () => {
    expect(statedValue([{ estimatedValueInr: "250000" }, { estimatedValueInr: null }, { estimatedValueInr: "0" }, { estimatedValueInr: "50000" }])).toEqual({ n: 2, sum: 300000 });
    expect(statedValue([{ estimatedValueInr: null }, {}])).toBeNull();
  });
});

describe("tenderList", () => {
  it("keeps the count and only the fields a row shows", () => {
    const q = tenderList("mysuru");
    expect(q.url).toContain("/api/tenders/mysuru?");
    expect(q.url).toContain("status=LIVE");
    const out = q.pick!({ total: 1, page: 1, tenders: [{ id: "a", title: "Road", description: "long", authority: { name: "CFTRI" } }] } as never);
    expect(out).toEqual({ total: 1, tenders: [{ id: "a", title: "Road", authority: { name: "CFTRI" } }] });
  });
});
