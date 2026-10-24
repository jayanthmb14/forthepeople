/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// One TenderScraperRun row per portal per run (pure; the writes are in
// src/scraper/jobs/tender-sink-db.ts). The table had 0 rows until the
// collectors were wired to it (Oct 2026), so "when did this portal last
// work?" had no answer.
//
//   status  SUCCESS  every organisation / page was read (a portal with
//                    nothing to do counts too)
//           PARTIAL  some failed, or the time budget ran out
//           FAILED   everything we tried failed
// ═══════════════════════════════════════════════════════════
import { runOutcome } from "./run-log";
import type { PortalRunSummary } from "./tender-sink";

export type TenderRunStatus = "SUCCESS" | "PARTIAL" | "FAILED";

export function portalRunStatus(s: Pick<PortalRunSummary, "attempted" | "failures" | "budgetExhausted">): TenderRunStatus {
  const o = runOutcome({ attempted: s.attempted, failed: s.failures.length, budgetExhausted: s.budgetExhausted });
  if (o === "error") return "FAILED";
  if (o === "partial") return "PARTIAL";
  return "SUCCESS";
}

/** At most this many failures go into TenderScraperRun.errorLog. */
const ERROR_LOG_MAX = 20;

export function runRowFinish(s: PortalRunSummary, completedAt: Date) {
  return {
    completedAt,
    status: portalRunStatus(s),
    tendersIngested: s.created,
    tendersUpdated: s.updated,
    errorsCount: s.failures.length,
    errorLog: s.failures.length > 0 ? s.failures.slice(0, ERROR_LOG_MAX).map((f) => ({ where: f.district, error: (f.error ?? "").slice(0, 300) })) : undefined,
  };
}
