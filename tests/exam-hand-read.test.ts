/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// What a person read in a board's notice (src/lib/exams/hand-read.ts): only
// official sources, never over a row that knows more, and never an Apply
// button on an exam that is over.
import { describe, expect, it } from "vitest";
import { canApply, examPhase, examSteps, isOfficialUrl, nextExamStep, pendingSteps } from "@/components/community/examTimeline";
import { HAND_READ_EXAMS, liveBoardUrl, withHandRead } from "@/lib/exams/hand-read";
import { plainExamKey } from "@/lib/exams/plain-names";

const NOW = new Date("2026-12-26T10:00:00+05:30");
const empty = { vacancies: null, notificationUrl: null, applyUrl: null, sourceUrls: null, notificationDate: null, startDate: null, endDate: null, admitCardDate: null, examDate: null, resultDate: null, lastVerifiedAt: null };
const asJson = <T,>(e: T) => JSON.parse(JSON.stringify(e));
const KAS = { ...empty, title: "Group-A & B 319 posts Gazetted Probationers 2026-27", status: "APPLICATIONS_CLOSED" };
const AUDIT = { ...empty, title: "Group-A Assistant Controller(RPC-15), Group-B Audit Officer (RPC-53), Group-B Audit Officer (13 HK + 2 Baclog) in Karnataka State Audit & Accounts Department", status: "NOTIFICATION_OUT" };
const GROUP4 = { ...empty, title: "Combined Civil Services Examination (Group-IV Services) 2026", status: "NOTIFICATION_OUT" };

describe("exams read by a person", () => {
  it("every entry has official links, real days in order and an everyday name", () => {
    for (const e of HAND_READ_EXAMS) {
      expect(e.sources.length, e.key).toBeGreaterThan(0);
      for (const u of e.sources) expect(isOfficialUrl(u), u).toBe(true);
      for (const d of [e.readOn, e.held?.from, e.held?.to, ...Object.values(e.dates)]) if (d) expect(new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10)).toBe(d);
      if (e.held) expect(e.held.from <= e.held.to && e.held.to <= e.readOn, e.key).toBe(true);
    }
    expect([KAS, AUDIT, GROUP4].map((r) => plainExamKey(r))).toEqual(["kpsc-kas", "kpsc-audit", "tnpsc-4"]);
  });

  it("gives the main exam of the KAS as the next date", () => {
    const e = asJson(withHandRead(KAS, NOW));
    expect(nextExamStep(e, NOW.getTime())).toMatchObject({ key: "exam", days: 54 });
    expect(pendingSteps(examSteps(e, NOW.getTime()), true).map((s) => s.key)).toEqual(["result"]);
  });

  it("knows the Audit officer's first round is over and offers no Apply button", () => {
    const e = asJson(withHandRead(AUDIT, NOW));
    expect(e.held).toMatchObject({ from: "2026-12-05", to: "2026-12-06", resultOut: true });
    expect(canApply(e, NOW.getTime())).toBe(false);
    expect(pendingSteps(examSteps(e, NOW.getTime()), true).map((s) => s.key)).toEqual(["exam", "result"]);
  });

  it("closes Group 4 after its last date and still counts down to the exam", () => {
    const e = asJson(withHandRead(GROUP4, NOW));
    expect(examPhase(e, NOW.getTime())).toBe("applyClosed");
    expect(nextExamStep(e, NOW.getTime())).toMatchObject({ key: "exam", days: 15 });
    expect(e.vacancies).toBe(6574);
  });

  it("steps back when the row knows more, or when the reading is old", () => {
    expect(withHandRead({ ...KAS, resultDate: new Date("2027-01-20T00:00:00+05:30") }, NOW).held).toBeNull();
    expect(withHandRead({ ...KAS, examDate: new Date("2027-03-01T00:00:00+05:30") }, NOW).examDate?.toISOString()).toBe("2027-02-28T18:30:00.000Z");
    expect(withHandRead(KAS, new Date("2027-02-15T10:00:00+05:30")).examDate).toBeNull();
  });

  it("sends readers to KPSC's real site, not its test server", () => {
    expect(liveBoardUrl("https://demo.karnataka.gov.in/kpsc2/public/203/notification/en")).toBe("https://kpsc.karnataka.gov.in/203/notification/en");
    expect(liveBoardUrl("https://demo.karnataka.gov.in/kpsc2/public/uploads/a.pdf")).toContain("demo.karnataka.gov.in");
    expect(liveBoardUrl(null)).toBeNull();
  });
});

describe("Apply now", () => {
  const at = (over: object) => canApply({ status: "NOTIFICATION_OUT", ...over }, NOW.getTime());
  it("needs an open window or a last date still to come", () => {
    expect(at({})).toBe(false);
    expect(at({ endDate: "2027-01-05T18:30:00Z" })).toBe(true);
    expect(at({ startDate: "2027-01-01T18:30:00Z", endDate: "2027-01-05T18:30:00Z" })).toBe(false);
    expect(at({ startDate: "2026-12-01T18:30:00Z", endDate: "2026-12-10T18:30:00Z" })).toBe(false);
    expect(at({ status: "APPLICATIONS_OPEN", endDate: "2026-12-31T17:30:00Z" })).toBe(true);
  });
});
