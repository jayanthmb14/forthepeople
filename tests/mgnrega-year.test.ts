/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import { lastFullYear } from "@/lib/mgnrega-display";

const years = [{ fy: "2026-2027" }, { fy: "2025-2026" }, { fy: "2024-2025" }];

describe("lastFullYear", () => {
  it("never leads with a year that is still running", () => {
    expect(lastFullYear(years, "2026-12-24")?.fy).toBe("2025-2026");
    expect(lastFullYear(years, "2027-03-31")?.fy).toBe("2025-2026");
    expect(lastFullYear(years, "2027-04-01")?.fy).toBe("2026-2027");
  });
  it("falls back to the newest year we hold", () => {
    expect(lastFullYear(years, null)?.fy).toBe("2026-2027");
    expect(lastFullYear([{ fy: "2026-2027" }], "2026-12-24")?.fy).toBe("2026-2027");
    expect(lastFullYear([], "2026-12-24")).toBeNull();
  });
});
