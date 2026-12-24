/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import {
  DATASETS,
  fyStartDate,
  isPrimary,
  judgeDataset,
  rejudged,
  ruleFor,
  topicHasContent,
  topicSummary,
  yearEndDate,
  type DatasetFreshness,
} from "@/lib/freshness";
import { MODULE_FRESHNESS, MODULE_GROUPS, SIDEBAR_MODULES, getGroupedModules } from "@/lib/constants/sidebar-modules";

const NOW = new Date("2026-09-27T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000);

describe("judgeDataset", () => {
  const weather = ruleFor("weather"); // 6 h

  it("is current inside the expected age", () => {
    expect(judgeDataset({ rows: 5, dataDate: hoursAgo(2), rule: weather, now: NOW }).status).toBe("current");
  });

  it("is late past the expected age and counts days", () => {
    const j = judgeDataset({ rows: 5, dataDate: hoursAgo(160 * 24), rule: weather, now: NOW });
    expect(j.status).toBe("late");
    expect(j.ageDays).toBe(160);
    expect(j.lateByDays).toBe(159);
  });

  it("does not call a reading a day late when it is only hours late", () => {
    expect(judgeDataset({ rows: 5, dataDate: hoursAgo(11), rule: weather, now: NOW })).toMatchObject({ status: "late", lateByDays: 0 });
  });

  it("is not collected when there are no rows, whatever the date", () => {
    expect(judgeDataset({ rows: 0, dataDate: hoursAgo(1), rule: weather, now: NOW }).status).toBe("not_collected");
  });

  it("honours an explicit not-collected flag", () => {
    expect(judgeDataset({ rows: 3, dataDate: hoursAgo(1), rule: weather, notCollected: true, now: NOW }).status).toBe(
      "not_collected",
    );
  });

  it("is unknown when rows exist but no date does", () => {
    expect(judgeDataset({ rows: 8, dataDate: null, rule: ruleFor("buses"), now: NOW }).status).toBe("unknown");
  });

  it("never marks reference content late", () => {
    expect(judgeDataset({ rows: 3, dataDate: hoursAgo(9999), rule: ruleFor("famous"), now: NOW }).status).toBe("reference");
  });

  it("treats future dates (scheduled releases) as age zero", () => {
    const j = judgeDataset({ rows: 1, dataDate: hoursAgo(-48), rule: ruleFor("canals"), now: NOW });
    expect(j.status).toBe("current");
    expect(j.ageDays).toBe(0);
  });
});

describe("periods", () => {
  it("reads the start of a financial year in several spellings", () => {
    expect(fyStartDate("2025-26")?.toISOString()).toBe("2025-04-01T00:00:00.000Z");
    expect(fyStartDate("FY 2024-2025")?.toISOString()).toBe("2024-04-01T00:00:00.000Z");
    expect(fyStartDate("")).toBeNull();
    expect(fyStartDate("n/a")).toBeNull();
  });

  it("ends a calendar year on 31 December", () => {
    expect(yearEndDate(2024)?.toISOString()).toBe("2024-12-31T00:00:00.000Z");
    expect(yearEndDate(null)).toBeNull();
  });

  it("keeps this year's budget current and last year's late", () => {
    const budget = ruleFor("budget");
    expect(judgeDataset({ rows: 5, dataDate: fyStartDate("2026-27"), rule: budget, now: NOW }).status).toBe("current");
    expect(judgeDataset({ rows: 5, dataDate: fyStartDate("2025-26"), rule: budget, now: NOW }).status).toBe("late");
  });

  it("keeps the 2011 census inside its 20-year window", () => {
    expect(judgeDataset({ rows: 1, dataDate: yearEndDate(2011), rule: ruleFor("census"), now: NOW }).status).toBe("current");
  });
});

describe("registry", () => {
  it("gives every dataset a known module and exactly one main dataset per module", () => {
    const slugs = new Set(SIDEBAR_MODULES.map((m) => m.slug));
    const mains = new Map<string, number>();
    for (const d of DATASETS) {
      expect(slugs.has(d.module)).toBe(true);
      if (isPrimary(d.key)) mains.set(d.module, (mains.get(d.module) ?? 0) + 1);
    }
    for (const n of mains.values()) expect(n).toBe(1);
  });

  it("has a rule for every main dataset", () => {
    for (const d of DATASETS) if (isPrimary(d.key)) expect(MODULE_FRESHNESS[d.module]).toBeDefined();
  });

  it("uses the owner's thresholds for the fast feeds", () => {
    expect(MODULE_FRESHNESS.weather.maxAgeHours).toBe(9);
    expect(MODULE_FRESHNESS.news.maxAgeHours).toBe(24);
    expect(MODULE_FRESHNESS.alerts.maxAgeHours).toBe(24);
    expect(MODULE_FRESHNESS.water.maxAgeHours).toBe(72);
    expect(MODULE_FRESHNESS.crops.maxAgeHours).toBe(168);
  });
});

describe("the six groups (design v6)", () => {
  it("places every topic in exactly one group, in the order of the tabs", () => {
    const groups = getGroupedModules();
    expect(groups.map((g) => g.key)).toEqual(["today", "whoRuns", "money", "dailyLife", "getHelp", "about"]);
    expect(MODULE_GROUPS).toHaveLength(6);
    const slugs = groups.flatMap((g) => g.modules.map((m) => m.slug));
    expect(slugs).toEqual(SIDEBAR_MODULES.map((m) => m.slug));
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(groups[0].modules[0].slug).toBe("overview");
  });
});

describe("topicHasContent: one answer for tabs, lists and notices", () => {
  const d = (module: string, status: DatasetFreshness["status"]) => ({ module, status });

  it("looks at every dataset of the topic, not only the main one", () => {
    // Bengaluru Urban: no crime figures, but 44 police stations.
    expect(topicHasContent("police", [d("police", "not_collected"), d("police", "reference")])).toBe(true);
    expect(topicHasContent("police", [d("police", "not_collected"), d("police", "not_collected")])).toBe(false);
  });

  it("shows elections when only the election dates are known", () => {
    const keys = DATASETS.filter((x) => x.module === "elections").map((x) => x.key);
    expect(keys).toEqual(["elections", "electionDates"]);
    expect(topicHasContent("elections", [d("elections", "not_collected"), d("elections", "reference")])).toBe(true);
  });

  it("late or undated data still counts", () => {
    expect(topicHasContent("weather", [d("weather", "late")])).toBe(true);
    expect(topicHasContent("schools", [d("schools", "unknown")])).toBe(true);
  });

  it("keeps guides, maps and our own pages, and everything while loading", () => {
    expect(topicHasContent("map", [d("weather", "current")])).toBe(true);
    expect(topicHasContent("weather", [])).toBe(true);
  });
});

describe("topicSummary", () => {
  const row = (module: string, status: DatasetFreshness["status"], primary = true) => ({ module, status, primary });

  it("counts topics, not datasets or feeds", () => {
    const s = topicSummary([
      row("weather", "current"),
      row("weather", "not_collected", false),
      row("water", "late"),
      row("water", "not_collected", false),
      // No crime figures, but a list of stations: the topic has data.
      row("police", "not_collected"),
      row("police", "reference", false),
      row("power", "not_collected"),
    ]);
    expect(s).toEqual({ topics: 4, withData: 3, late: 1 });
  });
});

describe("rejudged: a dataset read from an older file", () => {
  const row = {
    module: "alerts", key: "alerts", primary: true, rows: 3, dataDate: "2026-12-24T06:00:00.000Z", period: null, periodKind: null,
    lastChecked: "2026-12-24T06:00:00.000Z", maxAgeHours: 24, every: "onChange", method: "auto", estimate: false,
    status: "current", ageDays: 0, ageHours: 1, lateByDays: null,
  } as const;
  it("turns late once the reader's clock passes the limit", () => {
    expect(rejudged(row, new Date("2026-12-24T20:00:00Z")).status).toBe("current");
    expect(rejudged(row, new Date("2026-12-27T06:00:00Z"))).toMatchObject({ status: "late", ageDays: 3, lateByDays: 2 });
  });
  it("never makes a late dataset current, nor touches one we do not collect", () => {
    const behind = { ...row, status: "late", lateByDays: 9 } as const;
    expect(rejudged(behind, new Date("2026-12-24T20:00:00Z"))).toMatchObject({ status: "late", lateByDays: 9 });
    const none = { ...row, status: "not_collected" } as const;
    expect(rejudged(none, new Date("2027-12-24T20:00:00Z"))).toBe(none);
  });
});
