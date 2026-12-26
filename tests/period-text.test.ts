import { describe, expect, it } from "vitest";
import { periodText } from "@/components/district/shell/period";
import en from "@/dictionaries/en/page_verify.json";
import hi from "@/dictionaries/hi/page_verify.json";
import kn from "@/dictionaries/kn/page_verify.json";

const reader =
  (messages: { periodFy: string; periodCensus: string }) =>
  (key: "periodFy" | "periodCensus", values: Record<string, string>) =>
    messages[key].replace(/\{(\w+)\}/g, (_, name: string) => values[name]);

describe("periodText", () => {
  it("says a census period in the page language", () => {
    const d = { period: "Census 2011", periodKind: "dataset" as const };
    expect(periodText(d, reader(en))).toBe("Census 2011");
    expect(periodText(d, reader(hi))).toBe("जनगणना 2011");
    expect(periodText(d, reader(kn))).toBe("ಜನಗಣತಿ 2011");
  });

  it("marks a financial year and leaves a plain year alone", () => {
    expect(periodText({ period: "2024-25", periodKind: "fy" }, reader(en))).toBe("FY 2024-25");
    expect(periodText({ period: "2023", periodKind: "year" }, reader(hi))).toBe("2023");
  });

  it("is null without a period", () => {
    expect(periodText({ period: null, periodKind: null }, reader(en))).toBeNull();
  });
});
