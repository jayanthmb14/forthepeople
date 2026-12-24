/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Vercel Cron: District health scores — daily
// GET /api/cron/health-score        schedule "30 1 * * *" (vercel.json)
//   (01:30 UTC = 07:00 IST)
// Auth: verifyCron() — Bearer (Vercel) or x-cron-secret (manual)
// Run state: Redis "ftp:cron:health-score" + one ScraperLog row
//
// Recomputes every active district with calculateDistrictHealthScore()
// (src/lib/health-score.ts). No page shows the grade today (Dec 2026
// audit): the run reports `measured` of `total` measures and `ready`, so we
// can see when enough of them are real to bring it back.
// ═══════════════════════════════════════════════════════════
import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { calculateDistrictHealthScore } from "@/lib/health-score";
import { verifyCron, cronStarted, cronFinished } from "@/lib/cron-auth";
import { runOutcome } from "@/scraper/lib/run-log";
import { listActiveDistricts } from "@/scraper/lib/cron-districts";
import { withCronErrors } from "@/scraper/lib/cron-run";

export const runtime = "nodejs";
export const maxDuration = 120;
const CRON_NAME = "health-score";
const TIME_BUDGET_MS = 100_000;

export async function GET(request: Request) {
  if (!verifyCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const runStart = await cronStarted(CRON_NAME);
  return withCronErrors(CRON_NAME, runStart, () => scoreAll(runStart));
}

/** Everything after cronStarted(); a throw is recorded by withCronErrors. */
async function scoreAll(runStart: number): Promise<Response> {
  const districts = await listActiveDistricts();

  const results: Array<{
    district: string;
    success: boolean;
    score?: number | null;
    grade?: string | null;
    measured?: number;
    total?: number;
    ready?: boolean;
    error?: string;
  }> = [];
  let partial = false;

  for (const d of districts) {
    if (Date.now() - runStart > TIME_BUDGET_MS) {
      partial = true;
      console.warn(`[health-score] time budget exhausted; ${districts.length - results.length} district(s) left`);
      break;
    }
    try {
      const s = await calculateDistrictHealthScore(d.id);
      results.push({ district: d.slug, success: true, score: s.overallScore, grade: s.grade, measured: s.measured, total: s.total, ready: s.ready });
    } catch (err) {
      Sentry.captureException(err);
      const msg = err instanceof Error ? err.message : String(err);
      results.push({ district: d.slug, success: false, error: msg });
      console.error(`[health-score/${d.slug}] ${msg}`);
    }
  }

  const failures = results.filter((r) => !r.success).map((r) => ({ district: r.district, error: r.error }));
  const outcome = runOutcome({ attempted: results.length, failed: failures.length, budgetExhausted: partial });
  await cronFinished(CRON_NAME, runStart, {
    status: outcome,
    count: 0,
    updated: results.filter((r) => r.success).length,
    failures,
    attempted: results.length,
  });

  return NextResponse.json({
    ok: outcome !== "error",
    partial,
    districts: results.length,
    durationMs: Date.now() - runStart,
    results,
  });
}
