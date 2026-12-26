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
import { PRODUCT, quizQuestions, SIGNATURE } from "@/lib/facts/quiz";
import { MEASURES, scoreSheets } from "@/lib/facts/scorecard";
import { productKeys } from "@/app/[locale]/[state]/[district]/made-here/products";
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

describe("the quiz", () => {
  const made = (slug: string) => factRows("made-here", "district", slug).flatMap((r) => { try { return productKeys(String(r.value)); } catch { return []; } });

  it.each(OPEN)("%s / %s has five questions with three different answers, one of them true", (state, district) => {
    const qs = quizQuestions(state, district);
    expect(qs.length).toBe(5);
    expect(new Set(qs.map((q) => q.kind)).size).toBe(5);
    for (const q of qs) {
      expect(q.options.length).toBe(3);
      expect(q.right).toBeGreaterThanOrEqual(0);
      if (q.kind === "place") {
        const here = factRows(MONUMENTS_ID, "district", district, "monument-name").map((r) => PLACE_KEYS[String(r.value)][0]);
        q.options.forEach((o, i) => expect(here.includes(o.key), o.key).toBe(i === q.right));
        q.options.forEach((o) => expect(o.key).toBe(SIGNATURE[o.district]));
      } else if (q.kind === "product") {
        // Not on any of the three lists of the district, and true for the district that the answer names.
        q.options.forEach((o, i) => expect(made(district).includes(o.key), o.key).toBe(i === q.right));
        q.options.forEach((o) => { expect(o.key).toBe(PRODUCT[o.district][0]); expect(made(o.district)).toContain(o.key); });
      } else if (q.kind !== "climate") {
        const [a, b, c] = [...q.options].sort((x, y) => x - y);
        expect(Math.min(b - a, c - b), `${q.kind} ${q.options}`).toBeGreaterThanOrEqual(12);
        expect(a).toBeGreaterThan(0);
        if (q.kind === "cooking" || q.kind === "reading") expect(c).toBeLessThanOrEqual(100);
      }
    }
  });

  it("does not put the right number always last, or always biggest", () => {
    const all = OPEN.flatMap(([state, district]) => quizQuestions(state, district).filter((q) => q.kind === "cooking" || q.kind === "reading"));
    const last = all.filter((q) => q.right === 2).length;
    expect(last).toBeLessThan(all.length / 2);
    for (const q of all) if (Number(q.options[q.right]) <= 88) expect(Math.max(...(q.options as number[]))).toBeGreaterThan(Number(q.options[q.right]));
  });

  it("asks Mandya about its own figures", () => {
    const qs = quizQuestions("karnataka", "mandya");
    const right = Object.fromEntries(qs.map((q) => [q.kind, q.options[q.right]]));
    expect(right).toMatchObject({ place: { key: "gumbaz" }, product: { key: "jaggery" }, climate: "warmer", cooking: 91, water: 66 });
  });
});
