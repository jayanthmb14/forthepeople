/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import { TALUK_ALIASES, townName } from "@/i18n/town-name";
import { getDistrict } from "@/lib/constants/districts";

const mandya = (town: string, locale = "en") => townName(town, "karnataka", "mandya", locale);

describe("townName", () => {
  it("says one name for a town, whatever the source calls it", () => {
    expect(["Krishnarajpet", "K.R. Pet", "K R Pete"].map((x) => mandya(x))).toEqual(["K R Pete", "K R Pete", "K R Pete"]);
    expect(mandya("Srirangapattana")).toBe(mandya("Srirangapatna"));
  });

  it("says it in the reader's language", () => {
    expect(mandya("Mandya", "hi")).toBe("मंड्या");
    expect(mandya("Mandya", "kn")).toBe("ಮಂಡ್ಯ");
  });

  it("leaves a town it does not know alone", () => {
    expect(mandya("Melukote", "kn")).toBe("Melukote");
    expect(townName("Mumbai Fruit", "maharashtra", "mumbai", "hi")).toBe("Mumbai Fruit");
    expect(townName("Krishnarajpet", "kerala", "nowhere", "en")).toBe("Krishnarajpet");
  });

  it("has aliases only for taluks that exist", () => {
    for (const k of Object.keys(TALUK_ALIASES)) {
      const [d, t] = k.split("/");
      expect(getDistrict("karnataka", d)?.taluks.some((x) => x.slug === t), k).toBe(true);
    }
  });
});
