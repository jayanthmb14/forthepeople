/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import { marketPlace } from "@/components/land-water/useCropMoney";
import { supportPrice } from "@/lib/crops/support-price";

describe("supportPrice", () => {
  it("knows the season it is for", () => {
    expect(supportPrice("Paddy (Common)", "2026-10-24T00:00:00.000Z")).toBe(2441);
    expect(supportPrice("Paddy (Common)", "2026-06-22")).toBeNull();
  });
  it("says nothing for crops without one clear price", () => {
    for (const c of ["Onion", "Jowar (Sorghum)", "Maize", "Rice"]) expect(supportPrice(c, "2026-10-24")).toBeNull();
  });
});

describe("marketPlace", () => {
  it("drops the office word, because the sentence says market", () => {
    expect(marketPlace("Mandya APMC")).toBe("Mandya");
    expect(marketPlace("APMC Mumbai")).toBe("Mumbai");
    expect(marketPlace("Mumbai- Fruit Market")).toBe("Mumbai Fruit");
    expect(marketPlace("Mumbai-Onion & Potato Market")).toBe("Mumbai Onion & Potato");
    expect(marketPlace("Market")).toBe("Market");
  });
});
