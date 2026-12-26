/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// What a person read in the board's own notice, for exams whose stored row
// says less than the notice does (Dec 2026). Pure; tests/exam-hand-read.test.ts.
//
// Why: the collectors read headlines. "KAS preliminary examination held, main
// examination from 18 February" and "applications closed on 8 November" stood
// only inside PDFs, so the page called both "next date not announced yet" and
// showed an Apply button for an exam that was already over.
//
// Rules, as in verified-exam-dates.ts: an official document with its link, the
// day it was read, unused after VERIFIED_MAX_AGE_DAYS. And once the stored row
// knows more (a result date, or an exam date we did not know), the row wins.
// To add one: open the notice, copy the dates, never from a news or coaching site.
// ═══════════════════════════════════════════════════════════
import { VERIFIED_MAX_AGE_DAYS } from "./verified-exam-dates";

/** An exam, or its first round, that has been held. Days are India dates, "YYYY-MM-DD". */
export interface HeldRound {
  from: string;
  to: string;
  /** True when a main exam follows for those who pass. */
  firstRound: boolean;
  /** Is the result of what was held out? */
  resultOut: boolean;
}

export interface HandReadExam {
  key: string;
  /** Found in the row's title. */
  title: RegExp;
  readOn: string;
  /** Every document the entry was read from. The first is the notice shown to readers. */
  sources: string[];
  /** Days ("YYYY-MM-DD"), or null to take a stored date away because it is the first round's. */
  dates: Partial<Record<"notificationDate" | "startDate" | "endDate" | "examDate", string | null>>;
  status: string;
  vacancies?: number;
  /** Stored details the notice contradicts: shown as not known. */
  drop?: readonly ("ageLimit" | "payScale")[];
  held?: HeldRound;
}

const TNPSC = "https://tnpsc.gov.in/web/examdashboard/index.aspx?notid=";

export const HAND_READ_EXAMS: readonly HandReadExam[] = [
  {
    // KPSC PSC/88/2026-27 of 22.12.2026: the main examination "from 18-02-2027" in place of the dates given before.
    key: "kpsc-kas",
    title: /319 posts Gazetted Probationers 2026-27/i,
    readOn: "2026-12-26",
    sources: ["https://kpsc.karnataka.gov.in/uploads/GP26_CandidateInformation_1797946823.pdf", "https://kpsc.karnataka.gov.in/en"],
    dates: { examDate: "2027-02-18" },
    status: "EXAM_SCHEDULED",
    vacancies: 319,
    held: { from: "2026-11-15", to: "2026-11-15", firstRound: true, resultOut: true },
  },
  {
    // KPSC time table for the notification of 27.08.2026 (15 + 53 + 15 posts), and the result note of December 2026.
    key: "kpsc-audit",
    title: /Assistant Controller\s*\(RPC-15\).*Audit Officer/i,
    readOn: "2026-12-26",
    sources: ["https://kpsc.karnataka.gov.in/203/notification/en", "https://kpsc.karnataka.gov.in/en"],
    dates: { notificationDate: "2026-08-27", examDate: null },
    status: "APPLICATIONS_CLOSED",
    vacancies: 83,
    held: { from: "2026-12-05", to: "2026-12-06", firstRound: true, resultOut: true },
  },
  {
    // NTA notices of 18.12.2026 (14, 15, 16, 17, 18 and 21 December) and of 23.12.2026 (how many came).
    key: "ugc-net",
    title: /UGC-NET December 2026/i,
    readOn: "2026-12-26",
    sources: ["https://nta.ac.in/Download/Notice/Notice_20261008212430.pdf", "https://cdnbbsr.s3waas.gov.in/s301eee509ee2f68dc6014898c309e86bf/uploads/2026/12/202612191979988806.pdf"],
    dates: {},
    status: "RESULT_PENDING",
    held: { from: "2026-12-14", to: "2026-12-21", firstRound: false, resultOut: false },
  },
  {
    // TNPSC 11/2026: 6,574 posts, applications 06.10 to 08.11.2026 (press note 127/2026), exam 10.01.2027.
    key: "tnpsc-4",
    title: /Group-IV Services\) 2026/i,
    readOn: "2026-12-26",
    sources: ["https://tnpsc.gov.in/document/english/group_english.pdf", `${TNPSC}7a880763-80dc-4c3a-bbbe-81b6a3a75a87`],
    dates: { notificationDate: "2026-10-06", startDate: "2026-10-06", endDate: "2026-11-08", examDate: "2027-01-10" },
    status: "APPLICATIONS_CLOSED",
    vacancies: 6574,
    // The notice: the age depends on the post (no upper limit for most), and pay level 8 for junior assistants, not 6.
    drop: ["ageLimit", "payScale"],
  },
  {
    // TNPSC 05/2026: first round 27.09.2026, list for the main exam 21.12.2026.
    key: "tnpsc-1",
    title: /\(Group-I Services\) 2026/i,
    readOn: "2026-12-26",
    sources: [`${TNPSC}33aa5415-6205-4ae9-842e-212d62d088f1`],
    dates: { notificationDate: "2026-06-23", startDate: "2026-06-30", endDate: "2026-07-29", examDate: null },
    status: "APPLICATIONS_CLOSED",
    held: { from: "2026-09-27", to: "2026-09-27", firstRound: true, resultOut: true },
  },
  {
    // TNPSC 07/2026: first round 01.11.2026, draft answers 10.11.2026.
    key: "tnpsc-2",
    title: /Group-II and IIA Services\) 2026/i,
    readOn: "2026-12-26",
    sources: [`${TNPSC}89113de0-6a0e-4d47-a409-c84fb04ef33e`],
    dates: { notificationDate: "2026-08-11", startDate: "2026-08-12", endDate: "2026-09-09", examDate: null },
    status: "APPLICATIONS_CLOSED",
    held: { from: "2026-11-01", to: "2026-11-01", firstRound: true, resultOut: false },
  },
  {
    // TNPSC 06/2026: "held between 11.10.2026 and 24.11.2026" (press note 136/2026).
    key: "tnpsc-tech",
    title: /Combined Technical Services Examination \(Diploma \/ ITI Level\) 2026/i,
    readOn: "2026-12-26",
    sources: [`${TNPSC}ea45cb0a-2d35-4b46-a38d-f05d6ee0965b`],
    dates: { notificationDate: "2026-07-07", startDate: "2026-07-17", endDate: "2026-08-15", examDate: "2026-10-11" },
    status: "RESULT_PENDING",
    held: { from: "2026-10-11", to: "2026-11-24", firstRound: false, resultOut: false },
  },
  {
    // TNPSC 08/2026 with addendum 8A of 05.11.2026: 18 to 21.12.2026; question papers out on 22.12.2026.
    key: "tnpsc-interview",
    title: /Combined Technical Services Examination \(Interview Posts/i,
    readOn: "2026-12-26",
    sources: [`${TNPSC}cf52b42c-7e4d-4d72-a8bf-77adf8242159`],
    dates: { notificationDate: "2026-08-31", startDate: "2026-09-07", endDate: "2026-10-06", examDate: "2026-12-18" },
    status: "RESULT_PENDING",
    held: { from: "2026-12-18", to: "2026-12-21", firstRound: false, resultOut: false },
  },
];

