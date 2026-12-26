/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Reading soil reports and crop advisories: pH bands, nutrient ratings and
// advisory topics, turned into keys the farm page can translate.

import type { SoilHealth } from "@/hooks/useRealtimeData";

/** Below 6 acidic, above 7.5 alkaline, else neutral. */
export const PH_ACIDIC_BELOW = 6;
export const PH_ALKALINE_ABOVE = 7.5;

export function phBand(ph: number): "acidic" | "neutral" | "alkaline" {
  return ph < PH_ACIDIC_BELOW ? "acidic" : ph > PH_ALKALINE_ABOVE ? "alkaline" : "neutral";
}

export type AdvisoryTopic = "pest" | "weather" | "nutrients" | "water" | "sowing";

/** Advisory category (free text from the source) → a topic key, or null when it is none of these. */
export function advisoryTopic(category: string): AdvisoryTopic | null {
  const c = category.toLowerCase();
  if (c.includes("pest") || c.includes("disease")) return "pest";
  if (c.includes("weather") || c.includes("rain")) return "weather";
  if (c.includes("fertili") || c.includes("nutrient")) return "nutrients";
  if (c.includes("irrigat") || c.includes("water")) return "water";
  if (c.includes("crop") || c.includes("sow")) return "sowing";
  return null;
}

/** A soil-card rating ("Low", "Medium", "High") → a key, or null if it is something else. */
export function nutrientLevel(value: string | null | undefined): "low" | "medium" | "high" | null {
  const v = (value ?? "").trim().toLowerCase();
  if (v === "low") return "low";
  if (v === "medium" || v === "moderate") return "medium";
  if (v === "high") return "high";
  return null;
}

/** The nutrient most often rated low, with how many of the rated villages; null when none is low. */
export function mostOftenLow(soil: SoilHealth[]): { key: "nitrogen" | "phosphorus" | "potassium"; low: number; rated: number } | null {
  const rows = (["nitrogen", "phosphorus", "potassium"] as const).map((key) => {
    const levels = soil.flatMap((s) => nutrientLevel(s[key]) ?? []);
    return { key, low: levels.filter((l) => l === "low").length, rated: levels.length };
  });
  const worst = rows.filter((r) => r.low > 0).sort((a, b) => b.low / b.rated - a.low / a.rated)[0];
  return worst ?? null;
}

/** The collector's own "N: Low, P: Medium, K: High" line repeats the ratings; it is not advice. */
export const AUTO_NPK_LINE = /^\s*N:\s*\w+,\s*P:\s*\w+,\s*K:\s*\w+\s*$/i;
