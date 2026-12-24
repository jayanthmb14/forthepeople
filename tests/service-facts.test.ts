/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Certificate guides: plain times and fees are said in the reader's
 * language; every court NJDG names has a Hindi and a Kannada name.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nameKey } from "@/lib/name-key";
import { plainFact } from "@/lib/service-facts";

describe("plainFact", () => {
  it("reads plain times and fees", () => {
    expect(plainFact("15-30 days")).toEqual({ key: "days", range: "15-30" });
    expect(plainFact("45 days")).toEqual({ key: "days", range: "45" });
    expect(plainFact("30+ days")).toEqual({ key: "daysPlus", range: "30" });
    expect(plainFact("1 day")).toEqual({ key: "day", range: "1" });
    expect(plainFact("Free")).toEqual({ key: "free", range: "" });
  });
  it("leaves a condition as the office wrote it", () => {
    for (const s of ["15-30 days after approval", "Free within 21 days, ₹5 after", "Same day (if documents are complete)", "₹50", "", null]) expect(plainFact(s)).toBeNull();
  });
});

describe("court names", () => {
  it("has a name in each language for every court in the registry", () => {
    const src = readFileSync("src/lib/courts/sources.ts", "utf8");
    const all = [...src.matchAll(/name: "([^"]+)"/g)].map((m) => nameKey(m[1]));
    expect(all.length).toBeGreaterThan(15);
    for (const l of ["en", "hi", "kn"]) {
      const court = JSON.parse(readFileSync(`src/dictionaries/${l}/page_courts.json`, "utf8")).court;
      for (const k of all) expect(court[k], `${l}: ${k}`).toBeTruthy();
    }
  });
});
