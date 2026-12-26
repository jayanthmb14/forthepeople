import { describe, expect, it } from "vitest";
import { schoolKind, schoolStage, splitSchools } from "@/lib/school-kinds";

describe("splitSchools", () => {
  it("keeps universities out of the school list (real Lucknow, Pune and Mandya rows)", () => {
    const { schools, colleges } = splitSchools([
      { name: "IIIT Lucknow", type: "University", level: "University" },
      { name: "Colvin Taluqdars' College", type: "Private", level: "Senior Secondary" },
      { name: "Fergusson College", type: "AIDED", level: "College" },
      { name: "Film and Television Institute of India (FTII)", type: "CENTRAL_GOVT", level: "Higher Education" },
      { name: "Government PU College, Mandya", type: "Government", level: "PU College" },
    ]);
    expect(schools.map((s) => s.name)).toEqual(["Colvin Taluqdars' College", "Government PU College, Mandya"]);
    expect(colleges).toHaveLength(3);
  });
});

describe("one word per kind and stage", () => {
  it("reads every spelling in the table", () => {
    expect(["PRIVATE", "Private", "Private Unaided"].map(schoolKind)).toEqual(["private", "private", "private"]);
    expect(["CENTRAL_GOVT", "Central Govt", "Central", "Navodaya"].every((v) => schoolKind(v) === "central")).toBe(true);
    expect(["AIDED", "Government Aided"].every((v) => schoolKind(v) === "aided")).toBe(true);
    expect(["Higher Secondary", "Senior Secondary", "PU College"].every((v) => schoolStage(v) === "higherSecondary")).toBe(true);
    expect(schoolStage("High School")).toBe("secondary");
  });
  it("never passes a raw code through", () => {
    expect(schoolKind("AGGREGATE")).toBeNull();
    expect(schoolStage("Mixed (Primary + Secondary)")).toBeNull();
  });
});
