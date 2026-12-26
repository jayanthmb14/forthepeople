/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
//  Exam timeline — the six dates every government exam goes through
// ═══════════════════════════════════════════════════════════════════════
//    notification → applications open → last date to apply → admit card
//    → exam → result
//
//  Pure helpers (no React) used by the Exams page
//  (tests/exam-timeline.test.ts). Dates are the boards'
//  published dates as stored; a missing date stays missing ("not
//  announced"), never guessed. Days are counted in India time (IST), so
//  "today" matches the reader's calendar.
//
//  Honesty (v5): examConfirmation() says whether an exam's dates count as
//  CONFIRMED — re-checked within CONFIRM_DAYS days AND backed by an
//  official link (a .gov.in / .nic.in / .gov site or a named recruiter's
//  own site). Only confirmed exams may be shown as "open" or get a
//  countdown; the rest say "Dates not confirmed".

export interface ExamDates {
  status: string;
  announcedDate?: string | null;
  notificationDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  admitCardDate?: string | null;
  examDate?: string | null;
  resultDate?: string | null;
}

export const EXAM_STEPS = ["notification", "applyOpen", "lastDate", "admitCard", "exam", "result"] as const;
export type ExamStepKey = (typeof EXAM_STEPS)[number];

/** Where an exam is now. Order matters: it is the order of the steps. */
export const EXAM_PHASES = ["announced", "applyOpen", "applyClosed", "examSoon", "resultWait", "done"] as const;
export type ExamPhase = (typeof EXAM_PHASES)[number];

const IST_OFFSET_MS = 5.5 * 3_600_000;
const DAY_MS = 86_400_000;

/** Day number in India time (whole days since 1970 in IST). */
function istDay(ms: number): number {
  return Math.floor((ms + IST_OFFSET_MS) / DAY_MS);
}

