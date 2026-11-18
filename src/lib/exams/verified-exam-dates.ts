/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Exam dates read BY A PERSON from an official PDF or page that no collector
// can read (Oct 2026). Used by the exam job only for the dates below.
//
// Why: KEA publishes its exam calendar as a PDF whose text our dependency-free
// reader cannot decode; UPSC (Akamai 403), IBPS (TLS failure) and RRB
// (script-rendered) cannot be fetched without a browser. The rule stays "every
// date shown comes from the official notice with its URL": an entry needs a
// sourceUrl on a government or named-recruiter domain, the day it was read
// (verifiedOn), and goes unused after MAX_AGE_DAYS so a revised calendar
// cannot hide behind an old reading.
//
// To add one: open the official document, copy the date, add an entry here
// with that document's URL, and commit. Never copy a date from a news or
// coaching site.
// ═══════════════════════════════════════════════════════════
import { isOfficialUrl } from "@/components/community/examTimeline";

export interface VerifiedExamDate {
  /** Which exam: "kea:vao:RPC" (see KEA_RECRUITMENTS.calendarKey). */
  key: string;
  /** The exam's (first) day, "YYYY-MM-DD" (India date). */
  examDate: string;
  /** The official document the date was read from. */
  sourceUrl: string;
  /** The day it was read, "YYYY-MM-DD". */
  verifiedOn: string;
  /** What else the document says (other cadres, papers). */
  note?: string;
}

/** A reading older than this is not used. */
export const VERIFIED_MAX_AGE_DAYS = 45;

const KEA_CALENDAR = "https://cetonline.karnataka.gov.in/keawebentry456/vaorpc2026/KEA_Exam_Calender_2026_15082026kannada.pdf";

export const VERIFIED_EXAM_DATES: VerifiedExamDate[] = [
  { key: "kea:vao:RPC", examDate: "2026-10-04", sourceUrl: KEA_CALENDAR, verifiedOn: "2026-10-24", note: "Papers 1 and 2 the same day; the KK cadre sits on 25.10.2026" },
  { key: "kea:vao:KK", examDate: "2026-10-25", sourceUrl: KEA_CALENDAR, verifiedOn: "2026-10-24", note: "Papers 1 and 2 the same day" },
  { key: "kea:ksrp:both", examDate: "2026-09-20", sourceUrl: KEA_CALENDAR, verifiedOn: "2026-10-24", note: "Police Constable (KSRP), (IRB), (KSISF): RPC morning, KK afternoon" },
  { key: "kea:surveyor:RPC", examDate: "2026-10-03", sourceUrl: KEA_CALENDAR, verifiedOn: "2026-10-24", note: "Paper 2 on 03.10.2026, Paper 1 on 04.10.2026; the KK cadre sits on 24-25.10.2026" },
];

const DAY_MS = 86_400_000;
/** "YYYY-MM-DD" that is a real calendar day (not "2026-02-31"). */
function realDay(s: string): boolean {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export interface VerifiedLookup {
  examDate: Date;
  sourceUrl: string;
  verifiedOn: Date;
}

/** Why an entry cannot be used, or null when it can. */
export function verifiedEntryProblem(e: VerifiedExamDate, now: Date): string | null {
  if (!realDay(e.examDate)) return "examDate is not a date";
  if (!realDay(e.verifiedOn)) return "verifiedOn is not a date";
  if (!isOfficialUrl(e.sourceUrl)) return "sourceUrl is not an official site";
  const read = Date.parse(`${e.verifiedOn}T00:00:00+05:30`);
  if (read > now.getTime() + DAY_MS) return "verifiedOn is in the future";
  if (now.getTime() - read > VERIFIED_MAX_AGE_DAYS * DAY_MS) return "reading is older than the limit";
  return null;
}

/** The verified exam date for a key, or null when there is none or it cannot be used. */
export function verifiedExamDate(key: string, now: Date, table: VerifiedExamDate[] = VERIFIED_EXAM_DATES): VerifiedLookup | null {
  const e = table.find((x) => x.key === key);
  if (!e || verifiedEntryProblem(e, now)) return null;
  return {
    examDate: new Date(`${e.examDate}T00:00:00+05:30`),
    sourceUrl: e.sourceUrl,
    verifiedOn: new Date(`${e.verifiedOn}T00:00:00+05:30`),
  };
}
