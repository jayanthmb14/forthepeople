/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Dam readings on the water page (src/components/land-water/dam-data.ts),
// Sept 2026 audit: one name per dam, and no decimal the portal never gave.
import { describe, expect, it } from "vitest";
import { damTrend, fillPct, flowState, litresPerSecond, sameDam, shownDamName, together, turned } from "@/components/land-water/dam-data";

describe("dam names", () => {
  it("shows KRS under one canonical name in every district", () => {
    const mysuru = shownDamName({ damName: "KRS Dam (Krishnaraja Sagara)", damNameLocal: "ಕೃಷ್ಣರಾಜ ಸಾಗರ" });
    const mandya = shownDamName({ damName: "Krishna Raja Sagara (KRS)", damNameLocal: "ಕೃಷ್ಣರಾಜಸಾಗರ" });
    expect(mysuru).toEqual(mandya);
    expect(mandya).toEqual({ damName: "Krishna Raja Sagara (KRS)", damNameLocal: "ಕೃಷ್ಣರಾಜ ಸಾಗರ" });
  });

  it("matches the dam registry's spelling for the river lookup, and leaves unknown dams alone", () => {
    expect(sameDam("KRS (Krishna Raja Sagara)", "KRS Dam (Krishnaraja Sagara)")).toBe(true);
    expect(sameDam("Kabini Dam", "Kabini Reservoir")).toBe(true);
    expect(sameDam("Kabini Dam", "Krishna Raja Sagara (KRS)")).toBe(false);
    expect(shownDamName({ damName: "Osmansagar", damNameLocal: null })).toEqual({ damName: "Osmansagar", damNameLocal: null });
  });
});

describe("dam names in Hindi", () => {
  it("gives Hindi readers a Hindi name, never the Kannada one", () => {
    expect(shownDamName({ damName: "Hemavathi Reservoir", damNameLocal: "ಹೇಮಾವತಿ ಜಲಾಶಯ" }, "hi").damNameLocal).toBe("हेमावती जलाशय");
  });
});

describe("fillPct", () => {
  it("rounds storage over capacity (the portal cuts Kabini 56.6 down to 56, Hemavathi 45.7 to 45)", () => {
    expect(fillPct({ storage: 11.048, maxStorage: 19.516, storagePct: 56 })).toBe(57);
    expect(fillPct({ storage: 16.946, maxStorage: 37.103, storagePct: 45 })).toBe(46);
  });

  it("keeps the portal's whole number when capacity is unknown", () => {
    expect(fillPct({ storage: 0, maxStorage: 0, storagePct: 40 })).toBe(40);
  });
});

describe("the page's figures", () => {
  it("adds water and capacity, not percentages", () => {
    expect(Math.round(together([{ storage: 14.978, maxStorage: 49.452 }, { storage: 16.946, maxStorage: 37.103 }])!)).toBe(37);
    expect(together([{ storage: 3, maxStorage: 0 }])).toBeNull();
  });

  it("reads the flow from inflow and outflow", () => {
    expect(flowState({ inflow: 446, outflow: 647 })).toBe("emptying");
    expect(flowState({ inflow: 5, outflow: 5 })).toBe("steady");
  });

  it("gives a flow in litres every second, not to a false last figure", () => {
    expect([litresPerSecond(446), litresPerSecond(27), litresPerSecond(0)]).toEqual([12600, 760, 0]);
  });

  it("notices when a dam is fuller than before but losing water, and the other way round", () => {
    expect(turned({ inflow: 27, outflow: 300, storagePct: 46 }, 41)).toBe("up");
    expect(turned({ inflow: 300, outflow: 27, storagePct: 30 }, 54)).toBe("down");
    expect(turned({ inflow: 446, outflow: 647, storagePct: 30 }, 54)).toBeNull();
    expect(turned({ inflow: 27, outflow: 300, storagePct: 41 }, 41)).toBeNull();
  });

  it("gives one point per day, oldest first, the day's last reading winning", () => {
    const r = (damName: string, recordedAt: string, storagePct: number) => ({ damName, recordedAt, storagePct });
    expect(
      damTrend([r("KRS", "2026-12-21T06:00:00Z", 30), r("KRS", "2026-12-20T00:00:00Z", 32), r("KRS", "2026-12-21T00:00:00Z", 31), r("Hemavathi", "2026-12-21T00:00:00Z", 46), r("Other", "2026-12-21T00:00:00Z", 9)], ["Hemavathi", "KRS"]),
    ).toEqual([{ day: "2026-12-20", d1: 32 }, { day: "2026-12-21", d0: 46, d1: 30 }]);
  });
});
