// What the public supporter file may say (src/lib/supporter-public.ts). Dec
// 2026 review: a gift marked anonymous was published with its database id, its
// exact sum and the millisecond it was made.
import { describe, expect, it, vi } from "vitest";
import { placementLevel } from "@/components/support/placement";
import { supporterTierKey } from "@/components/support/tier-look";
import { toPublicContributor, unnamedLast, type StoredSupporter } from "@/lib/supporter-public";

const stored = (extra: Partial<StoredSupporter> = {}): StoredSupporter => ({
  id: "cm5secretdatabaseid", name: "Asha Rao", amount: 12_345, tier: "custom", badgeType: null, badgeLevel: null,
  socialLink: "https://x.com/asha", socialPlatform: "twitter", districtId: "d1", stateId: "s1",
  activatedAt: null, expiresAt: new Date("2027-03-01T20:00:00Z"), isRecurring: false, message: "Good work",
  isPublic: true, createdAt: new Date("2026-12-01T20:15:42.123Z"), ...extra,
});

describe("toPublicContributor", () => {
  it("gives a named supporter their gift and day in India, without the time or the database id", () => {
    const c = toPublicContributor(stored());
    expect(c).toMatchObject({ name: "Asha Rao", amount: 12_345, createdAt: "2026-12-02", expiresAt: "2027-03-02", message: "Good work" });
    expect(JSON.stringify(c)).not.toMatch(/secretdatabaseid|T\d\d:/);
    expect(c.amountFrom).toBeUndefined();
  });

  it.each([
    ["asked not to be named", { isPublic: false }],
    ["has a phone number for a name", { name: "+91 98765 43210" }],
  ])("keeps the sum, the day, the link and the message back when someone %s", (_, extra) => {
    const c = toPublicContributor(stored({ ...extra, activatedAt: new Date("2026-11-20T00:00:00Z") }));
    expect(c).toMatchObject({ amount: null, amountFrom: 9_999, createdAt: "2026-12", activatedAt: "2026-11", expiresAt: null, socialLink: null, message: null });
    expect(JSON.stringify(c)).not.toMatch(/12.?345|98765|Asha|Good work/);
    // Still counted on the right row, in the right colour.
    expect(placementLevel(c)).toBe("india");
    expect(supporterTierKey(c)).toBe("patron");
  });

  it("puts gifts without a name last, so their neighbours do not give the sum away", () => {
    const list = [stored({ amount: 900 }), stored({ amount: 800, isPublic: false }), stored({ amount: 700 })].map(toPublicContributor);
    expect(list.sort(unnamedLast).map((c) => c.amount)).toEqual([900, 700, null]);
  });
});

describe("GET /api/payment/contributors", () => {
  it("says no more about someone who is not named than the other list", async () => {
    const now = new Date();
    const rows = [
      stored({ createdAt: now }),
      stored({ createdAt: now, isPublic: false }),
      stored({ createdAt: now, name: "+91 98765 43210" }),
    ];
    vi.doMock("@/lib/db", () => ({ default: { supporter: { findMany: async () => rows, aggregate: async () => ({ _sum: { amount: 1 }, _count: 1 }) } } }));
    vi.doMock("@/lib/cache", () => ({ cacheGet: async () => null, cacheSet: async () => {} }));
    const { GET } = await import("@/app/api/payment/contributors/route");
    const { contributors } = await (await GET()).json();
    expect(contributors[0]).toMatchObject({ displayName: "Asha Rao", message: "Good work", socialLink: "https://x.com/asha", timeAgo: "Today" });
    for (const [i, name] of [[1, "Anonymous"], [2, "Supporter"]] as const) {
      expect(contributors[i]).toMatchObject({ displayName: name, message: null, socialLink: null, socialPlatform: null, timeAgo: "This month" });
    }
    expect(JSON.stringify(contributors)).not.toMatch(/98765|12.?345/);
  });
});
