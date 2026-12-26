import { describe, expect, it } from "vitest";
import { cropName } from "@/lib/crop-names";

// Names as AGMARKNET sends them (local CropPrice table, Dec 2026).
describe("cropName", () => {
  it.each([
    ["Cucumbar(Kheera)", "Cucumber (Kheera)"],
    ["Corriander seed", "Coriander seed"],
    ["Rose(Loose))", "Rose (Loose)"],
    ["Black Gram(Urd Beans)(Whole)", "Black Gram (Urd Beans) (Whole)"],
    ["Sesamum(Sesame,Gingelly,Til)", "Sesamum (Sesame, Gingelly, Til)"],
    ["Elephant Yam(Suran)/Amorphophallus", "Elephant Yam (Suran)/Amorphophallus"],
    ["Ground Nut Seed", "Groundnut Seed"],
    ["Tomato", "Tomato"],
  ])("%s", (raw, shown) => expect(cropName(raw)).toBe(shown));

  it("changes nothing the second time", () => {
    expect(cropName(cropName("Red gram/Arhar/Tur(whole)"))).toBe("Red gram/Arhar/Tur (whole)");
  });
});
