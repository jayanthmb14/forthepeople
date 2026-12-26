/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Pages that turn checked facts into cards, a scorecard and a quiz: every
 * name has its words in three languages and no figure is made up.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { factDataset, factRows } from "@/lib/facts";
import { MEASURES, scoreSheets } from "@/lib/facts/scorecard";
import { localityKey, MONUMENTS_ID, PLACE_KEYS } from "@/lib/facts/monuments";

const words = (locale: string, page: string) => JSON.parse(readFileSync(path.join(__dirname, "..", "src", "dictionaries", locale, `${page}.json`), "utf8"));

describe("old places", () => {
  const rows = factDataset(MONUMENTS_ID).rows.filter((r) => r.metric === "monument-name");
  it.each(["en", "hi", "kn"])("have a name and a locality in %s", (locale) => {
    const { names, localities } = words(locale, "page_places");
    for (const r of rows) {
      const key = PLACE_KEYS[String(r.value)]?.[0];
      expect(key, String(r.value)).toBeTruthy();
      expect(names[key], key).toBeTruthy();
      expect(localities[localityKey(r.locality ?? "")], r.locality).toBeTruthy();
    }
  });
});

const OPEN = [
  ["karnataka", "mandya"], ["karnataka", "mysuru"], ["karnataka", "bengaluru-urban"], ["maharashtra", "mumbai"], ["maharashtra", "pune"],
  ["tamil-nadu", "chennai"], ["telangana", "hyderabad"], ["uttar-pradesh", "lucknow"], ["west-bengal", "kolkata"], ["delhi", "new-delhi"],
] as const;

describe("the scorecard", () => {
  it.each(OPEN)("%s / %s shows only figures that are in the data", (state, district) => {
    const sheets = scoreSheets(state, district);
    expect(sheets.length).toBe(district === "mumbai" ? 2 : 1);
    for (const { rows } of sheets) {
      expect(rows.length).toBeGreaterThanOrEqual(6);
      expect(rows.length).toBeLessThanOrEqual(8);
      for (const r of rows) {
        const m = MEASURES.find((x) => x.key === r.key)!;
        expect(factRows(m.id, "district", district, m.metric).map((x) => x.value)).toContain(r.value);
        if (r.state) expect(factRows(m.id, "state", state, m.metric).map((x) => x.value)).toContain(r.state.value);
        if (r.india) expect(factRows(m.id, "india", "india", m.metric).map((x) => x.value)).toContain(r.india.value);
      }
    }
  });

  it("sorts Mandya by how it stands next to Karnataka", () => {
    const by = Object.fromEntries(scoreSheets("karnataka", "mandya")[0].rows.map((r) => [r.key, r.group]));
    expect(by).toEqual({ short: "better", toilet: "better", cooking: "better", blood: "same", reading: "same", water: "same", trees: "behind", income: "behind" });
  });

  it("does not set incomes of two different years side by side", () => {
    expect(scoreSheets("tamil-nadu", "chennai")[0].rows.find((r) => r.key === "income")?.india).toBeNull();
  });
});
