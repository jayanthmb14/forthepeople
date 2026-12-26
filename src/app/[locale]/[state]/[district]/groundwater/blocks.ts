/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/** The marks the ground water board gives to a small area, best first. */
export const BLOCK_KINDS = ["safe", "semi-critical", "critical", "over-exploited", "saline"] as const;

export interface Blocks {
  area: "mumbai-city" | "mumbai-suburban" | null;
  total: number;
  parts: { kind: (typeof BLOCK_KINDS)[number]; n: number }[];
}
