/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { describe, expect, it } from "vitest";
import { officeTotals, rtiDeadlines, type RtiRow } from "@/lib/civic/rti";

const row = (over: Partial<RtiRow>): RtiRow =>
  ({ id: "x", department: "PWD", year: 2025, month: 1, filed: 10, disposed: 4, pending: 6, avgDays: 20, source: "Annual report", ...over }) as RtiRow;

describe("RTI letters by office", () => {
  it("adds sent and answered over the months, and takes the newest waiting count", () => {
    const { year, months, offices } = officeTotals([
      row({}),
      row({ month: 2, filed: 5, disposed: 6, pending: 5, avgDays: 40 }),
      row({ year: 2024, filed: 900 }),
      row({ department: "Police", month: 2, pending: 9, avgDays: null }),
    ]);
    expect(year).toBe(2025);
    expect(months).toEqual([1, 2]);
    expect(offices.map((o) => o.office)).toEqual(["Police", "PWD"]);
    expect(offices[1]).toMatchObject({ filed: 15, answered: 10, waiting: 5, avgDays: 32 });
    expect(offices[0].avgDays).toBeNull();
  });

  it("leaves out rows whose source says they were estimated", () => {
    expect(officeTotals([row({ source: "Estimated from averages" })]).offices).toEqual([]);
  });
});

describe("the reader's own dates", () => {
  it("gives the reply 30 days and the first appeal 30 more", () => {
    const due = rtiDeadlines("2026-12-01");
    const day = (d?: Date) => d?.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    expect([day(due?.replyBy), day(due?.appealBy)]).toEqual(["2026-12-31", "2027-01-30"]);
  });

  it("gives nothing until a date is chosen", () => {
    expect(rtiDeadlines("")).toBeNull();
    expect(rtiDeadlines("2026-13-45")).toBeNull();
  });
});
