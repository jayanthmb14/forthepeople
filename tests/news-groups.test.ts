import { describe, expect, it } from "vitest";
import { groupByEvent } from "@/lib/news-groups";

const day = (n: number) => `2026-12-${String(n).padStart(2, "0")}T08:00:00.000Z`;
const row = (headline: string, d = 20) => ({ headline, publishedAt: day(d) });
const groups = (rows: ReturnType<typeof row>[], place: string) => groupByEvent(rows, [place]).map((e) => 1 + e.others.length);

describe("one event, one row on the news page", () => {
  it("puts two papers' stories about one event together", () => {
    expect(groups([
      row("Villagers protest as Karnataka govt takes over Mandya temple they built and maintained: How Muzrai dept is taking control of Hindu Temples", 24),
      row("Why Did Karnataka Govt Take Over Mandya Temple? District Administration Explains", 23),
      row("56 kg of Suspected Butter Seized in Mandya Village", 23),
    ], "mandya")).toEqual([2, 1]);
    expect(groups([row("Mandya 160 Acres For Vehicle Testing Centre: M.B. Patil"), row("Kumaraswamy On ARAI Centre Land In Mandya, MB Patil")], "mandya")).toEqual([2]);
  });
  it("joins one death told as eating and as food poisoning, not two different ones", () => {
    const pune = row("Two sisters die after eating homemade chicken in Pune district", 24);
    expect(groups([pune, row("Two girls aged four and six die of suspected food poisoning in Pune district", 24)], "pune")).toEqual([2]);
    expect(groups([pune, row("Two girls die as wall falls on hut in Pune district", 24)], "pune")).toEqual([1, 1]);
    expect(groups([pune, row("Food poisoning: 40 students of Pune hostel in hospital", 24)], "pune")).toEqual([1, 1]);
  });
  it("keeps two orders of one court apart", () => {
    expect(groups([
      row("Calcutta HC Orders Bengal Govt To Confiscate All Assets Of Absconding Former Raiganj BDO"),
      row("Calcutta High Court seeks affidavit from West Bengal government on Samserganj encounter"),
    ], "kolkata")).toEqual([1, 1]);
  });
  it("keeps stories more than two days apart as two", () => {
    expect(groups([row("Why Did Karnataka Govt Take Over Mandya Temple?", 24), row("Karnataka govt takes over Mandya temple", 20)], "mandya")).toEqual([1, 1]);
  });
});
