/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isServingStaffOnly, PLAIN_EXAM_KEYS, plainExamKey } from "@/lib/exams/plain-names";
import { pickNextExam } from "@/lib/next-exam";

const STENO = "Grade 'C' Stenographers Limited Departmental Competitive Examination, 2026";

describe("exams only serving staff can take", () => {
  it("knows them by their title", () => {
    expect(isServingStaffOnly({ title: STENO })).toBe(true);
    expect(isServingStaffOnly({ title: "Steno C LDCE 2026" })).toBe(true);
    expect(isServingStaffOnly({ title: "Maharashtra State Hindi Test for Government Officials 2026" })).toBe(true);
  });
  it("leaves public exams alone", () => {
    for (const title of [
      "Combined Higher Secondary Level (10+2) Examination,2026",
      "Group-A Assistant Controller(RPC-15), Group-B Audit Officer (RPC-53) in Karnataka State Audit & Accounts Department",
      "Combined Civil Services Examination (Group-I Services) 2026",
    ]) expect(isServingStaffOnly({ title })).toBe(false);
  });
  it("never makes one the district's next exam", () => {
    const exam = { title: STENO, level: "state", status: "APPLICATIONS_OPEN", endDate: "2026-12-31T17:30:00Z", lastVerifiedAt: "2026-12-24T00:00:00Z" };
    expect(pickNextExam({ stateExams: [exam] }, Date.parse("2026-12-26T00:00:00Z"))).toBeNull();
  });
});

describe("everyday exam names", () => {
  it("picks the narrower title first", () => {
    expect(plainExamKey({ title: STENO })).toBe("ssc-steno-staff");
    expect(plainExamKey({ title: "Combined Civil Services Examination (Group-I Services) 2026" })).toBe("tnpsc-1");
    expect(plainExamKey({ title: "Combined Civil Services Examination (Group-II and IIA Services) 2026" })).toBe("tnpsc-2");
    expect(plainExamKey({ title: "Group-A & B 319 posts Gazetted Probationers 2026-27" })).toBe("kpsc-kas");
    expect(plainExamKey({ title: "Some new exam" })).toBeNull();
  });
  it.each(["en", "hi", "kn"])("%s has a word for every key", (l) => {
    const words = JSON.parse(readFileSync(join(__dirname, "..", "src", "dictionaries", l, "page_exams.json"), "utf8")).names;
    expect(Object.keys(words).sort()).toEqual([...PLAIN_EXAM_KEYS].sort());
  });
});
