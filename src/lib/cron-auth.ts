/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Cron auth + cron run bookkeeping
//
// WHY THIS FILE EXISTS (Sept 2026 audit, item 3.5):
// Vercel Cron calls every scheduled route with
//   Authorization: Bearer <CRON_SECRET>
// but two of our routes only looked for an "x-cron-secret" header,
// so they returned 401 on every scheduled run since March. Every cron
// route now goes through verifyCron() below, which accepts BOTH forms:
//   - "Authorization: Bearer <CRON_SECRET>"   (what Vercel sends)
//   - "x-cron-secret: <CRON_SECRET>"          (manual curl triggers)
//
// It fails CLOSED: if CRON_SECRET is not set in the environment, every
// request is rejected. It also compares with crypto.timingSafeEqual so an
// attacker cannot guess the secret one byte at a time by measuring
// response times.
//
// The second half of this file records every run as one ScraperLog row
// (format: src/scraper/lib/run-log.ts). It is created as "running" at the
// start, so a run that is killed stays visible, and closed by cronFinished().
// getCronRun() reads it back for /api/health and the job runner. (There used
// to be a second copy in Redis; when Redis was suspended every job looked as
// if it had never run.)
// ═══════════════════════════════════════════════════════════
import { timingSafeEqual } from "crypto";
import { prisma } from "@/lib/db";
import {
  scraperJobName,
  scraperLogStatus,
  summariseFailures,
  type RunFailure,
  type RunOutcome,
} from "@/scraper/lib/run-log";

// ── Auth ────────────────────────────────────────────────────

/** Extract the secret the caller presented, from either header form. */
function presentedSecret(req: Request): string | null {
  const direct = req.headers.get("x-cron-secret");
  if (direct) return direct;

  const auth = req.headers.get("authorization");
  if (auth) {
    // Case-insensitive "Bearer " prefix, tolerate extra spaces.
    const match = auth.match(/^Bearer\s+(.+)$/i);
    if (match) return match[1].trim();
  }
  return null;
}

/**
 * Returns true only when the request carries the correct CRON_SECRET.
 * - CRON_SECRET unset  -> false (fail closed)
 * - header missing     -> false
 * - wrong length       -> false (timingSafeEqual needs equal lengths,
 *                         so we compare lengths first — this leaks only
 *                         the secret's length, which is acceptable)
 * - mismatch           -> false
 */
export function verifyCron(req: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;

  const provided = presentedSecret(req);
  if (!provided) return false;

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}

// ── Cron run bookkeeping (ScraperLog) ───────────────────────

export type CronStatus = "running" | "ok" | "error";

export interface CronRunRecord {
  startedAt?: string;
  finishedAt?: string;
  lastSuccessAt?: string;
  status?: CronStatus;
  /** Finer result of the last finished run: "ok" | "partial" | "skipped" | "error". */
  outcome?: RunOutcome;
  count?: number;
  error?: string;
  durationMs?: number;
}

// ScraperLog row ids of runs in progress, keyed by "<name>@<startedAtMs>".
// cronStarted() and cronFinished() run in the same function invocation.
const openLogRows = new Map<string, string>();

/**
 * Mark a cron as started. Returns the start timestamp (ms) so the caller
 * can pass it back to cronFinished() for the duration calculation.
 * Never throws — cron bookkeeping must not break the cron itself.
 */
export async function cronStarted(name: string): Promise<number> {
  const startedAt = Date.now();
  try {
    // Rows a killed run left open would otherwise say "running" for ever.
    await prisma.scraperLog.updateMany({
      where: { jobName: scraperJobName(name), status: "running", startedAt: { lt: new Date(startedAt - RUN_MAX_MINUTES * 60_000) } },
      data: { status: "error", error: "stopped before finishing", completedAt: new Date(startedAt) },
    });
  } catch {
    // Only tidying up: the run itself goes on.
  }
  try {
    const row = await prisma.scraperLog.create({
      data: { jobName: scraperJobName(name), status: "running", startedAt: new Date(startedAt) },
      select: { id: true },
    });
    openLogRows.set(`${name}@${startedAt}`, row.id);
  } catch (err) {
    console.warn(`[cron:${name}] could not open ScraperLog row:`, err instanceof Error ? err.message : err);
  }
  return startedAt;
}

/** What a cron route reports to cronFinished(). */
export interface CronFinishResult {
  /** "ok" | "partial" (some districts failed / budget ran out) | "skipped" (nothing to do) | "error". */
  status: RunOutcome;
  /** Rows written (ScraperLog.recordsNew). */
  count?: number;
  /** Rows changed (ScraperLog.recordsUpdated). */
  updated?: number;
  error?: string;
  /** Per-district failures; on a partial run each also gets a "<job>/<district>" error row. */
  failures?: RunFailure[];
  /** How many districts/items were attempted (for the failure summary). */
  attempted?: number;
}

/**
 * Mark a cron as finished. Call once at the end of the route, in both the
 * success and the failure path.
 *   status "ok" | "partial" | "skipped" -> counts as a success
 *                                          updated (what /api/health reads)
 *   status "error"                      -> keeps the previous lastSuccessAt
 * Also closes the run's ScraperLog row (see the file header).
 */
