/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The checked facts in the repository (src/data/facts): every figure has a
 * place we know, a source and a date; comparisons and verdicts are right; and
 * the files never reach the reader's browser as a whole.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { climateChange, climateYears, compareFact, FACT_DATASETS, factDataset, factNumber } from "@/lib/facts";
import { rankOf, SURVEY_TOLERANCE, verdict } from "@/lib/facts/verdict";
import { incomeOf } from "@/components/state/facts";
import { FACT_TOPICS, SIDEBAR_MODULES } from "@/lib/constants/sidebar-modules";
import { INDIA_STATES } from "@/lib/constants/districts";

const live = INDIA_STATES.flatMap((s) => s.districts.filter((d) => d.active).map((d) => ({ state: s.slug, district: d.slug })));

describe("fact files", () => {
  it("give every dataset a source, a date and rows", () => {
    expect(new Set(FACT_DATASETS.map((d) => d.id)).size).toBe(FACT_DATASETS.length);
    for (const d of FACT_DATASETS) {
      expect(d.source.url, d.id).toMatch(/^https?:\/\//);
      expect(d.asOf, d.id).toBeTruthy();
      expect(d.rows.length, d.id).toBeGreaterThan(0);
      expect(["higher", "lower", "none"], d.id).toContain(d.goodDirection);
    }
  });

  it("name only places on our list, and say where each figure was read", () => {
    const states = new Set(INDIA_STATES.map((s) => s.slug));
    const districts = new Set(live.map((x) => x.district));
    for (const d of FACT_DATASETS)
      for (const r of d.rows) {
        const known = r.level === "india" ? r.slug === "india" : (r.level === "state" ? states : districts).has(r.slug);
        expect(known, `${d.id}: ${r.level} ${r.slug}`).toBe(true);
        expect(Boolean(r.ref || r.url), `${d.id}: ${r.slug} ${r.metric}`).toBe(true);
        if (typeof r.value === "number") expect(Number.isFinite(r.value)).toBe(true);
        else expect(r.value).not.toBe("");
      }
  });

  it("have shares between 0 and 100", () => {
    for (const d of FACT_DATASETS.filter((x) => /^nfhs|^schools-with|dropout/.test(x.id)))
      for (const r of d.rows) {
        expect(r.value as number, `${d.id} ${r.slug}`).toBeGreaterThanOrEqual(0);
        expect(r.value as number, `${d.id} ${r.slug}`).toBeLessThanOrEqual(100);
      }
  });

  it("hold the figures printed in the reports", () => {
    expect(factNumber("groundwater-extraction-2025", "district", "mandya", "gw-stage-pct")).toBe(65.85);
    expect(factNumber("nfhs5-children-stunted", "district", "mandya", "children-stunted")).toBe(24.3);
    expect(factNumber("forest-cover-2023", "state", "karnataka", "forest-cover-pct")).toBe(20.47);
  });

  it("never turn a missing figure into zero", () => {
    expect(factNumber("groundwater-extraction-2025", "district", "kolkata", "gw-stage-pct")).toBeNull();
    expect(compareFact("groundwater-extraction-2025", "gw-stage-pct", "west-bengal", "kolkata").here).toEqual([]);
  });

  it("have 66 years of heat and rain for every open district", () => {
    for (const { district } of live) expect(climateYears(district).map((y) => y.y), district).toEqual(Array.from({ length: 66 }, (_, i) => 1960 + i));
  });
});

describe("compareFact", () => {
  it("keeps the two parts of Mumbai apart", () => {
    const c = compareFact("groundwater-extraction-2025", "gw-stage-pct", "maharashtra", "mumbai");
    expect(c.here.map((h) => h.area).sort()).toEqual(["mumbai-city", "mumbai-suburban"]);
    expect(compareFact("nfhs5-children-stunted", "children-stunted", "maharashtra", "mumbai").here.map((h) => h.area).sort()).toEqual(["mumbai-city", "mumbai-suburban"]);
  });
  it("gives the state's place only when most states have a figure", () => {
    expect(compareFact("nfhs5-children-stunted", "children-stunted", "karnataka").stateRank?.of).toBeGreaterThanOrEqual(30);
    expect(compareFact("income-per-person-state", "per-capita-nsdp-current", "karnataka").stateRank).toBeNull();
  });
  it("stops on an unknown dataset", () => {
    expect(() => factDataset("no-such-thing")).toThrow();
  });
});

describe("verdict", () => {
  it("knows which way is good", () => {
    expect(verdict(24, 35, "lower", { points: 3 })).toBe("better");
    expect(verdict(24, 35, "higher", { points: 3 })).toBe("behind");
    expect(verdict(24, 35, "none")).toBeNull();
  });
  it("does not make a story out of a small gap", () => {
    expect(verdict(65.85, 66.49, "lower")).toBe("same");
    expect(verdict(38, 35, "lower", { points: 3 })).toBe("same");
  });
  it("judges a survey by the whole numbers a reader sees", () => {
    // Chennai: 50.3 beside 53.4 is shown as 50 and 53, and the page says that 3 is about the same.
    expect(verdict(50.3, 53.4, "lower", SURVEY_TOLERANCE)).toBe("same");
    expect(verdict(50.3, 53.6, "lower", SURVEY_TOLERANCE)).toBe("better");
  });

  it("ranks with 1 as the best, equal figures sharing a place", () => {
    expect(rankOf(9, [9, 5, 9, 1], "higher")).toEqual({ n: 1, of: 4 });
    expect(rankOf(5, [9, 5, 9, 1], "lower")).toEqual({ n: 2, of: 4 });
    expect(rankOf(5, [9, 5], "none")).toBeNull();
  });
});

describe("one figure everywhere", () => {
  it("rounds the rise in heat once, from the yearly figures", () => {
    const rise = (d: string) => { const c = climateChange(d)!; return Math.round((c.mean.now - c.mean.then) * 10) / 10; };
    expect(rise("bengaluru-urban")).toBe(1.2);
    expect(rise("kolkata")).toBe(0.7);
  });

  it("gives a state the income that its district pages show for the same year", () => {
    for (const slug of ["karnataka", "maharashtra", "telangana", "uttar-pradesh"]) expect(incomeOf(slug)?.m.value, slug).toBe(factNumber("income-per-person-district", "state", slug, "per-capita-district-income"));
    // Tamil Nadu's own book stops a year earlier; West Bengal and Delhi have none.
    for (const slug of ["tamil-nadu", "west-bengal", "delhi"]) expect(incomeOf(slug)?.id, slug).toBe("income-per-person-state");
  });
});

describe("fact topics", () => {
  it("are topics of the registry", () => {
    const slugs = new Set(SIDEBAR_MODULES.map((m) => m.slug));
    for (const x of FACT_TOPICS) expect(slugs.has(x), x).toBe(true);
  });
  it("keep the fact files out of the browser: client files import only types from them", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !f.startsWith("generated"));
    for (const f of files) {
      const text = readFileSync(path.join("src", f), "utf8");
      if (!/^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*["']use client["']/.test(text)) continue;
      expect(/import\s+(?!type\b)[^;]*from\s+["']@\/(lib\/facts["']|data\/facts)/.test(text), f).toBe(false);
    }
  });
});

describe("India beside the state", () => {
  it("has a figure for the country wherever the source prints one", () => {
    for (const [id, metric] of [["nfhs5-children-stunted", "children-stunted"], ["nfhs6-births-in-hospital", "births-in-hospital"], ["groundwater-extraction-2025", "gw-stage-pct"], ["unemployment-rate", "unemployment-rate-15plus"]] as const)
      expect(compareFact(id, metric, "karnataka").india, id).not.toBeNull();
  });
});
