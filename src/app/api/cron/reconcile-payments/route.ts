/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Cron: match the supporter wall to Razorpay
// GET /api/cron/reconcile-payments     schedule "25 */4 * * *" (vercel.json)
// Auth: verifyCron() — Bearer or x-cron-secret
// Run state: "ftp:cron:reconcile-payments" + one ScraperLog row
// Lock: "lock:cron:reconcile-payments" so two runs never add the same row.
//
// Records captured payments and subscriptions that the browser and the
// webhook missed, updates monthly supporters' status and expiry, and takes
// refunded gifts off the wall
// (src/lib/reconcile-payments.ts). Only GETs towards Razorpay.
//
// Manual runs:
//   ?dry=1     report what would change, write nothing
//   ?days=60   how far back to look for one-time payments (default 90, max 365)
// ═══════════════════════════════════════════════════════════
import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { verifyCron, cronStarted, cronFinished } from "@/lib/cron-auth";
import { acquireCronLock, releaseCronLock } from "@/scraper/lib/cron-lock";
import { LOOK_BACK_DAYS, reconcilePayments } from "@/lib/reconcile-payments";
import { bustSupporterCaches } from "@/lib/supporter-cache";

export const runtime = "nodejs";
export const maxDuration = 300;
const CRON_NAME = "reconcile-payments";

export async function GET(request: Request) {
  if (!verifyCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const params = new URL(request.url).searchParams;
  const dryRun = params.get("dry") === "1" || params.get("dry") === "true";
  const asked = Number(params.get("days"));
  const days = Number.isInteger(asked) && asked > 0 ? Math.min(asked, 365) : LOOK_BACK_DAYS;

  if (!(await acquireCronLock(CRON_NAME, maxDuration + 30))) {
    return NextResponse.json({ ok: true, skipped: "another run is in progress" });
  }
  const runStart = await cronStarted(CRON_NAME);
  try {
    const report = await reconcilePayments({ days, dryRun });
    const added = report.payments.recorded + report.subscriptions.created;
    const updated = report.subscriptions.updated + report.payments.refunded;
    const review = report.payments.review + report.subscriptions.review;
    if (!dryRun && added + updated > 0) await bustSupporterCaches();
    console.log(`[cron/reconcile-payments]${dryRun ? " (dry run)" : ""} added ${added}, updated ${updated}, to review ${review}, failed ${report.failed}`);

    // One donation that could not be saved is a failure: the owner must hear of it.
    const status = report.failed > 0 ? "error" : report.truncated || review > 0 ? "partial" : "ok";
    await cronFinished(CRON_NAME, runStart, {
      status,
      count: dryRun ? 0 : added,
      updated: dryRun ? 0 : updated,
      error:
        [
          report.failed ? `${report.failed} item(s) failed` : "",
          report.truncated ? "list longer than the paging limit" : "",
          review ? `${review} to check in admin: may already be added by hand, or the district is unknown` : "",
          dryRun ? "dry run — nothing written" : "",
        ]
          .filter(Boolean)
          .join(" | ") || undefined,
    });
    return NextResponse.json({ ok: status !== "error", outcome: status, dryRun, days, ...report });
  } catch (err) {
    Sentry.captureException(err);
    const msg = err instanceof Error ? err.message : String(err);
    await cronFinished(CRON_NAME, runStart, { status: "error", error: msg.slice(0, 500) });
    return NextResponse.json({ ok: false, error: msg.slice(0, 300) }, { status: 500 });
  } finally {
    await releaseCronLock(CRON_NAME);
  }
}
