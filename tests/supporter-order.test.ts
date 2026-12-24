import { describe, expect, it } from "vitest";
import { groupSupporters } from "@/components/support/supporter-order";

const s = (id: string, tier: string, amount: number) => ({ id, name: id, tier, amount });

describe("groupSupporters", () => {
  it("puts the Founding Builder first, then all India, and names nobody twice", () => {
    const g = groupSupporters([s("patron", "patron", 9999), s("district", "district", 99)], [s("founder", "custom", 50000), s("gift", "custom", 100)]);
    expect(g.india.map((x) => x.id)).toEqual(["founder", "patron"]);
    expect(g.monthly.map((x) => x.id)).toEqual(["district"]);
    expect(g.once.map((x) => x.id)).toEqual(["gift"]);
  });
});
