/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "What you can do" (src/lib/civic/district-actions.ts): six things, the
// news first, and every one has its words and three steps in each language.
import { describe, expect, it } from "vitest";
import { ACTIONS_SHOWN, CITY_ACTIONS, RURAL_ACTIONS, districtActions } from "@/lib/civic/district-actions";
import { NEWS_TOPICS } from "@/lib/civic/news-topics";
import en from "@/dictionaries/en/page_responsibility.json";
import hi from "@/dictionaries/hi/page_responsibility.json";
import kn from "@/dictionaries/kn/page_responsibility.json";

describe("districtActions", () => {
  it("shows the usual six when there is no news", () => {
    expect(districtActions([], true)).toEqual([...RURAL_ACTIONS]);
    expect(districtActions([], false)).toEqual([...CITY_ACTIONS]);
  });

  it("puts the busiest news topics first and never repeats one", () => {
    const list = districtActions(["flood", "water", "dengue", "heat", "power"], true);
    expect(list.slice(0, 4)).toEqual(["flood", "water", "dengue", "heat"]);
    expect(list).toHaveLength(ACTIONS_SHOWN);
    expect(new Set(list).size).toBe(list.length);
    expect(list).not.toContain("power");
  });

  it("has words and three steps for every topic, and no figure without a source", () => {
    for (const dict of [en, hi, kn]) {
      const topics = dict.topics as Record<string, Record<string, string>>;
      for (const { id } of NEWS_TOPICS) {
        for (const k of ["label", "action", "step1", "step2", "step3"]) expect(topics[id][k], `${id}.${k}`).toBeTruthy();
        expect(Object.values(topics[id]).join(" "), id).not.toMatch(/%|\d,\d{3}|lakh|crore|tonne/i);
      }
    }
  });
});
