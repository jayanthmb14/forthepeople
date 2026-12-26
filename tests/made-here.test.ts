/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Made here: every line of the government lists has a product with a name and
 * an explanation in each language, and is shown once.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { factDataset, factRows } from "@/lib/facts";
import { productGroups, productKeys } from "@/app/[locale]/[state]/[district]/made-here/products";

const rows = factDataset("made-here").rows;
const groups = (district: string) => productGroups(factRows("made-here", "district", district));

describe("made here", () => {
  it("knows every product of the lists, with words in each language", () => {
    const keys = new Set(rows.flatMap((r) => productKeys(String(r.value))));
    for (const locale of ["en", "hi", "kn"]) {
      const words = JSON.parse(readFileSync(`src/dictionaries/${locale}/page_made-here.json`, "utf8"));
      expect(Object.keys(words.name).sort(), locale).toEqual([...keys].sort());
      expect(Object.keys(words.what).sort(), locale).toEqual([...keys].sort());
    }
  });
  it("shows a product once, with every list it is on", () => {
    expect(groups("mandya")).toEqual([{ area: null, products: [{ key: "jaggery", marks: ["odop", "food"] }, { key: "rice", marks: ["odop"] }] }]);
    expect(groups("lucknow")[0].products.slice(0, 2)).toEqual([{ key: "chikan", marks: ["odop", "gi"] }, { key: "zardozi", marks: ["odop", "gi"] }]);
  });
  it("keeps Mumbai City and Mumbai Suburban apart", () => {
    expect(groups("mumbai").map((g) => [g.area, g.products.map((p) => p.key)])).toEqual([["mumbai-city", ["gems", "leather", "seafood"]], ["mumbai-suburban", ["gems", "seafood"]]]);
  });
});
