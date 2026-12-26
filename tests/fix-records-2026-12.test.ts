import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkList, decide, same, type Fix, type Row } from "../scripts/fix-records-2026-12/plan";

const base = { sources: [{ url: "https://example.gov.in" }], confidence: "high", checkedOn: "2026-12-25" };
const leader: Fix = {
  ...base,
  table: "Leader",
  match: { id: "l1", district: "mysuru", name: "Old Officer", role: "Commissioner" },
  before: { name: "Old Officer", lastVerifiedAt: "2026-09-27T06:30:00" },
  set: { name: "New Officer", lastVerifiedAt: "2026-12-25T00:00:00.000Z" },
};
const stored = (extra: Row = {}): Row => ({ id: "l1", name: "Old Officer", role: "Commissioner", lastVerifiedAt: new Date("2026-09-27T06:30:00Z"), nameLocal: null, phone: null, ...extra });
const hide = (table: string, match: Row, before: Row = {}): Fix => ({ ...base, table, match: match as Fix["match"], before, hide: true });

describe("decide: a changed row", () => {
  it("writes only the fields that differ", () => {
    expect(decide(leader, stored(), "mysuru")).toEqual({ do: "update", data: leader.set });
    expect(decide(leader, stored({ name: "New Officer" }), "mysuru")).toEqual({ do: "update", data: { lastVerifiedAt: "2026-12-25T00:00:00.000Z" } });
  });

  it("does nothing the second time", () => {
    expect(decide(leader, stored({ name: "New Officer", lastVerifiedAt: new Date("2026-12-25T00:00:00Z") }), "mysuru")).toEqual({ do: "done" });
  });

  it("never overwrites a value that is neither the recorded nor the new one", () => {
    expect(decide(leader, stored({ name: "Third Officer" }), "mysuru")).toEqual({ do: "skip", why: "changed since the check: name" });
    expect(decide(leader, stored({ role: "Collector" }), "mysuru")).toMatchObject({ do: "skip" });
    expect(decide(leader, stored(), "mandya")).toMatchObject({ do: "skip", why: "belongs to mandya, expected mysuru" });
    expect(decide(leader, null, null)).toMatchObject({ do: "skip" });
  });

  it("does not leave the former officer's phone, photo or own-script name behind", () => {
    expect(decide(leader, stored({ phone: "0821", nameLocal: "ಹಳೆಯ" }), "mysuru")).toEqual({ do: "update", data: { ...leader.set, nameLocal: null, phone: null } });
  });
});

describe("decide: a new row", () => {
  const add: Fix = { ...base, table: "Taluk", match: { district: "chennai", districtId: "d1", slug: "egmore" }, insert: { name: "Egmore", slug: "egmore", population: null } };

  it("is added once, with its district", () => {
    expect(decide(add, null, "chennai")).toEqual({ do: "insert", data: { districtId: "d1", slug: "egmore", name: "Egmore", population: null } });
    expect(decide(add, { id: "x", name: "Egmore", slug: "egmore", population: null }, "chennai")).toEqual({ do: "done" });
  });

  it("is not forced over another row, nor into another district", () => {
    expect(decide(add, { id: "x", name: "Egmore", slug: "egmore", population: 5 }, "chennai")).toMatchObject({ do: "skip" });
    expect(decide(add, null, null)).toMatchObject({ do: "skip" });
  });
});

describe("decide: a row that leaves the site", () => {
  it("uses the active flag where there is one", () => {
    const f = hide("TrainSchedule", { id: "t1", district: "new-delhi", trainNumber: "12050" }, { active: true });
    expect(decide(f, { id: "t1", trainNumber: "12050", active: true }, "new-delhi")).toEqual({ do: "update", data: { active: false } });
    expect(decide(f, { id: "t1", trainNumber: "12050", active: false }, "new-delhi")).toEqual({ do: "done" });
  });

  it("leaves a row that a filter already keeps out", () => {
    const f = hide("CourtStat", { id: "c1", year: 2025 }, { source: "NJDG / ecourts.gov.in" });
    expect(decide(f, { id: "c1", year: 2025, source: "NJDG / ecourts.gov.in" }, null)).toEqual({ do: "filtered" });
    expect(decide(f, { id: "c1", year: 2025, source: "NJDG district dashboard · read 2026-12-24" }, null)).toMatchObject({ do: "skip" });
  });

  it("deletes the rest, but not while something needs the row", () => {
    const f = hide("Taluk", { id: "k1", district: "chennai", slug: "chennai-west", name: "Chennai West" });
    const row = { id: "k1", slug: "chennai-west", name: "Chennai West" };
    expect(decide(f, row, "chennai", { Village: 0, PoliceStation: 0 })).toEqual({ do: "delete" });
    expect(decide(f, row, "chennai", { Village: 2, PoliceStation: 1 })).toEqual({ do: "skip", why: "still used by 2 Village, 1 PoliceStation" });
    expect(decide(f, null, null)).toEqual({ do: "gone" });
  });
});

describe("same", () => {
  it("compares dates as UTC, numbers with rounding, and JSON whatever the order of its keys", () => {
    expect(same(new Date("2021-04-06T00:00:00Z"), "2021-04-06")).toBe(true);
    expect(same(62.62, 62.62000001)).toBe(true);
    expect(same({ b: 1, a: [2] }, { a: [2], b: 1 })).toBe(true);
    expect(same(["a", "b"], ["b", "a"])).toBe(false);
    expect(same(null, 0)).toBe(false);
    expect(same(false, 0)).toBe(false);
  });
});

describe("checkList", () => {
  const lists = ["officers", "elections", "wrongrows"].map((n) => readFileSync(new URL(`../scripts/fix-records-2026-12/${n}.json`, import.meta.url), "utf8"));

  it("accepts the lists in the repository", () => {
    expect(() => checkList(lists.flatMap((l) => JSON.parse(l)))).not.toThrow();
  });

  it("refuses unknown tables and fields, two corrections for one row, and an unrecorded old value", () => {
    expect(() => checkList([{ ...leader, table: "Supporter" }])).toThrow("Unknown table");
    expect(() => checkList([{ ...leader, table: "constructor" }])).toThrow("Unknown table");
    expect(() => checkList([{ ...leader, set: { tier: 1 } }])).toThrow("Unknown field tier");
    expect(() => checkList([leader, leader])).toThrow("Two corrections");
    expect(() => checkList([{ ...leader, before: {} }])).toThrow("No recorded value");
    expect(() => checkList([hide("District", { id: "d", slug: "x" })])).toThrow("not hidden");
  });

  it("holds nothing private: no paths of a computer, no e-mail or mobile numbers, no long quotes", () => {
    const text = lists.join("\n");
    expect(text).not.toMatch(/\/Users\/|\/private\//);
    expect(text).not.toMatch(/[\w.]+@[\w-]+\.\w/);
    expect(text).not.toMatch(/"[^"/]*\+91[\s-]?\d/);
    for (const f of lists.flatMap((l) => JSON.parse(l) as Fix[])) for (const s of f.sources) expect((s.says ?? "").length).toBeLessThan(260);
  });
});
