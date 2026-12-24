/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Vercel Cron: Government contracts (tenders) — every 6 hours
// GET /api/cron/scrape-tenders      schedule "15 */4 * * *" (vercel.json)
// Auth: verifyCron() — Bearer (Vercel) or x-cron-secret (manual)
// Run state: Redis "ftp:cron:scrape-tenders" + one ScraperLog row ("tenders")
//
// WHY (Sept 2026 audit): no tender collector had ever run and the 12
// seeded tenders closed in May. This reads the active tenders of a few
// district bodies (city corporations, zilla parishad, city police / bus /
// power undertakings) on the Maharashtra, Tamil Nadu, West Bengal, Delhi
// and Uttar Pradesh GePNIC portals, the units of central bodies that sit
// in a live district (etenders.gov.in, eprocure.gov.in, defproc.gov.in,
// eprocurebel.co.in; Karnataka's Mysuru and Bengaluru Urban get their
// tenders this way), and two institutions' own notice pages (CSIR-CFTRI,
// BRBNMPL, Mysuru). One Tender per tender from its own page. The first
// runs fill in the backlog a fair share per body at a time; after that
// each run only reads new or changed tenders. One TenderScraperRun row
// per portal per run. A portal that is down only loses its own part.
// See src/scraper/jobs/gepnic-tenders.ts, institution-tenders.ts and
// src/scraper/lib/gepnic.ts.
// ═══════════════════════════════════════════════════════════
import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { logUpdate } from "@/lib/update-log";
import { verifyCron, cronStarted, cronFinished } from "@/lib/cron-auth";
import { listActiveDistricts } from "@/scraper/lib/cron-districts";
import { runOutcome, summariseFailures } from "@/scraper/lib/run-log";
import { acquireCronLock, releaseCronLock } from "@/scraper/lib/cron-lock";
import { toCollectorDistricts } from "@/scraper/lib/source-districts";
import { collectGepnicTenders } from "@/scraper/jobs/gepnic-tenders";
import { collectInstitutionTenders } from "@/scraper/jobs/institution-tenders";

export const runtime = "nodejs";
export const maxDuration = 300;
const CRON_NAME = "scrape-tenders";
const TIME_BUDGET_MS = 240_000;

export async function GET(request: Request) {
  if (!verifyCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await acquireCronLock(CRON_NAME, maxDuration + 30))) {
    return NextResponse.json({ ok: true, outcome: "skipped", skipped: "another run is in progress" });
  }

  const runStart = await cronStarted(CRON_NAME);
  const logs: string[] = [];
  try {
    const rows = await listActiveDistricts();
    const districts = toCollectorDistricts(rows);
    const deadlineMs = runStart + TIME_BUDGET_MS;
    // The portals and the institution pages are different hosts: read them side by side.
    const [g, inst] = await Promise.all([
      collectGepnicTenders(districts, { deadlineMs, log: (m) => logs.push(m) }),
      collectInstitutionTenders(districts, { deadlineMs, log: (m) => logs.push(m) }),
    ]);
    const r = {
      ...g,
      attempted: g.attempted + inst.attempted,
      created: g.created + inst.created,
      updated: g.updated + inst.updated,
      skipped: g.skipped + inst.skipped,
      closed: g.closed + inst.closed,
      failures: [...g.failures, ...inst.failures],
      changedSlugs: [...new Set([...g.changedSlugs, ...inst.changedSlugs])],
      perDistrict: Object.fromEntries(
        [...new Set([...Object.keys(g.perDistrict), ...Object.keys(inst.perDistrict)])].map((slug) => {
          const a = g.perDistrict[slug];
          const b = inst.perDistrict[slug];
          return [slug, { listed: (a?.listed ?? 0) + (b?.listed ?? 0), created: (a?.created ?? 0) + (b?.created ?? 0), updated: (a?.updated ?? 0) + (b?.updated ?? 0), pending: a?.pending ?? 0, notOurs: a?.notOurs ?? 0 }];
        }),
      ),
    };
    console.log(`[scrape-tenders] ${logs.join(" | ")}`);

    // "What changed and when": one row per district per run with new tenders.
    for (const slug of r.changedSlugs) {
      const d = districts.find((x) => x.slug === slug);
      const s = r.perDistrict[slug];
      if (!s || s.created === 0) continue;
      await logUpdate({
        source: "cron",
        actorLabel: "cron",
        tableName: "Tender",
        recordId: `scrape-tenders:${slug}:${new Date(runStart).toISOString()}`,
        action: "create",
        districtId: d?.id,
        moduleName: "tenders",
        description: `${s.created} new tender(s) from government procurement portals and notice pages`,
        recordCount: s.created,
      });
    }

    // Budget running out is expected while the backlog fills in: that is
    // "partial" only through budgetExhausted, not a failure.
    const outcome = runOutcome({ attempted: r.attempted, failed: r.failures.length, budgetExhausted: r.budgetExhausted });
    await cronFinished(CRON_NAME, runStart, {
      status: outcome,
      count: r.created,
      updated: r.updated + r.closed,
      failures: r.failures,
      attempted: r.attempted,
      // Tender attempts are organisations and notice pages, not districts.
      error:
        r.failures.length > 0
          ? summariseFailures(r.failures, r.attempted)?.replace(/districts? failed/, "organisations failed")
          : r.pending > 0
            ? `${r.pending} listed tender(s) left for the next run`
            : undefined,
    });
    return NextResponse.json({
      ok: outcome !== "error",
      outcome,
      created: r.created,
      updated: r.updated,
      skipped: r.skipped,
      closed: r.closed,
      pending: r.pending,
      notCovered: r.notCovered,
      failures: r.failures,
      perDistrict: r.perDistrict,
      perPortal: r.perPortal,
      durationMs: Date.now() - runStart,
    });
  } catch (err) {
    Sentry.captureException(err);
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[scrape-tenders] ${msg} | ${logs.join(" | ")}`);
    await cronFinished(CRON_NAME, runStart, { status: "error", error: `tender portals: ${msg}` });
    return NextResponse.json({ ok: false, outcome: "error", error: "tender portals could not be read" }, { status: 502 });
  } finally {
    await releaseCronLock(CRON_NAME);
  }
}
