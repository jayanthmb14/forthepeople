import { describe, expect, it } from "vitest";
import { onePerPerson } from "@/lib/leader-people";

const row = (name: string, tier: number, role: string, constituency: string | null = null, party: string | null = null) => ({ name, tier, role, constituency, party });

describe("onePerPerson (real rows)", () => {
  it("joins a minister with his seat, whatever the dots and spaces", () => {
    const people = onePerPerson([
      row("P. M. Narendraswamy", 2, "Minister for Agriculture, Karnataka", null, "INC"),
      row("P.M. Narendraswamy", 4, "MLA, Malavalli (SC)", "Malavalli (SC) — 186", "INC"),
    ]);
    expect(people).toHaveLength(1);
    expect(people[0].role).toBe("MLA, Malavalli (SC)");
    expect(people[0].also?.role).toBe("Minister for Agriculture, Karnataka");
  });

  it("keeps a chief minister at the state level", () => {
    const [p] = onePerPerson([
      row("C. Joseph Vijay", 4, "MLA, Perambur", "Perambur", "TVK"),
      row("C. Joseph Vijay", 2, "Chief Minister of Tamil Nadu", null, "TVK"),
    ]);
    expect(p.tier).toBe(2);
    expect(p.also?.constituency).toBe("Perambur");
  });

  it("does not merge two people who share a name (both M. Krishnappas)", () => {
    expect(
      onePerPerson([
        row("M. Krishnappa", 4, "MLA, Bangalore South", "Bangalore South", "BJP"),
        row("M. Krishnappa", 4, "MLA, Vijay Nagar", "Vijay Nagar", "INC"),
      ]),
    ).toHaveLength(2);
  });

  it("drops the same office written twice", () => {
    const people = onePerPerson([row("Narendra Modi", 1, "Prime Minister", null, "BJP"), row("Narendra Modi", 1, "Prime Minister of India")]);
    expect(people).toHaveLength(1);
    expect(people[0].also).toBeUndefined();
  });
});
