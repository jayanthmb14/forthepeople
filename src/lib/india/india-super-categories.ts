/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The ten groups of the India pages, in the order they are shown.
 * Names come from page_india "group.<slug>"; the text here is the fallback.
 * The icons stand in src/components/india/icons.tsx.
 */

import type { Hue } from "@/lib/design/hues";
import type { IndiaModuleDef } from "./india-modules";

export interface IndiaSuperCategoryDef {
  slug: string;
  title: string;
  /** The colour of the group and of all its topics (src/lib/design/hues.ts). */
  hue: Hue;
}

export const INDIA_SUPER_CATEGORIES: readonly IndiaSuperCategoryDef[] = [
  { slug: "macro-snapshot", title: "At a glance", hue: "blue" },
  { slug: "know-india", title: "Know about India", hue: "indigo" },
  { slug: "living-standards", title: "Living standards", hue: "teal" },
  { slug: "wildlife-forests", title: "Wildlife and forests", hue: "green" },
  { slug: "agriculture-livestock", title: "Farming", hue: "yellow" },
  { slug: "natural-resources-energy", title: "Energy", hue: "cyan" },
  { slug: "infrastructure", title: "Infrastructure", hue: "amber" },
  { slug: "governance", title: "Governance", hue: "violet" },
  { slug: "innovation", title: "Innovation", hue: "orange" },
  { slug: "culture", title: "Culture", hue: "pink" },
];

export function getSuperCategoryBySlug(slug: string): IndiaSuperCategoryDef | undefined {
  return INDIA_SUPER_CATEGORIES.find((sc) => sc.slug === slug);
}

/** The topics of one group, in display order. */
export function getModulesForSuperCategory(slug: string, modules: readonly IndiaModuleDef[]): IndiaModuleDef[] {
  return modules.filter((m) => m.superCategory === slug).sort((a, b) => a.displayOrder - b.displayOrder);
}
