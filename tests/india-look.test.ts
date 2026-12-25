/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Every India topic has a picture and every group an icon and a colour.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GROUP_ICON, metricIcon } from "@/components/india/icons";
import { onlyRepeats } from "@/components/india/figure-text";
import { HUE_HEX } from "@/lib/design/hues";
import { comparedFigures } from "@/lib/india/compares";
import { INDIA_MODULES } from "@/lib/india/india-modules";
import { getModulesForSuperCategory, INDIA_SUPER_CATEGORIES } from "@/lib/india/india-super-categories";
import type { Figure } from "@/lib/india/topics";

describe("the look of the India pages", () => {
  it("gives every group its own icon and colour", () => {
    for (const g of INDIA_SUPER_CATEGORIES) {
      expect(GROUP_ICON[g.slug], g.slug).toBeTruthy();
      expect(HUE_HEX[g.hue], g.slug).toBeTruthy();
    }
    expect(new Set(INDIA_SUPER_CATEGORIES.map((g) => g.hue)).size).toBe(INDIA_SUPER_CATEGORIES.length);
    expect(new Set(INDIA_SUPER_CATEGORIES.map((g) => GROUP_ICON[g.slug])).size).toBe(INDIA_SUPER_CATEGORIES.length);
  });

  it("never shows the same picture for two topics of one group", () => {
    for (const g of INDIA_SUPER_CATEGORIES) {
      const pictures = getModulesForSuperCategory(g.slug, INDIA_MODULES).map((m) => m.emoji);
      expect(pictures.every(Boolean)).toBe(true);
      expect(new Set(pictures).size, g.slug).toBe(pictures.length);
    }
  });

  it("leaves out a label that only repeats the name or the unit", () => {
    expect(onlyRepeats("Lok Sabha seats", "Lok Sabha", "543 seats")).toBe(true);
    expect(onlyRepeats("Defence exports", "Defence exports", "₹38,424 crore")).toBe(true);
    expect(onlyRepeats("लोकसभा सीटें", "लोकसभा", "543 सीटें")).toBe(true);
    expect(onlyRepeats("National highways", "Roads and highways", "1,46,560 km")).toBe(false);
  });

  it("draws figures side by side only when they count the same thing", () => {
    const row = (metricKey: string, value: number, unit = "km") => ({ metricKey, value, unit }) as Figure;
    const nh = row("nh_length_km", 146560);
    const drawn = comparedFigures("infra-roads", [row("expressway_km", 3052), nh]);
    expect(drawn[0].rows.map((r) => r.row.metricKey)).toEqual(["nh_length_km", "expressway_km"]);
    expect(comparedFigures("infra-roads", [nh])).toEqual([]);
    expect(comparedFigures("infra-roads", [nh, row("expressway_km", 3052, "miles")])).toEqual([]);
  });

  it.each(["en", "hi", "kn"])("%s says in its own words what every published topic is about", (locale) => {
    const { about } = JSON.parse(readFileSync(`src/dictionaries/${locale}/page_india-module.json`, "utf8"));
    const lines = Object.values(about) as string[];
    expect(new Set(lines).size).toBe(lines.length);
    for (const slug of Object.keys(about)) expect(INDIA_MODULES.some((m) => m.slug === slug), slug).toBe(true);
    expect(about["wildlife-tigers"]).toBeTruthy();
  });

  it("names the office in charge for a topic without figures", () => {
    const first = (slug: string) => INDIA_MODULES.find((m) => m.slug === slug)?.sources[0].sourceKey;
    expect(["energy-fuels", "energy-coal", "infra-ports", "infra-smart-cities", "education-skills"].map(first)).toEqual(["PPAC", "MOCOAL", "SHIPMIN", "MOHUA", "MSDE"]);
  });

  it("finds an icon for the figures by what they count", () => {
    expect(metricIcon("global_rank")).toBe(metricIcon("world_rank_by_area"));
    expect(metricIcon("scheduled_languages")).not.toBe(metricIcon("states_count"));
    expect(metricIcon("something_new")).toBeTruthy();
  });
});
