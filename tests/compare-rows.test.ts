/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Which rows /compare shows (src/app/[locale]/compare/compare-rows.ts).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { groupForModule, latestBudget, shownRows, twoDistricts } from "@/app/[locale]/compare/compare-rows";

const show = String;

describe("comparison rows", () => {
  it("drops a row nobody has, and a stored 0 is no count", () => {
    const rows = shownRows([
      { key: "schools", a: 0, b: 12, show },
      { key: "police", a: 0, b: null, show },
    ]);
    expect(rows.map((r) => [r.key, r.a, r.b])).toEqual([["schools", null, 12]]);
  });

  it("keeps 0 mm of rain as a reading", () => {
    expect(shownRows([{ key: "rainfall", a: 0, b: undefined, show }], { zeroIsAFigure: true })).toHaveLength(1);
  });

  it("adds up the newest year and says nothing about spending that is not published", () => {
    expect(
      latestBudget([
        { fiscalYear: "2025-26", allocated: 100, spent: 0 },
        { fiscalYear: "2025-26", allocated: 50, spent: 0 },
        { fiscalYear: "2024-25", allocated: 900, spent: 900 },
      ]),
    ).toEqual({ year: "2025-26", total: 150, spent: null, usedPct: null });
    expect(latestBudget([])).toBeNull();
  });

  it("sends a topic to its group", () => {
    expect(groupForModule("schools")).toBe("place");
    expect(groupForModule("crops")).toBeNull();
  });

  it("names and explains every figure in en, hi and kn", () => {
    const keys = "population density literacy sexRatio area taluks schools police projects schemes budget spent utilisation temperature humidity rainfall".split(" ");
    for (const l of ["en", "hi", "kn"]) {
      const m = JSON.parse(readFileSync(path.join(__dirname, "..", "src", "dictionaries", l, "page_compare.json"), "utf8"));
      for (const k of keys) expect(m[`m_${k}`] && m[`help_${k}`], `${l}: ${k}`).toBeTruthy();
    }
  });
});

describe("twoDistricts", () => {
  const known = ["mandya", "mysuru", "pune"];
  it("takes the asked districts", () => {
    expect(twoDistricts("pune", "mysuru", known)).toEqual(["pune", "mysuru"]);
  });
  it("never compares a district with itself", () => {
    expect(twoDistricts("pune", "pune", known)).toEqual(["pune", "mandya"]);
    expect(twoDistricts("nowhere", "mandya", known)).toEqual(["mysuru", "mandya"]);
    expect(twoDistricts("mandya", null, known)).toEqual(["mandya", "mysuru"]);
    expect(twoDistricts(null, null, known)).toEqual(["mandya", "mysuru"]);
  });
});
