import { describe, expect, it } from "vitest";
import { voteKey, voteRows, type WaitingDistrict } from "@/components/vote-district/vote-rows";

const d = (name: string, stateName: string): WaitingDistrict => ({ slug: name.toLowerCase(), name, stateSlug: stateName.toLowerCase(), stateName });
const all = [d("Agra", "Bihar"), d("Hassan", "Karnataka"), d("Kolar", "Karnataka")];
const terms = (x: WaitingDistrict) => [x.stateName];

describe("voteRows", () => {
  it("puts the most votes first, then the alphabet; no votes counts as 0", () => {
    const rows = voteRows(all, { [voteKey(all[2])]: 5 }, { search: "", state: "all", terms });
    expect(rows.map((r) => [r.name, r.votes])).toEqual([["Kolar", 5], ["Agra", 0], ["Hassan", 0]]);
  });
  it("finds a district by its own or its state's name, inside the chosen state", () => {
    expect(voteRows(all, {}, { search: "karna", state: "all", terms }).map((r) => r.name)).toEqual(["Hassan", "Kolar"]);
    expect(voteRows(all, {}, { search: "a", state: "bihar", terms }).map((r) => r.name)).toEqual(["Agra"]);
  });
});
