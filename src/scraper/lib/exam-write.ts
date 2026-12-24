/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// What an official exam record does to a stored GovernmentExam row
// (pure: no DB, no network; tests/exam-write.test.ts)
//
// planExamWrite() turns "the body says X" + "the row says Y" into the column
// changes, and lists them so a dry run can show exactly what a real run would
// write. Rules (Oct 2026):
//
//  1. An official record's own facts always win over what was stored.
//  2. A row that never came from an official source (an old seed row or a
//     news-sourced one: none of its sourceUrls is on a government site) keeps
//     NO date or post count the official record does not repeat. Those were
//     invented or were another cycle's; leaving them next to the real dates
//     is how "applications Feb–Mar, exam 20 May" sat beside a notification of
//     23 June. They become null ("not announced") until a source gives them.
//  3. A row already written from an official source is only ever filled in:
//     a source that stops listing a closed exam (SSC's live feed) must not
//     wipe the dates it gave earlier.
//  4. Status follows the dates (officialExamStatus). On a row that never came
//     from an official source the official status replaces the stored one; on
//     an official row it never moves backwards.
// ═══════════════════════════════════════════════════════════
import { officialExamStatus, type OfficialExam } from "./exam-sources";
import { isOfficialUrl } from "@/components/community/examTimeline";
import { canonicalExamStatus, examStatusRank } from "@/lib/dedupe/keys";
import { urlList, type ExamPlacement, type ExamRow } from "@/lib/dedupe/exam-rules";

const DATE_FIELDS = ["notificationDate", "startDate", "endDate", "admitCardDate", "examDate", "resultDate"] as const;
type DateField = (typeof DATE_FIELDS)[number];

export interface ExamChange {
  field: string;
  old: string | number | null;
  new: string | number | null;
}

export interface ExamWritePlan {
  /** created = no stored row; updated = a fact changed; refreshed = only the check date / sources. */
  action: "created" | "updated" | "refreshed";
  data: Record<string, unknown>;
  /** Changes a reader cares about (not bookkeeping). */
  changes: ExamChange[];
}

const show = (v: unknown): string | number | null => {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return new Date(v.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
  if (typeof v === "number") return v;
  return String(v);
};

const sameValue = (a: unknown, b: unknown) => {
  const x = a instanceof Date ? a.getTime() : (a ?? null);
  const y = b instanceof Date ? b.getTime() : (b ?? null);
  return x === y;
};

/** Never came from an official source: no stored source URL is on a government (or named recruiter's) site. */
export function isUnofficialRow(row: Pick<ExamRow, "sourceUrls">): boolean {
  return !urlList(row.sourceUrls).some((u) => isOfficialUrl(u));
}

export function planExamWrite(existing: ExamRow | null, e: OfficialExam, nowMs: number, placement: ExamPlacement): ExamWritePlan {
  const status = officialExamStatus(e, nowMs);
  const seeded = existing ? isUnofficialRow(existing) : false;

  const data: Record<string, unknown> = {
    title: e.title,
    shortName: e.shortName,
    department: e.department,
    organizingBody: e.body,
    category: e.category ?? "CENTRAL",
    applyUrl: e.pageUrl,
    lastVerifiedAt: new Date(nowMs),
    needsVerification: false,
  };

  for (const f of DATE_FIELDS) {
    const v: Date | null = e[f as DateField];
    if (v) data[f] = v;
    else if (seeded) data[f] = null;
  }
  if (e.notificationUrl) data.notificationUrl = e.notificationUrl;
  else if (seeded && existing && existing.notificationUrl && !isOfficialUrl(existing.notificationUrl)) data.notificationUrl = null;
  if (e.vacancies != null) data.vacancies = e.vacancies;
  else if (seeded) data.vacancies = null;
  if (e.ageLimit) data.ageLimit = e.ageLimit;
  if (e.applicationFee) data.applicationFee = e.applicationFee;

  const pageUrl = e.pageUrl;

  if (!existing) {
    const created = {
      ...data,
      level: placement.level,
      scope: placement.scope,
      stateId: placement.stateId,
      districtId: placement.districtId,
      status: status ?? "NOTIFICATION_OUT",
      announcedDate: e.notificationDate ?? e.startDate ?? null,
      sourceUrls: [pageUrl],
    };
    return { action: "created", data: created, changes: [] };
  }

  const current = canonicalExamStatus(existing.status, existing.title);
  if (status) {
    if (seeded || examStatusRank(status) >= examStatusRank(current) || examStatusRank(current) < 0) data.status = status;
    else if (current !== existing.status) data.status = current;
  } else if (current !== existing.status) {
    data.status = current;
  }

  const urls = urlList(existing.sourceUrls);
  data.sourceUrls = urls.includes(pageUrl) ? urls : [...urls, pageUrl];

  const changes: ExamChange[] = [];
  const bookkeeping = new Set(["lastVerifiedAt", "needsVerification", "sourceUrls"]);
  for (const [field, value] of Object.entries(data)) {
    const before = (existing as unknown as Record<string, unknown>)[field];
    if (sameValue(before, value)) continue;
    if (bookkeeping.has(field)) continue;
    changes.push({ field, old: show(before), new: show(value) });
  }
  return { action: changes.length ? "updated" : "refreshed", data, changes };
}
