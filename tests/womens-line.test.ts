/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import { getHelplines } from "@/components/district/civic/CitizenParts";
import stateFacts from "@/data/facts/state.json";
import { hasWomensLine } from "@/lib/civic/womens-line";

const sets = stateFacts as { id: string; rows: { slug?: string; metric: string }[] }[];

describe("the women's helpline 181", () => {
  it("is not offered in West Bengal, where 112 is on the list", () => {
    const wb = getHelplines("west-bengal").map((h) => h.number);
    expect(wb).not.toContain("181");
    expect(wb).toContain("112");
    expect(getHelplines("karnataka").map((h) => h.number)).toContain("181");
  });

  it("agrees with the state pages", () => {
    const rows = sets.find((x) => x.id === "state-help-links")?.rows ?? [];
    const states = new Set(rows.flatMap((r) => r.slug ?? []));
    expect(states.size).toBeGreaterThan(0);
    for (const s of states) expect(rows.some((r) => r.slug === s && r.metric === "women-helpline"), s).toBe(hasWomensLine(s));
  });
});
