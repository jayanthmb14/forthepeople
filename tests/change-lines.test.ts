import { describe, expect, it } from "vitest";
import { byDay, changeLines, type ChangeRow } from "@/lib/change-lines";

const row = (id: string, timestamp: string, over: Partial<ChangeRow> = {}): ChangeRow => ({
  id, timestamp, source: "cron", action: "create", moduleName: "weather", description: null, recordCount: 1, tableName: "WeatherReading", ...over,
});

describe("changeLines", () => {
  it("folds changes of one kind to one page on one day", () => {
    const lines = changeLines([
      row("1", "2026-12-24T10:00:00Z"),
      row("2", "2026-12-24T09:00:00Z", { moduleName: "news", recordCount: 3 }),
      row("3", "2026-12-24T08:00:00Z", { recordCount: null }),
    ]);
    expect(lines.map((l) => [l.moduleName, l.records, l.rows.length])).toEqual([["weather", 2, 2], ["news", 3, 1]]);
    expect(lines[0]).toMatchObject({ newest: "2026-12-24T10:00:00Z", oldest: "2026-12-24T08:00:00Z" });
  });

  it("uses the day in India, and keeps an edit apart from a feed", () => {
    // 19:00 UTC is already the 25th in India.
    const lines = changeLines([row("1", "2026-12-24T19:00:00Z"), row("2", "2026-12-24T18:00:00Z"), row("3", "2026-12-24T17:00:00Z", { source: "admin_edit" })]);
    expect(byDay(lines).map((d) => [d.day, d.lines.length])).toEqual([["2026-12-25", 1], ["2026-12-24", 2]]);
  });
});
