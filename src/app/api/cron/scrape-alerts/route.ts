/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Vercel Cron: Official disaster alerts (NDMA SACHET) — hourly
// GET /api/cron/scrape-alerts       schedule "5 */4 * * *" (vercel.json)
// Auth: verifyCron() — Bearer (Vercel) or x-cron-secret (manual)
// Run state: Redis "ftp:cron:scrape-alerts" + one ScraperLog row ("alerts")
//
// WHY (Sept 2026 audit): no alerts collector had run since April, and
// the old one turned news headlines into "alerts". This reads NDMA's
// SACHET feed — the channel IMD, CWC and the State Disaster Management
// Authorities use for official warnings — maps each alert to our
// districts by name (state + district) or by the alert polygon, and
// expires alerts when their CAP expiry passes. See src/scraper/jobs/alerts.ts.
// ═══════════════════════════════════════════════════════════
import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { dropModuleCaches } from "@/lib/cache";
import { logUpdate } from "@/lib/update-log";
import { verifyCron, cronStarted, cronFinished } from "@/lib/cron-auth";
import { listActiveDistricts } from "@/scraper/lib/cron-districts";
import { collectSachetAlerts, toAlertDistricts } from "@/scraper/jobs/alerts";

export const runtime = "nodejs";
export const maxDuration = 300;
const CRON_NAME = "scrape-alerts";
// Stop starting new CAP downloads after this long.
const TIME_BUDGET_MS = 240_000;

export async function GET(request: Request) {
  if (!verifyCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const runStart = await cronStarted(CRON_NAME);
  const logs: string[] = [];

  try {
    const rows = await listActiveDistricts();
    const districts = toAlertDistricts(rows);

    const r = await collectSachetAlerts(districts, {
      deadlineMs: runStart + TIME_BUDGET_MS,
      log: (m) => logs.push(m),
    });
    console.log(`[scrape-alerts] ${logs.join(" | ")}`);

    // Fresh alerts must show at once: bust the alerts + overview caches.
    for (const slug of Object.keys(r.changedBy)) await dropModuleCaches(slug, ["alerts", "overview"]);
    // "What changed and when": one row per district for NEW alerts only
    // (CWC re-issues a flood bulletin every few hours; updates are not news).
    for (const slug of Object.keys(r.createdBy)) {
      const d = districts.find((x) => x.slug === slug);
      await logUpdate({
        source: "cron",
        actorLabel: "cron",
        tableName: "LocalAlert",
        recordId: `scrape-alerts:${slug}:${new Date(runStart).toISOString()}`,
        action: "create",
        districtId: d?.id,
        moduleName: "alerts",
        description: `${r.createdBy[slug]} new official alert(s) from NDMA SACHET`,
        recordCount: r.createdBy[slug],
      });
    }

    // Nothing readable, or matched alerts that could not be saved with none
    // saved at all, is a failed run. Anything left out makes it "partial".
    const failedAll =
      (r.capFetched === 0 && r.capFailed > 0) || (r.writeFailed > 0 && r.recordsNew + r.recordsUpdated === 0);
    const problems = [
      r.capFailed > 0 ? `${r.capFailed} SACHET message(s) could not be read` : "",
      r.writeFailed > 0 ? `${r.writeFailed} alert(s) could not be saved` : "",
      r.undated > 0 ? `${r.undated} message(s) without a readable date` : "",
      r.capLeft > 0 ? `${r.capLeft} message(s) left for the next run` : "",
    ].filter(Boolean);
    const outcome = failedAll ? "error" : problems.length > 0 ? "partial" : "ok";
    await cronFinished(CRON_NAME, runStart, {
      status: outcome,
      count: r.recordsNew,
      updated: r.recordsUpdated + r.expired,
      error: problems.length > 0 ? `${problems.join("; ")} (${r.itemsInFeed} in feed)` : undefined,
    });

    return NextResponse.json({
      ok: !failedAll,
      outcome,
      itemsInFeed: r.itemsInFeed,
      capFetched: r.capFetched,
      capFailed: r.capFailed,
      writeFailed: r.writeFailed,
      capLeft: r.capLeft,
      created: r.recordsNew,
      updated: r.recordsUpdated,
      expired: r.expired,
      changedBy: r.changedBy,
      durationMs: Date.now() - runStart,
    });
  } catch (err) {
    Sentry.captureException(err);
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[scrape-alerts] ${msg} | ${logs.join(" | ")}`);
    await cronFinished(CRON_NAME, runStart, { status: "error", error: `SACHET: ${msg}` });
    return NextResponse.json({ ok: false, outcome: "error", error: "SACHET feed could not be read" }, { status: 502 });
  }
}
