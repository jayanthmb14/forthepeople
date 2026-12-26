/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The subject of a story, from real headlines of Mandya and other districts.
import { describe, expect, it } from "vitest";
import { newsStoryGlyph } from "@/components/graphics/category-map";
import { newsSubject, type NewsSubject } from "@/lib/news-subject";

const HEADLINES: Array<[string, NewsSubject]> = [
  ["Villagers protest as Karnataka govt takes over Mandya temple they built and maintained", "protest"],
  ["Why Did Karnataka Govt Take Over Mandya Temple? District Administration Explains", "culture"],
  ["56 kg of Suspected Butter Seized in Mandya Village", "crime"],
  ["Mandya 160 Acres For Vehicle Testing Centre: M.B. Patil", "business"],
  ["Mysore Nature to conduct mid-winter bird census", "nature"],
  ["100-bed Jayadeva Cardiac Care Centre proposed for Mandya", "health"],
  ["73rd Senior National Kabaddi Championship Set for Mandya in 2027", "sport"],
  ["Couple dies after coming under train near Mandya in Karnataka, probe underway", "accident"],
  ["Karnataka HC quashes case against Mandya man over slogan at BJP rally", "courts"],
  ["Mekedatu Project Gets Fresh Push From Karnataka", "water"],
  ["Mumbai local network set for major upgrade; 238 AC rakes in pipeline", "transport"],
  ["Dense fog to grip Lucknow for 5 days", "weather"],
];

describe("newsSubject", () => {
  it("reads the subject from the headline", () => {
    for (const [headline, subject] of HEADLINES) expect(newsSubject({ headline, category: "general", targetModule: "news" }), headline).toBe(subject);
  });
  it("falls back to the category, then to the module tag", () => {
    expect(newsSubject({ headline: "ಮಂಡ್ಯ", category: "crime" })).toBe("crime");
    expect(newsSubject({ headline: "ಮಂಡ್ಯ", category: "general", targetModule: "courts" })).toBe("courts");
    expect(newsSubject({ headline: "Mumbai: Zero Degrees of Separation" })).toBe("general");
  });
  it("keeps the newspaper picture for the few it cannot sort", () => {
    const glyphs = HEADLINES.map(([headline]) => newsStoryGlyph({ headline }).glyph);
    expect(glyphs).not.toContain("general");
    expect(new Set(glyphs).size).toBe(HEADLINES.length);
  });
});
