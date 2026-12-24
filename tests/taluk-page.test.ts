import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: () => { throw new Error("NOT_FOUND"); },
  permanentRedirect: (to: string) => { throw new Error(`MOVED ${to}`); },
  redirect: (to: string) => { throw new Error(`REDIRECT ${to}`); },
}));
vi.mock("@/app/[locale]/[state]/[district]/[taluk]/TalukClient", () => ({ default: () => null }));

import TalukPage from "@/app/[locale]/[state]/[district]/[taluk]/page";
import VillagePage from "@/app/[locale]/[state]/[district]/[taluk]/[village]/page";

const open = async (state: string, district: string, taluk: string) =>
  (await TalukPage({ params: Promise.resolve({ locale: "en", state, district, taluk }) })).props as { name: string; count: number | null; others: unknown[] };

describe("taluk page", () => {
  it("counts the taluks of a checked list and links the others", async () => {
    const p = await open("karnataka", "mandya", "maddur");
    expect(p).toMatchObject({ name: "Maddur", count: 7 });
    expect(p.others).toHaveLength(6);
  });
  it("sends an invented area of the past to the district's map", async () => {
    await expect(open("tamil-nadu", "chennai", "chennai-west")).rejects.toThrow("MOVED /en/tamil-nadu/chennai/map");
  });
  it("is not found for an unknown taluk", async () => {
    await expect(open("karnataka", "mandya", "nowhere")).rejects.toThrow("NOT_FOUND");
  });
  it("opens the taluk for an old village link", async () => {
    await expect(VillagePage({ params: Promise.resolve({ locale: "hi", state: "karnataka", district: "mandya", taluk: "maddur" }) }))
      .rejects.toThrow("REDIRECT /hi/karnataka/mandya/maddur");
  });
});
