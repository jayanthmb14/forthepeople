/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "Did you know?" on the overview (src/lib/facts/did-you-know.ts): three
// facts for every open district, each with the figure of the checked data.
import { describe, expect, it } from "vitest";
import { INDIA_STATES } from "@/lib/constants/districts";
import { factNumber } from "@/lib/facts";
import { didYouKnow } from "@/lib/facts/did-you-know";
import en from "@/dictionaries/en/page_know.json";
import hi from "@/dictionaries/hi/page_know.json";
import kn from "@/dictionaries/kn/page_know.json";
import places from "@/dictionaries/en/page_places.json";

const open = INDIA_STATES.flatMap((s) => s.districts.filter((d) => d.active).map((d) => [s.slug, d.slug] as const));
const fact = (id: string, district: string, metric: string) => factNumber(id, "district", district, metric);

describe("did you know", () => {
  it("has the ten open districts to try", () => expect(open).toHaveLength(10));

  it.each(open)("%s/%s: three facts about three topics, the same every time", (state, district) => {
    const facts = didYouKnow(state, district);
    expect(facts).toHaveLength(3);
    expect(new Set(facts.map((x) => x.topic)).size).toBe(3);
    expect(didYouKnow(state, district)).toEqual(facts);
  });

  it.each(open)("%s/%s: every figure is the one in the data", (state, district) => {
    for (const x of didYouKnow(state, district)) {
      switch (x.kind) {
        case "hotter":
          expect([x.then, x.now]).toEqual([fact("heat-and-rain-since-1961", district, "temp-mean-c-1961-1970"), fact("heat-and-rain-since-1961", district, "temp-mean-c-2016-2025")]);
          expect(x.more).toBeCloseTo(x.now - x.then, 5);
          expect(x.more).toBeGreaterThan(0.3);
          break;
        case "hotdays":
          expect(x.days).toBe(Math.round(fact("heat-and-rain-since-1961", district, "hot-days-35c-2016-2025")!));
          break;
        case "groundwater":
          expect(x.taken).toBe(Math.round(fact("groundwater-extraction-2025", district, "gw-stage-pct")!));
          break;
        case "trees":
          expect(x.of100).toBe(Math.round(fact("forest-cover-2023", district, "forest-cover-pct")!));
          expect(x.of100).toBeGreaterThan(0);
          break;
        case "places":
          expect(x.count).toBe(fact("asi-protected-monuments", district, "protected-monuments"));
          break;
        case "children":
          expect(x.of100).toBe(Math.round(fact("nfhs5-children-stunted", district, "children-stunted")!));
          break;
        // Two revenue districts beside each other, never one figure for "Mumbai".
        default:
          expect(district).toBe("mumbai");
          expect(x.city).not.toBe(x.suburbs);
      }
      if ("place" in x && x.place) expect(places.names).toHaveProperty([x.place]);
      for (const words of [en, hi, kn]) expect(words).toHaveProperty([x.kind === "placesTwo" ? "places" : x.kind, "q"]);
    }
  });

  it("says what is known of Mandya, Mumbai and New Delhi", () => {
    expect(didYouKnow("karnataka", "mandya")[0]).toMatchObject({ kind: "hotter", more: 1.4 });
    expect(didYouKnow("maharashtra", "mumbai").some((x) => x.kind === "groundwater" || x.kind === "trees")).toBe(false);
    // 24.8 to 25.1 is no clear change, so nothing is said about getting hotter.
    expect(didYouKnow("delhi", "new-delhi").some((x) => x.kind === "hotter")).toBe(false);
  });
});