function validMs(d: string | null | undefined): number | null {
  if (!d) return null;
  const ms = new Date(d).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/** Calendar days from today to `date` in IST (0 = today, 1 = tomorrow, −1 = yesterday). */
export function calendarDaysUntil(now: number, date: string): number {
  const ms = validMs(date);
  return ms === null ? NaN : istDay(ms) - istDay(now);
}

export interface ExamStep {
  key: ExamStepKey;
  date: string | null;
  /** "done" = the date has passed (or is today for one-day steps before now); "next" = the first date still to come. */
  state: "done" | "next" | "later" | "tba";
  /** Calendar days from today (IST); null when the date is not announced. */
  days: number | null;
}

/** The six steps with their dates and state relative to `now`. */
export function examSteps(e: ExamDates, now: number): ExamStep[] {
  const dates: Record<ExamStepKey, string | null> = {
    notification: e.notificationDate ?? e.announcedDate ?? null,
    applyOpen: e.startDate ?? null,
    lastDate: e.endDate ?? null,
    admitCard: e.admitCardDate ?? null,
    exam: e.examDate ?? null,
    result: e.resultDate ?? null,
  };
  let nextTaken = false;
  return EXAM_STEPS.map((key) => {
    const date = validMs(dates[key]) === null ? null : dates[key];
    if (!date) return { key, date: null, state: "tba" as const, days: null };
    const days = calendarDaysUntil(now, date);
    if (days < 0) return { key, date, state: "done" as const, days };
    if (!nextTaken) {
      nextTaken = true;
      return { key, date, state: "next" as const, days };
    }
    return { key, date, state: "later" as const, days };
  });
}

/** The first step whose date is today or later, or null when none is announced. */
export function nextExamStep(e: ExamDates, now: number): ExamStep | null {
  return examSteps(e, now).find((s) => s.state === "next") ?? null;
}

const STATUS_PHASE: Record<string, ExamPhase> = {
  upcoming: "announced",
  NOTIFICATION_OUT: "announced",
  open: "applyOpen",
  APPLICATIONS_OPEN: "applyOpen",
  closed: "applyClosed",
  APPLICATIONS_CLOSED: "applyClosed",
  ADMIT_CARD_OUT: "examSoon",
  EXAM_SCHEDULED: "examSoon",
  RESULT_PENDING: "resultWait",
  results: "done",
  RESULT_OUT: "done",
  COMPLETED: "done",
};

/**
 * Where the exam is now. A published date that has passed wins over the
 * stored status (statuses can lag the calendar); without dates the status
 * decides. Never moves an exam backwards from what its status says.
 */
export function examPhase(e: ExamDates, now: number): ExamPhase {
  const passed = (d: string | null | undefined) => {
    const ms = validMs(d);
    return ms !== null && calendarDaysUntil(now, d as string) < 0;
  };
  const reached = (d: string | null | undefined) => {
    const ms = validMs(d);
    return ms !== null && calendarDaysUntil(now, d as string) <= 0;
  };
  let byDate: ExamPhase = "announced";
  if (reached(e.resultDate)) byDate = "done";
  else if (passed(e.examDate)) byDate = "resultWait";
  else if (reached(e.admitCardDate)) byDate = "examSoon";
  else if (passed(e.endDate)) byDate = "applyClosed";
  else if (reached(e.startDate)) byDate = "applyOpen";
  const byStatus = STATUS_PHASE[e.status] ?? "announced";
  return EXAM_PHASES.indexOf(byDate) >= EXAM_PHASES.indexOf(byStatus) ? byDate : byStatus;
}

/**
 * True only while applications are open: the phase says so, or a last date is
 * still to come and no later opening date is known. A notice alone is not enough
 * (Dec 2026: "Apply now" stood on an exam that had already been held).
 */
export function canApply(e: ExamDates, now: number): boolean {
  const phase = examPhase(e, now);
  if (phase !== "announced") return phase === "applyOpen";
  const has = (d: string | null | undefined): d is string => validMs(d) !== null;
  return has(e.endDate) && calendarDaysUntil(now, e.endDate) >= 0 && !has(e.startDate);
}

/**
 * The steps with no date that can still come: nothing before a step that is
 * already over (after the exam, an admit card is not "awaited"), and nothing
 * before the exam once a round has been held.
 */
export function pendingSteps(steps: readonly ExamStep[], roundHeld = false): ExamStep[] {
  const over = steps.reduce((last, s, i) => (s.state === "done" ? Math.max(last, i) : last), roundHeld ? EXAM_STEPS.indexOf("admitCard") : -1);
  return steps.filter((s, i) => s.state === "tba" && i > over);
}

// ─────────────────────────────────────────────────────────────────────
//  Honesty: are this exam's dates confirmed?
// ─────────────────────────────────────────────────────────────────────

/** Dates re-checked longer ago than this are "not confirmed". */
export const CONFIRM_DAYS = 30;

/** Government sites (.gov.in, .nic.in, .gov) … */
const OFFICIAL_TLD = /(^|\.)(gov\.in|nic\.in|gov)$/i;
/** … and recruiters whose own sites are not on a government domain. */
const OFFICIAL_HOSTS = new Set(["ibps.in", "sbi.co.in", "rbi.org.in", "opportunities.rbi.org.in", "wbbpe.org", "nta.ac.in"]);

export interface ExamLinks {
  notificationUrl?: string | null;
  applyUrl?: string | null;
  /** Pages the exam's dates were read from (the exam job records each). */
  sourceUrls?: unknown;
  lastVerifiedAt?: string | null;
}

function hostOf(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    return new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** True when the link is on a government domain or a named recruiter's own site (not a news site). */
export function isOfficialUrl(raw: string | null | undefined): boolean {
  const h = raw ? hostOf(raw) : null;
  return !!h && (OFFICIAL_TLD.test(h) || OFFICIAL_HOSTS.has(h));
}

/**
 * The official page the exam's dates can be traced to: the notice, else an
 * official page recorded as a source. Never the "apply" link on its own: old
 * seed rows carry the body's home page there (Oct 2026), which proves nothing
 * about a date. Null when the dates cannot be traced.
 */
export function officialLink(e: ExamLinks): string | null {
  if (isOfficialUrl(e.notificationUrl)) return e.notificationUrl as string;
  if (Array.isArray(e.sourceUrls)) {
    const hit = e.sourceUrls.find((u): u is string => typeof u === "string" && isOfficialUrl(u));
    if (hit) return hit;
  }
  return null;
}

export interface ExamConfirmation {
  /** Re-checked within CONFIRM_DAYS days AND has an official link. */
  confirmed: boolean;
  officialUrl: string | null;
  /** Whole days since the last check, or null when never checked. */
  checkedDays: number | null;
}

export function examConfirmation(e: ExamLinks, now: number): ExamConfirmation {
  const ms = validMs(e.lastVerifiedAt ?? null);
  const checkedDays = ms === null ? null : Math.max(0, istDay(now) - istDay(ms));
  const officialUrl = officialLink(e);
  return { confirmed: checkedDays !== null && checkedDays <= CONFIRM_DAYS && officialUrl !== null, officialUrl, checkedDays };
}
