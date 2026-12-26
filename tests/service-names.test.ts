/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Certificate guide names in Hindi and Kannada (src/hooks/useServiceName.ts).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nameKey } from "@/lib/name-key";

const names = (l: string): Record<string, string> => JSON.parse(readFileSync(`src/dictionaries/${l}/page_service-names.json`, "utf8")).name;

describe("certificate guide names", () => {
  it("keeps every key in step with its English name", () => {
    for (const [key, english] of Object.entries(names("en"))) expect(nameKey(english)).toBe(key);
    for (const l of ["hi", "kn"]) expect(Object.keys(names(l))).toEqual(Object.keys(names("en")));
  });

  it("calls the same paper by the same name in every district", () => {
    for (const l of ["en", "hi", "kn"]) expect(names(l)[nameKey("Ration Card")]).toBeTruthy();
    expect(names("hi")[nameKey("Property Registration in Mumbai")]).toBe(names("hi")[nameKey("Property Registration")]);
  });
});
