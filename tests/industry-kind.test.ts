/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import { glossKey, numeric, readableKind } from "@/app/[locale]/[state]/[district]/industries/industry-parts";

describe("industry kinds", () => {
  it("turns stored codes into words and leaves names alone", () => {
    expect(readableKind("CULTURAL_INDUSTRY")).toBe("Cultural industry");
    expect(readableKind("MANUFACTURING")).toBe("Manufacturing");
    expect(readableKind("IT_PARK")).toBe("IT park");
    expect(readableKind("DEFENCE_PSU")).toBe("Defence PSU");
    expect(readableKind("SEZ")).toBe("SEZ");
    expect(readableKind("IT Park")).toBe("IT Park");
    expect(glossKey("Heritage & Tourism")).toBe("heritageandtourism");
  });
  it("reads a zero as not reported", () => {
    expect(numeric("8,00,000")).toBe(800000);
    expect(numeric(0)).toBeNull();
  });
});