export async function cronFinished(name: string, startedAtMs: number, result: CronFinishResult): Promise<void> {
  const finishedAtDate = new Date();
  const durationMs = finishedAtDate.getTime() - startedAtMs;
  const failures = result.failures ?? [];
  const errorText =
    result.error ??
    summariseFailures(failures, result.attempted ?? failures.length) ??
    "";

  try {
    const job = scraperJobName(name);
    const data = {
      status: scraperLogStatus(result.status),
      recordsNew: result.count ?? 0,
      recordsUpdated: result.updated ?? 0,
      duration: durationMs,
      error: errorText ? errorText.slice(0, 500) : null,
      completedAt: finishedAtDate,
    };
    const openKey = `${name}@${startedAtMs}`;
    const rowId = openLogRows.get(openKey);
    openLogRows.delete(openKey);
    if (rowId) {
      await prisma.scraperLog.update({ where: { id: rowId }, data });
    } else {
      await prisma.scraperLog.create({ data: { jobName: job, startedAt: new Date(startedAtMs), ...data } });
    }
    // Partial run: one error row per failed district, so the admin grid
    // (which looks for "<job>/<district>") can point at the failing cell.
    if (result.status === "partial" && failures.length > 0) {
      await prisma.scraperLog.createMany({
        data: failures.slice(0, 50).map((f) => ({
          jobName: `${job}/${f.district}`,
          status: "error",
          recordsNew: 0,
          recordsUpdated: 0,
          duration: durationMs,
          error: (f.error ?? "failed").slice(0, 500),
          startedAt: new Date(startedAtMs),
          completedAt: finishedAtDate,
        })),
      });
    }
  } catch (err) {
    console.warn(`[cron:${name}] could not write ScraperLog:`, err instanceof Error ? err.message : err);
  }
}

// ── Cron schedule maths (used by /api/health and admin System Health) ──
/**
 * Turn a 5-field cron expression into "how many minutes between runs".
 * Handles the shapes we actually use in vercel.json:
 *   "*\/30 * * * *"  -> 30          "0 *\/6 * * *" -> 360
 *   "0 0,12 * * *"   -> 720         "30 3 * * *"   -> 1440 (daily)
 *   "0 6 * * 1"      -> 10080 (weekly)
 * Anything it cannot parse is treated as daily.
 */
export function cronIntervalMinutes(expr: string): number {
  const parts = expr.trim().split(/\s+/);
  if (parts.length < 5) return 24 * 60;
  const [minute, hour, , , dow] = parts;

  if (minute.startsWith("*/")) {
    const n = Number(minute.slice(2));
    return Number.isFinite(n) && n > 0 ? n : 60;
  }
  if (hour.startsWith("*/")) {
    const n = Number(hour.slice(2));
    return Number.isFinite(n) && n > 0 ? n * 60 : 60;
  }
  if (hour === "*") return 60; // "M * * * *" = hourly
  if (hour.includes(",")) {
    // smallest gap between the listed hours, wrapping past midnight
    const hs = hour.split(",").map(Number).filter((h) => Number.isFinite(h)).sort((a, b) => a - b);
    if (hs.length >= 2) {
      let gap = 24;
      for (let i = 1; i < hs.length; i++) gap = Math.min(gap, hs[i] - hs[i - 1]);
      gap = Math.min(gap, 24 - hs[hs.length - 1] + hs[0]);
      return gap * 60;
    }
  }
  if (dow !== "*") return 7 * 24 * 60; // specific weekday = weekly
  return 24 * 60; // "M H * * *" = daily
}

/**
 * Minutes between runs for each named job, read from vercel.json's `crons`
 * (the schedule's single source of truth). `jobs` maps a key to a cron
 * folder name (e.g. { weather: "scrape-weather" }); keys whose cron is not
 * scheduled are left out. Used by the admin System Health tab.
 */
export function cronIntervalsFor(
  crons: ReadonlyArray<{ path: string; schedule: string }>,
  jobs: Readonly<Record<string, string>>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, name] of Object.entries(jobs)) {
    const cron = crons.find((c) => c.path === `/api/cron/${name}`);
    if (cron) out[key] = cronIntervalMinutes(cron.schedule);
  }
  return out;
}

/** A run that never closed its row (the process was killed) is an error after this long. */
const RUN_MAX_MINUTES = 30;

/** Read one cron's run record from ScraperLog (used by /api/health and the job runner). Null if never recorded. */
export async function getCronRun(name: string): Promise<CronRunRecord | null> {
  const jobName = scraperJobName(name);
  try {
    const last = await prisma.scraperLog.findFirst({ where: { jobName }, orderBy: { startedAt: "desc" } });
    if (!last) return null;
    const good = await prisma.scraperLog.findFirst({
      where: { jobName, status: { in: ["success", "partial", "skipped"] } },
      orderBy: { startedAt: "desc" },
      select: { completedAt: true, startedAt: true },
    });
    const killed = last.status === "running" && Date.now() - last.startedAt.getTime() > RUN_MAX_MINUTES * 60_000;
    const outcome = last.status === "success" ? "ok" : last.status;
    return {
      startedAt: last.startedAt.toISOString(),
      finishedAt: last.completedAt?.toISOString(),
      lastSuccessAt: (good?.completedAt ?? good?.startedAt)?.toISOString(),
      status: killed || last.status === "error" ? "error" : last.status === "running" ? "running" : "ok",
      outcome: last.status === "running" ? undefined : (outcome as RunOutcome),
      count: last.recordsNew ?? undefined,
      error: killed ? "stopped before finishing" : (last.error ?? undefined),
      durationMs: last.duration ?? undefined,
    };
  } catch {
    return null;
  }
}
