import { describe, expect, it } from "vitest";
import { personField } from "@/components/community/person-field";
import en from "@/dictionaries/en/page_famous-personalities.json";
import hi from "@/dictionaries/hi/page_famous-personalities.json";
import kn from "@/dictionaries/kn/page_famous-personalities.json";

/** Every spelling in the database on 25 Dec 2026. */
const SAVED = [
  "Politician", "Entrepreneur", "Ruler", "Scientist", "Sportsperson", "Cinema", "Music", "Royalty / Musician", "Royalty / Statesman",
  "Historical", "Sports", "ARTS", "Athlete", "Social Reformer", "Literature", "SCIENCE", "SOCIAL", "SPORTS",
];

describe("personField", () => {
  it("knows every saved spelling, and each has a word in all three languages", () => {
    for (const s of SAVED) {
      const key = personField(s);
      expect(key, s).not.toBeNull();
      for (const d of [en, hi, kn]) expect((d.fields as Record<string, string>)[key as string], `${s} → ${key}`).toBeTruthy();
    }
  });
  it("says nothing for a word it does not know", () => {
    expect(personField("Influencer")).toBeNull();
    expect(personField(null)).toBeNull();
  });
});
