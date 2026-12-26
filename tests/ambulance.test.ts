/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import { getHelplines } from "@/components/district/civic/CitizenParts";
import { ambulanceNumber } from "@/lib/civic/ambulance";
import en from "@/dictionaries/en/page_health.json";
import hi from "@/dictionaries/hi/page_health.json";
import kn from "@/dictionaries/kn/page_health.json";

describe("ambulance number", () => {
  it("is 102 in Delhi and 108 elsewhere, the same on the helpline list", () => {
    for (const [state, number] of [["delhi", "102"], ["karnataka", "108"], ["maharashtra", "108"]]) {
      expect(ambulanceNumber(state)).toBe(number);
      expect(getHelplines(state).find((h) => h.key === "ambulance")?.number).toBe(number);
    }
  });

  it("promises no 108 in West Bengal: 112 is there, once", () => {
    expect(ambulanceNumber("west-bengal")).toBe("112");
    expect(getHelplines("west-bengal").filter((h) => h.number === "112").map((h) => h.key)).toEqual(["national"]);
    expect(getHelplines("west-bengal").some((h) => h.number === "108")).toBe(false);
  });

  it("is never typed into the health page's words", () => {
    for (const d of [en, hi, kn]) expect(JSON.stringify(d)).not.toMatch(/\b10[28]\b/);
  });
});
