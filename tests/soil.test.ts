/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { describe, expect, it } from "vitest";
import type { SoilHealth } from "@/hooks/useRealtimeData";
import { AUTO_NPK_LINE, advisoryTopic, mostOftenLow, nutrientLevel, phBand } from "@/lib/civic/soil";

const village = (nitrogen: string | null, phosphorus: string | null, potassium: string | null) =>
  ({ nitrogen, phosphorus, potassium }) as unknown as SoilHealth;

describe("soil reports", () => {
  it("puts a pH in its band, ends included in neutral", () => {
    expect([5.9, 6, 7.5, 7.6].map(phBand)).toEqual(["acidic", "neutral", "neutral", "alkaline"]);
  });

  it("names the nutrient most often low, counting rated villages only", () => {
    expect(mostOftenLow([village("Low", "Medium", null), village("low", "Low", "High"), village(null, "High", "x")])).toEqual({
      key: "nitrogen",
      low: 2,
      rated: 2,
    });
    expect(mostOftenLow([village("High", "Medium", null)])).toBeNull();
    expect(mostOftenLow([])).toBeNull();
  });

  it("reads ratings, topics and the collector's own line", () => {
    expect(nutrientLevel("Moderate")).toBe("medium");
    expect(nutrientLevel("0.4%")).toBeNull();
    expect(advisoryTopic("Pest & Disease")).toBe("pest");
    expect(advisoryTopic("Market")).toBeNull();
    expect(AUTO_NPK_LINE.test("N: Low, P: Medium, K: High")).toBe(true);
  });
});
