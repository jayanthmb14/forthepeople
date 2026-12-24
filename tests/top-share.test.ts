import { describe, expect, it } from "vitest";
import { topShare } from "@/lib/top-share";
import { placeLine } from "@/lib/place-line";

const n = (r: { n: number }) => r.n;

describe("topShare", () => {
  it("says nothing about 1 of 3 guides or 1 of 4 offices", () => {
    expect(topShare([{ n: 1 }, { n: 1 }, { n: 1 }], n)).toBeNull();
    expect(topShare([{ n: 3 }, { n: 1 }], n)).toBeNull();
  });
  it("says nothing about a tie (Mandya schemes: farming 2 and housing 2 of 7)", () => {
    expect(topShare([{ n: 2 }, { n: 2 }, { n: 1 }, { n: 1 }, { n: 1 }], n)).toBeNull();
  });
  it("'most' only above half; else the largest group", () => {
    expect(topShare([{ n: 2 }, { n: 5 }, { n: 1 }], n)).toMatchObject({ row: { n: 5 }, count: 5, total: 8, share: "most" });
    expect(topShare([{ n: 3 }, { n: 2 }, { n: 1 }], n)).toMatchObject({ count: 3, total: 6, share: "largest" });
  });
  it("two of nine is no largest group (Mumbai places: finance 2 of 9)", () => {
    expect(topShare([{ n: 2 }, ...Array.from({ length: 7 }, () => ({ n: 1 }))], n)).toBeNull();
  });
  it("never names a group whose name says nothing (Mandya news: General 19 of 30)", () => {
    const rows = [{ k: "general", n: 19 }, { k: "politics", n: 6 }];
    expect(topShare(rows, (r) => r.n, (r) => r.k === "general")).toBeNull();
    expect(topShare(rows, (r) => r.n, (r) => r.k === "other")).toMatchObject({ row: { k: "general" }, share: "most" });
  });
  it("copes with an empty list", () => expect(topShare([], n)).toBeNull());
});

describe("placeLine", () => {
  it("never prints a place twice", () => {
    expect(placeLine("Pandavapura", "Pandavapura")).toBe("Pandavapura");
    expect(placeLine("Koppa", "Maddur")).toBe("Koppa, Maddur");
    expect(placeLine("KRS Dam, K.R. Nagar", "K.R. Nagar")).toBe("KRS Dam, K.R. Nagar");
    expect(placeLine(null, "Maddur")).toBe("Maddur");
  });
});
