/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Changing the language stays on the page, with what was chosen on it.
 */
import { describe, expect, it } from "vitest";
import { switchLocalePath } from "@/components/common/LanguageMenu";

describe("switchLocalePath", () => {
  it("changes only the language", () => {
    expect(switchLocalePath("/en/karnataka/mandya/water", "kn")).toBe("/kn/karnataka/mandya/water");
    expect(switchLocalePath("/en", "hi")).toBe("/hi");
    expect(switchLocalePath(null, "hi")).toBe("/hi");
  });
  it("keeps the choices in the address", () => {
    expect(switchLocalePath("/en/compare", "hi", "?a=mandya&b=mysuru")).toBe("/hi/compare?a=mandya&b=mysuru");
  });
});
