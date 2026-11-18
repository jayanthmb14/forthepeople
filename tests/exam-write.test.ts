/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// How an official record changes a stored exam row (src/scraper/lib/exam-write.ts).
import { describe, expect, it } from "vitest";
import { isUnofficialRow, planExamWrite } from "@/scraper/lib/exam-write";
import type { OfficialExam } from "@/scraper/lib/exam-sources";
import { examPlacement, type ExamRow } from "@/lib/dedupe/exam-rules";

const NOW = Date.parse("2026-10-24T12:00:00+05:30");
const ist = (s: string) => new Date(`${s}T00:00:00+05:30`);
const STATE = examPlacement("STATE", "st-tn", null);
const NATIONAL = examPlacement("NATIONAL", null, null);

function official(over: Partial<OfficialExam> = {}): OfficialExam {
  return {
    body: "TNPSC",
    department: "Tamil Nadu Public Service Commission",
    title: "Combined Civil Services Examination-IV (Group-IV Services)",
    shortName: "TNPSC Group IV 2026",
    pageUrl: "https://tnpsc.gov.in/home.aspx",
    notificationUrl: "https://tnpsc.gov.in/document/english/group_english.pdf",
    notificationDate: ist("2026-10-06"),
    startDate: ist("2026-10-06"),
    endDate: ist("2026-11-05"),
    examDate: ist("2027-01-10"),
    admitCardDate: null,
    resultDate: null,
    examHeld: false,
    resultOut: false,
    ageLimit: null,
    applicationFee: null,
    level: "state",
    stateSlug: "tamil-nadu",
    category: "STATE_PSC",
    ...over,
  };
}

function row(over: Partial<ExamRow> = {}): ExamRow {
  return {
    id: "r1",
    level: "state",
    scope: "NATIONAL",
    stateId: "st-tn",
    districtId: null,
    title: "TNPSC Group IV (Combined Civil Services IV) 2026",
    shortName: "TNPSC Group IV 2026",
    department: "Tamil Nadu Public Service Commission",
    organizingBody: null,
    category: null,
    status: "RESULT_PENDING",
    vacancies: 9351,
    qualification: null,
    ageLimit: null,
    applicationFee: null,
    selectionProcess: null,
    payScale: null,
    applyUrl: "https://tnpsc.gov.in",
    notificationUrl: null,
    syllabusUrl: null,
    announcedDate: null,
    notificationDate: null,
    startDate: null,
    endDate: null,
    admitCardDate: null,
    examDate: ist("2026-07-20"),
    resultDate: null,
    sourceUrls: null,
    lastVerifiedAt: null,
    needsVerification: true,
    updatedAt: ist("2026-09-28"),
    ...over,
  };
}

describe("planExamWrite: a new exam", () => {
  it("creates a state exam with the placement it is given, the status its dates support, and only the dates it has", () => {
    const plan = planExamWrite(null, official(), NOW, STATE);
    expect(plan.action).toBe("created");
    expect(plan.data).toMatchObject({
      level: "state",
      stateId: "st-tn",
      districtId: null,
      status: "APPLICATIONS_OPEN",
      organizingBody: "TNPSC",
      category: "STATE_PSC",
      applyUrl: "https://tnpsc.gov.in/home.aspx",
      sourceUrls: ["https://tnpsc.gov.in/home.aspx"],
      needsVerification: false,
    });
    expect(plan.data.admitCardDate).toBeUndefined();
    expect(plan.data.resultDate).toBeUndefined();
  });

  it("falls back to NOTIFICATION_OUT only when the source gave nothing that decides a status", () => {
    const plan = planExamWrite(null, official({ notificationDate: null, startDate: null, endDate: null, examDate: null, notificationUrl: null }), NOW, STATE);
    expect(plan.data.status).toBe("NOTIFICATION_OUT");
  });

  it("defaults to a national central exam for the older UPSC and SSC records", () => {
    const plan = planExamWrite(null, official({ body: "SSC", level: undefined, stateSlug: undefined, category: undefined }), NOW, NATIONAL);
    expect(plan.data).toMatchObject({ level: "national", scope: "NATIONAL", stateId: null, category: "CENTRAL" });
  });
});

