/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Crop names in Hindi and Kannada, and the search on the crops page
 * (the box says "type a crop, such as ಟೊಮೆಟೊ", so that must find tomato).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cropKey, cropMatches } from "@/lib/crop-names";

const names = (l: string): Record<string, string> => JSON.parse(readFileSync(`src/dictionaries/${l}/page_crop-names.json`, "utf8")).name;

describe("crop names in the reader's language", () => {
  it("finds a crop by AGMARKNET's name, misspelt or not", () => {
    expect(names("kn")[cropKey("Tomato")]).toBe("ಟೊಮೆಟೊ");
    expect(names("hi")[cropKey("Cucumbar(Kheera)")]).toBe("खीरा");
    expect(names("kn")[cropKey("Gur (Jaggery)")]).toBe("ಬೆಲ್ಲ");
  });

  it("keeps every key in step with its English name", () => {
    for (const [key, english] of Object.entries(names("en"))) expect(cropKey(english)).toBe(key);
    for (const l of ["hi", "kn"]) expect(Object.keys(names(l))).toEqual(Object.keys(names("en")));
  });
});

describe("cropMatches", () => {
  it("matches the name on the page and the English name", () => {
    expect(cropMatches("ಟೊಮೆ", "ಟೊಮೆಟೊ", "Tomato")).toBe(true);
    expect(cropMatches(" toma ", "ಟೊಮೆಟೊ", "Tomato")).toBe(true);
    expect(cropMatches("onion", "ಟೊಮೆಟೊ", "Tomato")).toBe(false);
    expect(cropMatches("", "ಟೊಮೆಟೊ")).toBe(true);
  });
});
