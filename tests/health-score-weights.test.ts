/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it, vi } from "vitest";

// health-score.ts imports the Prisma client; the helpers under test are pure.
vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@/scraper/lib/district-snapshot", () => ({ readDistrictSnapshot: async () => null }));

import { getDistrictType } from "@/lib/health-score";

describe("getDistrictType (which report-card weights a district gets)", () => {
  it("uses the Census urban share first", () => {
    // Mandya: 1.8 M people but 17 % urban — rural, not "urban" (Sept 2026 audit).
    expect(getDistrictType(1_805_769, 364, 17.08)).toBe("rural");
    // Chennai, Kolkata, Hyderabad, New Delhi: all-urban districts are metros.
    expect(getDistrictType(4_646_732, 26_553, 100)).toBe("metro");
    expect(getDistrictType(142_004, 4_057, 100)).toBe("metro");
    // Mysuru: 41.5 % urban.
    expect(getDistrictType(3_001_127, 476, 41.5)).toBe("urban");
    // Pune: 61 % urban but 9.4 M people.
    expect(getDistrictType(9_429_408, 603, 60.89)).toBe("metro");
  });

  it("falls back to population and density without an urban share", () => {
    expect(getDistrictType(null, null, null)).toBe("rural");
    expect(getDistrictType(undefined, undefined)).toBe("rural");
    expect(getDistrictType(6_000_000, 100, null)).toBe("metro");
    expect(getDistrictType(2_000_000, 100, null)).toBe("urban");
    expect(getDistrictType(800_000, 600, null)).toBe("semi-urban");
  });
});

describe("report-card measures with nothing behind them are left out, not given a stand-in number", () => {
  it("health alerts: never collected (no official source publishes district health advisories)", async () => {
    const { healthAlertsMetric } = await import("@/lib/health-score");
    expect(healthAlertsMetric()).toMatchObject({ noData: true, score: null });
  });

  it("power outages: not measured until a checked outage row exists; then outages in 30 days count", async () => {
    const { powerReliabilityMetric } = await import("@/lib/health-score");
    expect(powerReliabilityMetric(0, 0)).toMatchObject({ noData: true, score: null });
    expect(powerReliabilityMetric(12, 0)).toMatchObject({ value: 0, score: 100 });
    expect(powerReliabilityMetric(12, 4)).toMatchObject({ value: 4, score: 80 });
    expect(powerReliabilityMetric(12, 4).noData).toBeUndefined();
  });

  it("agri advisories: none on file is not measured, not a score of 0", async () => {
    const { agriAdvisoriesMetric } = await import("@/lib/health-score");
    expect(agriAdvisoriesMetric(0)).toMatchObject({ noData: true, score: null });
    expect(agriAdvisoriesMetric(3)).toMatchObject({ value: 3, score: 60 });
  });

  it("project progress: only projects being built whose progress is known", async () => {
    const { projectProgressMetric } = await import("@/lib/health-score");
    expect(
      projectProgressMetric([
        { status: "Under Construction", progressPct: 60 },
        { status: "Under Construction", progressPct: null },
        { status: "Announced", progressPct: 0 },
        { status: "Completed", progressPct: 100 },
      ]),
    ).toMatchObject({ value: 60, score: 60 });
    expect(projectProgressMetric([{ status: "Under Construction", progressPct: null }])).toMatchObject({ noData: true, score: null });
  });

  it("an area averages its measured items only, and an area with none has no score", async () => {
    const { categoryResult, healthAlertsMetric } = await import("@/lib/health-score");
    const real = { value: 80, max: 100, score: 80, label: "x" };
    expect(categoryResult({ a: real, b: healthAlertsMetric() }).score).toBe(80);
    expect(categoryResult({ b: healthAlertsMetric() }).score).toBeNull();
  });

  it("the overall score leaves out areas without a score instead of counting them as 50", async () => {
    const { overallOf } = await import("@/lib/health-score");
    const weights = { education: 12, health: 12, safety: 10 };
    expect(overallOf({ education: { score: 90 }, health: { score: null }, safety: { score: 68 } }, weights)).toBe(80);
    expect(overallOf({ health: { score: null } }, weights)).toBeNull();
  });

  it("dataCoverage counts only real measures, and is ready from 70 %", async () => {
    const { dataCoverage, healthAlertsMetric, powerReliabilityMetric } = await import("@/lib/health-score");
    const real = powerReliabilityMetric(12, 0);
    expect(dataCoverage([healthAlertsMetric(), powerReliabilityMetric(0, 0), real])).toEqual({ measured: 1, total: 3, ready: false });
    expect(dataCoverage([...Array(7).fill(real), ...Array(3).fill(healthAlertsMetric())])).toEqual({ measured: 7, total: 10, ready: true });
  });

  it("no trend when the measures changed: a new dataset is not a better district", async () => {
    const { measuredKeys, scoreTrend } = await import("@/lib/health-score");
    const m = (noData?: true) => ({ value: 1, max: 1, score: noData ? null : 50, label: "x", ...(noData ? { noData } : {}) });
    const measured = measuredKeys({ education: { subMetrics: { literacy: m(), passRate: m(true) } }, districtType: "rural", dataCoverage: { measured: 1 } });
    expect(measured).toEqual(["education.literacy"]);
    expect(scoreTrend({ score: 50, measured }, { score: 60, measured })).toBe("improving");
    expect(scoreTrend({ score: 50, measured }, { score: 51, measured })).toBe("stable");
    expect(scoreTrend({ score: 50, measured }, { score: 60, measured: [...measured, "education.passRate"] })).toBeNull();
    expect(scoreTrend(null, { score: 60, measured })).toBeNull();
  });
});

describe("cropPriceStability (report card: how steady mandi prices were over 30 days)", () => {
  const day = (d: number) => new Date(Date.UTC(2026, 8, d));
  const row = (commodity: string, d: number, modalPrice: number, market = "Mandya") => ({ commodity, variety: null, market, date: day(d), modalPrice });

  it("steady prices per crop score high, however far apart the crops' prices are", async () => {
    const { cropPriceStability } = await import("@/lib/health-score");
    // Onion ₹1,500, wheat ₹2,400, areca ₹45,000 — each flat for three days.
    const rows = ["Onion:1500", "Wheat:2400", "Arecanut:45000"].flatMap((x) => {
      const [c, p] = x.split(":");
      return [1, 2, 3].map((d) => row(c, d, Number(p)));
    });
    const m = cropPriceStability(rows);
    expect(m.noData).toBeUndefined();
    expect(m.value).toBe(0);
    expect(m.score).toBe(100);
  });

  it("measures change over time within one crop and market", async () => {
    const { cropPriceStability } = await import("@/lib/health-score");
    // 1000, 1200, 800: mean 1000, population std-dev 163.3 → CV 16.3 % → score 51.
    const m = cropPriceStability([row("Tomato", 1, 1000), row("Tomato", 2, 1200), row("Tomato", 3, 800)]);
    expect(m.value).toBe(16);
    expect(m.score).toBe(51);
  });

  it("is not measured without at least three dated prices for one crop in one market", async () => {
    const { cropPriceStability } = await import("@/lib/health-score");
    const oneEach = [row("Onion", 1, 1500), row("Wheat", 1, 2400), row("Tomato", 2, 900), row("Tomato", 3, 950, "Other APMC")];
    expect(cropPriceStability(oneEach)).toMatchObject({ noData: true });
    expect(cropPriceStability([])).toMatchObject({ noData: true });
  });
});
