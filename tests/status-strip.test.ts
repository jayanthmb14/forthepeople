/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The home page's status line says "Share market open" or "closed" only
 * when it is certain (src/components/home/status-strip.ts).
 */
import { describe, expect, it } from "vitest";
import { isNseHours, marketStatus } from "@/components/home/status-strip";

/** An IST wall-clock time as epoch ms. */
const ist = (s: string) => Date.parse(`${s}+05:30`);

describe("isNseHours", () => {
  it("is open 09:15–15:29 IST on weekdays", () => {
    expect(isNseHours(ist("2026-09-28T09:15:00"))).toBe(true); // Monday
    expect(isNseHours(ist("2026-09-28T15:29:00"))).toBe(true);
    expect(isNseHours(ist("2026-09-28T15:30:00"))).toBe(false);
    expect(isNseHours(ist("2026-09-28T09:14:00"))).toBe(false);
  });
  it("is closed at weekends", () => {
    expect(isNseHours(ist("2026-09-26T11:00:00"))).toBe(false); // Saturday
    expect(isNseHours(ist("2026-09-27T11:00:00"))).toBe(false); // Sunday
  });
});

describe("marketStatus", () => {
  const mon11 = ist("2026-09-28T11:00:00");

  it("says closed outside trading hours without any quote", () => {
    expect(marketStatus(ist("2026-09-27T21:47:00"), null)).toBe("closed");
    expect(marketStatus(ist("2026-09-28T08:00:00"), null)).toBe("closed");
  });

  it("says nothing in trading hours until the quote is known", () => {
    expect(marketStatus(mon11, null)).toBeNull();
  });

  it("says open when the newest quote is recent", () => {
    const q = { quoteAsOf: new Date(ist("2026-09-28T10:40:00")).toISOString(), fetchedAt: new Date(ist("2026-09-28T10:41:00")).toISOString() };
    expect(marketStatus(mon11, q)).toBe("open");
  });

  it("says closed on a trading holiday (fresh snapshot, quote from an earlier day)", () => {
    const q = { quoteAsOf: new Date(ist("2026-09-25T15:30:00")).toISOString(), fetchedAt: new Date(ist("2026-09-28T10:30:00")).toISOString() };
    expect(marketStatus(mon11, q)).toBe("closed");
  });

  it("says nothing when the snapshot is from before the session (could be cached)", () => {
    // Snapshot taken at 09:00, before the bell: the old quote proves nothing.
    const q = { quoteAsOf: new Date(ist("2026-09-25T15:30:00")).toISOString(), fetchedAt: new Date(ist("2026-09-28T09:00:00")).toISOString() };
    expect(marketStatus(ist("2026-09-28T09:40:00"), q)).toBeNull();
  });

  it("says nothing when the quote is missing", () => {
    expect(marketStatus(mon11, { quoteAsOf: null, fetchedAt: null })).toBeNull();
  });
});