describe("planExamWrite: a seed row (no official source)", () => {
  it("replaces its invented dates and post count with the official ones or with nothing", () => {
    const seed = row({ startDate: ist("2026-02-01"), endDate: ist("2026-03-01"), admitCardDate: ist("2026-06-01") });
    expect(isUnofficialRow(seed)).toBe(true);
    const plan = planExamWrite(seed, official(), NOW, STATE);
    expect(plan.action).toBe("updated");
    expect(plan.data).toMatchObject({ vacancies: null, admitCardDate: null, status: "APPLICATIONS_OPEN" });
    expect(plan.data.startDate).toEqual(ist("2026-10-06"));
    expect(plan.data.endDate).toEqual(ist("2026-11-05"));
    expect(plan.data.examDate).toEqual(ist("2027-01-10"));
    const fields = plan.changes.map((c) => c.field);
    expect(fields).toEqual(expect.arrayContaining(["examDate", "status", "vacancies", "startDate", "endDate", "admitCardDate"]));
    expect(plan.changes.find((c) => c.field === "examDate")).toEqual({ field: "examDate", old: "2026-07-20", new: "2027-01-10" });
  });

  it("lets the official status replace a wrong one, even a 'later' one", () => {
    const plan = planExamWrite(row({ status: "RESULT_PENDING" }), official(), NOW, STATE);
    expect(plan.data.status).toBe("APPLICATIONS_OPEN");
  });

  it("drops a news link stored as the notice, keeps an official one", () => {
    const news = row({ notificationUrl: "https://news.google.com/rss/articles/abc", sourceUrls: ["https://news.google.com/rss/articles/abc"] });
    const plan = planExamWrite(news, official({ notificationUrl: null }), NOW, STATE);
    expect(plan.data.notificationUrl).toBeNull();
    const gov = row({ notificationUrl: "https://tnpsc.gov.in/x.pdf" });
    expect(planExamWrite(gov, official({ notificationUrl: null }), NOW, STATE).data.notificationUrl).toBeUndefined();
  });
});

describe("planExamWrite: a row already written from an official source", () => {
  const already = row({
    sourceUrls: ["https://ssc.gov.in"],
    startDate: ist("2026-09-07"),
    endDate: ist("2026-10-07"),
    vacancies: 100,
    status: "APPLICATIONS_CLOSED",
  });

  it("is only filled in: dates and post counts the source stopped giving stay", () => {
    const plan = planExamWrite(already, official({ startDate: null, endDate: null, examDate: ist("2027-01-10"), notificationDate: null, notificationUrl: null }), NOW, STATE);
    expect(plan.data.startDate).toBeUndefined();
    expect(plan.data.endDate).toBeUndefined();
    expect(plan.data.vacancies).toBeUndefined();
    expect(plan.data.examDate).toEqual(ist("2027-01-10"));
  });

  it("never moves the status backwards", () => {
    const done = row({ sourceUrls: ["https://tnpsc.gov.in/home.aspx"], status: "RESULT_OUT" });
    const plan = planExamWrite(done, official(), NOW, STATE);
    expect(plan.data.status).toBeUndefined();
  });

  it("refreshes only the check date when nothing changed", () => {
    const same = row({
      sourceUrls: ["https://tnpsc.gov.in/home.aspx"],
      title: "Combined Civil Services Examination-IV (Group-IV Services)",
      organizingBody: "TNPSC",
      category: "STATE_PSC",
      applyUrl: "https://tnpsc.gov.in/home.aspx",
      status: "APPLICATIONS_OPEN",
      vacancies: null,
      notificationUrl: "https://tnpsc.gov.in/document/english/group_english.pdf",
      notificationDate: ist("2026-10-06"),
      startDate: ist("2026-10-06"),
      endDate: ist("2026-11-05"),
      examDate: ist("2027-01-10"),
    });
    const plan = planExamWrite(same, official(), NOW, STATE);
    expect(plan.action).toBe("refreshed");
    expect(plan.changes).toEqual([]);
    expect(plan.data.lastVerifiedAt).toEqual(new Date(NOW));
    expect(plan.data.needsVerification).toBe(false);
  });

  it("adds a new page to the source list once", () => {
    const r = row({ sourceUrls: ["https://tnpsc.gov.in/home.aspx"] });
    expect(planExamWrite(r, official(), NOW, STATE).data.sourceUrls).toEqual(["https://tnpsc.gov.in/home.aspx"]);
    const other = row({ sourceUrls: ["https://tnpsc.gov.in/other"] });
    expect(planExamWrite(other, official(), NOW, STATE).data.sourceUrls).toEqual(["https://tnpsc.gov.in/other", "https://tnpsc.gov.in/home.aspx"]);
  });
});
