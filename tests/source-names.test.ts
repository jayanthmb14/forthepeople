/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Source names in Hindi and Kannada, and the "Where our data comes from"
 * page naming the district's own sources (Mandya's power company is CESC
 * Mysore, not the state default).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nameKey } from "@/lib/name-key";
import { moduleSourceNames } from "@/components/district/shell/sources";

const names = (l: string): Record<string, string> => JSON.parse(readFileSync(`src/dictionaries/${l}/page_source-names.json`, "utf8")).name;

describe("source names", () => {
  it("has a Hindi and Kannada name for every descriptive source of the live topics", () => {
    // Portals known by their own web name stay as published.
    const asPublished = /^(OpenWeatherMap|Open-Meteo|IndiaVotes|IRCTC|MyScheme\.gov\.in|KVK \/ ICAR|NREGA\.nic\.in|UPSC|SSC)$/;
    for (const [state, district] of [["karnataka", "mandya"], ["uttar-pradesh", "lucknow"], ["maharashtra", "mumbai"]])
      for (const m of ["weather", "crops", "water", "power", "finance", "police", "schools", "elections", "leadership", "transport", "rti", "courts", "population", "health", "schemes", "jjm", "housing", "industries", "infrastructure", "farm", "news", "famous-personalities", "offices", "exams", "citizen-corner", "alerts", "update-log", "services"])
        for (const s of moduleSourceNames(m, state, district).filter((x) => !asPublished.test(x)))
          for (const l of ["en", "hi", "kn"]) expect(names(l)[nameKey(s)], `${l}: ${s}`).toBeTruthy();
  });

  it("names the district's own power company on the data-sources page", () => {
    expect(moduleSourceNames("power", "karnataka", "mandya")[0]).toMatch(/CESC/);
    const page = readFileSync("src/app/[locale]/[state]/[district]/data-sources/page.tsx", "utf8");
    expect(page).toContain("moduleSourceNames(");
    expect(page).toContain("state, district)");
  });
});
