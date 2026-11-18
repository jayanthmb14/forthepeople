/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The hand-verified exam dates (src/lib/exams/verified-exam-dates.ts): only
// official sources, only fresh readings, only real dates.
import { describe, expect, it } from "vitest";
import { VERIFIED_EXAM_DATES, VERIFIED_MAX_AGE_DAYS, verifiedEntryProblem, verifiedExamDate, type VerifiedExamDate } from "@/lib/exams/verified-exam-dates";
import { KEA_RECRUITMENTS } from "@/scraper/lib/exam-feeds";

const NOW = new Date("2026-10-25T10:00:00+05:30");
const good: VerifiedExamDate = { key: "x:y", examDate: "2026-11-01", sourceUrl: "https://upsc.gov.in/a.pdf", verifiedOn: "2026-10-20" };

describe("verified exam dates", () => {
  it("every shipped entry is usable on the day it was read", () => {
    for (const e of VERIFIED_EXAM_DATES) expect(verifiedEntryProblem(e, new Date(`${e.verifiedOn}T12:00:00+05:30`)), e.key).toBeNull();
  });

  it("every calendar key the KEA collector asks for exists", () => {
    const keys = new Set(VERIFIED_EXAM_DATES.map((e) => e.key));
    for (const r of KEA_RECRUITMENTS) if (r.calendarKey) expect(keys.has(r.calendarKey), r.calendarKey).toBe(true);
  });

  it("returns the date as an IST day", () => {
    const hit = verifiedExamDate("x:y", NOW, [good]);
    expect(hit?.examDate.toISOString()).toBe("2026-10-31T18:30:00.000Z");
    expect(hit?.sourceUrl).toBe(good.sourceUrl);
  });

  it("refuses a news or coaching site, a bad date, a future reading and an old reading", () => {
    expect(verifiedEntryProblem({ ...good, sourceUrl: "https://www.example-coaching.com/upsc-calendar" }, NOW)).toMatch(/official/);
    expect(verifiedEntryProblem({ ...good, examDate: "2026-02-31" }, NOW)).toMatch(/examDate/);
    expect(verifiedEntryProblem({ ...good, examDate: "next month" }, NOW)).toMatch(/examDate/);
    expect(verifiedEntryProblem({ ...good, verifiedOn: "2026-12-01" }, NOW)).toMatch(/future/);
    const old = new Date(Date.parse("2026-10-20T00:00:00+05:30") + (VERIFIED_MAX_AGE_DAYS + 1) * 86_400_000);
    expect(verifiedEntryProblem(good, old)).toMatch(/older/);
    expect(verifiedExamDate("x:y", old, [good])).toBeNull();
  });

  it("returns null for an unknown key", () => {
    expect(verifiedExamDate("nope", NOW, [good])).toBeNull();
  });
});
