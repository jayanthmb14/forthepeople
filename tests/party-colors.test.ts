/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Parties that stand in one state never share a colour in the seats bar, and
// the seat count on each part can be read.
import { describe, expect, it } from "vitest";
import { getPartyColor, inkOn } from "@/lib/constants/party-colors";

const colour = (p: string) => getPartyColor(p).border;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe("party colours", () => {
  it("tells the parties of one state apart", () => {
    const states = [
      ["BJP", "Shiv Sena", "Shiv Sena (UBT)", "INC", "NCP", "NCP (SP)", "SP", "AIMIM", "Independent"],
      ["BJP", "INC", "JD(S)", "SKP", "Independent"],
      ["SP", "CPI(M)", "BSP", "BJP"],
      ["DMK", "CPI", "AIADMK"],
    ];
    for (const list of states) for (const a of list) for (const b of list) if (a !== b) expect(apart(colour(a), colour(b)), `${a} and ${b}`).toBeGreaterThan(40);
  });
  it("puts a readable number on every colour", () => {
    for (const p of ["BJP", "INC", "Shiv Sena", "Shiv Sena (UBT)", "NCP", "NCP (SP)", "SP", "TMC", "DMK", "BRS", "Independent"]) {
      const [x, y] = [lum(colour(p)), lum(inkOn(colour(p)))].sort((a, b) => b - a);
      expect((x + 0.05) / (y + 0.05), p).toBeGreaterThanOrEqual(4.5);
    }
  });
});