/** The start of a day in India ("YYYY-MM-DD"), as the collectors store dates. */
const istDay = (day: string): Date => new Date(`${day}T00:00:00+05:30`);

const DEMO_KPSC = /^https?:\/\/demo\.karnataka\.gov\.in\/kpsc2\/public\/(?!uploads\/)/i;

/** KPSC's own pages link to its test server; the same page stands on its real site. (Its files do not always, so they keep their link.) */
export function liveBoardUrl<T extends string | null | undefined>(url: T): T {
  return (typeof url === "string" ? url.replace(DEMO_KPSC, "https://kpsc.karnataka.gov.in/") : url) as T;
}

interface StoredExam {
  title: string;
  status: string;
  vacancies: number | null;
  notificationUrl: string | null;
  applyUrl: string | null;
  sourceUrls: unknown;
  notificationDate: Date | null;
  startDate: Date | null;
  endDate: Date | null;
  examDate: Date | null;
  resultDate: Date | null;
  lastVerifiedAt: Date | null;
}

/** Can the entry still speak for this row? */
function usable(entry: HandReadExam, row: StoredExam, now: Date): boolean {
  const age = now.getTime() - istDay(entry.readOn).getTime();
  if (age < 0 || age > VERIFIED_MAX_AGE_DAYS * 86_400_000) return false;
  if (row.resultDate) return false;
  // An exam date later than anything we read is news to us.
  const known = [entry.dates.examDate, entry.held?.to].filter((d): d is string => Boolean(d)).map((d) => istDay(d).getTime());
  return !row.examDate || row.examDate.getTime() <= Math.max(...known);
}

/** The row with what the notice says, its links on the board's real site, and `held` when a round is over. */
export function withHandRead<E extends StoredExam>(row: E, now: Date = new Date(), table: readonly HandReadExam[] = HAND_READ_EXAMS): E & { held: HeldRound | null } {
  const links = {
    notificationUrl: liveBoardUrl(row.notificationUrl),
    applyUrl: liveBoardUrl(row.applyUrl),
    sourceUrls: Array.isArray(row.sourceUrls) ? row.sourceUrls.map((u: unknown) => (typeof u === "string" ? liveBoardUrl(u) : u)) : row.sourceUrls,
  };
  const entry = table.find((x) => x.title.test(row.title));
  if (!entry || !usable(entry, row, now)) return { ...row, ...links, held: null };
  const dates = Object.fromEntries(Object.entries(entry.dates).map(([k, d]) => [k, d ? istDay(d) : null]));
  return {
    ...row,
    ...links,
    ...dates,
    notificationUrl: entry.sources[0],
    sourceUrls: [...new Set([...entry.sources, ...(links.notificationUrl ? [links.notificationUrl] : []), ...(Array.isArray(links.sourceUrls) ? links.sourceUrls : [])])],
    lastVerifiedAt: row.lastVerifiedAt && row.lastVerifiedAt > istDay(entry.readOn) ? row.lastVerifiedAt : istDay(entry.readOn),
    ...Object.fromEntries((entry.drop ?? []).map((k) => [k, null])),
    status: entry.status,
    vacancies: entry.vacancies ?? row.vacancies,
    held: entry.held ?? null,
  };
}
