/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// One colour per support plan: the plan's card and its supporters share it.
import type { Hue } from "@/lib/design/hues";
import { isFoundingBuilder, placementLevel, type PlacedSupporter } from "./placement";

export type TierKey = "custom" | "district" | "state" | "patron" | "founder";

export const TIER_HUE: Record<TierKey, Hue> = {
  custom: "rose",
  district: "blue",
  state: "teal",
  patron: "violet",
  founder: "yellow",
};

/**
 * The plan a supporter's colour follows: a gift as large as a Founding Builder
 * or an All-India Patron counts as one, the rule that decides where the name
 * appears (placement.ts). Everyone else follows their stored plan.
 */
export function tierOf(s: PlacedSupporter): TierKey {
  if (isFoundingBuilder(s)) return "founder";
  if (placementLevel(s) === "india") return "patron";
  return s.tier === "district" || s.tier === "state" ? s.tier : "custom";
}
