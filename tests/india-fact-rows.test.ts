/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Jobs and schools on the India pages come from the checked facts, so they are
 * the numbers the state pages compare with, named in every language.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { metricIcon } from "@/components/india/icons";
import { compareFact } from "@/lib/facts";
import { indiaFactRows } from "@/lib/india/fact-rows";
import { INDIA_MODULES } from "@/lib/india/india-modules";
import { periodOf, shortSource } from "@/lib/india/topics";

describe("all-India figures from the facts", () => {
  const rows = indiaFactRows();
  it("has both topics, with the numbers of the state pages", () => {
    expect(rows).toHaveLength(8);
    expect(rows.find((r) => r.metricKey === "unemployed_pct")?.value).toBe(compareFact("unemployment-rate", "unemployment-rate-15plus", "karnataka").india);
    for (const r of rows) expect(INDIA_MODULES.find((m) => m.slug === r.moduleSlug)?.status).toBe("live");
  });
  it("names its publisher and its year", () => {
    expect([...new Set(rows.map((r) => `${shortSource(r.source)} ${periodOf(r.source)}`))]).toEqual(["MoSPI 2025", "MoE 2025-26"]);
    for (const r of rows) expect(r.sourceUrl).toMatch(/^https:/);
  });
  it.each(["en", "hi", "kn"])("%s has a name for each figure", (locale) => {
    const { metric } = JSON.parse(readFileSync(`src/dictionaries/${locale}/page_india-module.json`, "utf8"));
    for (const r of rows) expect(metric[r.moduleSlug][r.metricKey], r.metricKey).toBeTruthy();
  });
  it("shows a school for a school figure, not a crop", () => {
    expect(metricIcon("school_students_per_teacher")).toBe(metricIcon("schools_with_internet_pct"));
  });
});
