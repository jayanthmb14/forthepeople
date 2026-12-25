/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Every India topic has a picture and every group an icon and a colour.
 */
import { describe, expect, it } from "vitest";
import { GROUP_ICON, metricIcon } from "@/components/india/icons";
import { HUE_HEX } from "@/lib/design/hues";
import { INDIA_MODULES } from "@/lib/india/india-modules";
import { getModulesForSuperCategory, INDIA_SUPER_CATEGORIES } from "@/lib/india/india-super-categories";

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

  it("finds an icon for the figures by what they count", () => {
    expect(metricIcon("global_rank")).toBe(metricIcon("world_rank_by_area"));
    expect(metricIcon("scheduled_languages")).not.toBe(metricIcon("states_count"));
    expect(metricIcon("something_new")).toBeTruthy();
  });
});
