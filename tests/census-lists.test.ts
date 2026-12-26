import { describe, expect, it } from "vitest";
import { censusLists, missingLists } from "@/components/demographics/census-lists";

const keys = (p: Parameters<typeof censusLists>[0]) => censusLists(p).map((l) => l.key);

describe("censusLists", () => {
  it("draws nothing without a profile or figures", () => {
    expect(censusLists(null)).toEqual([]);
    expect(censusLists({ religion: null, caste: {}, literacyMale: null })).toEqual([]);
  });

  it("keeps a real zero and drops a missing figure", () => {
    const [caste] = censusLists({ caste: { SC: 15, ST: 0 } });
    expect(caste.rows).toEqual([{ key: "SC", value: 15 }, { key: "ST", value: 0 }]);
  });

  it("lists religions A to Z, never by size", () => {
    const [religion] = censusLists({ religion: { Sikh: 5, Hindu: 80, Buddhist: 1 } });
    expect(religion.rows.map((r) => r.key)).toEqual(["Buddhist", "Hindu", "Sikh"]);
  });

  it("does not call one age band an age list", () => {
    expect(keys({ pop_0_6: 1052837 })).toEqual([]);
    expect(keys({ pop_0_6: 10, pop_7_14: 12 })).toEqual(["age"]);
  });

  it("keeps language names as published and names both migration lists", () => {
    const lists = censusLists({ language: { top10: [{ name: "Kannada", pct: 44.6 }] }, migration: { fromSameState: 21.2, reasons: { work: 52.4 } } });
    expect(lists[0].rows[0]).toEqual({ key: null, name: "Kannada", value: 44.6 });
    expect(lists.map((l) => l.key)).toEqual(["language", "origins", "reasons"]);
  });
});

describe("missingLists", () => {
  it("names what the district has no figures for, migration once", () => {
    const missing = missingLists(censusLists({ religion: { Hindu: 80 }, caste: { SC: 1 }, literacyMale: 80, literacyFemale: 70 }));
    expect(missing).toEqual(["age", "education", "employment", "amenities", "language", "migration"]);
  });
});
