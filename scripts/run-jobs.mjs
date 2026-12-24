/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Runs the data jobs without a web server:
 *
 *   node scripts/run-jobs.mjs due                    every job whose turn has come
 *   node scripts/run-jobs.mjs scrape-crops ...       these jobs, now
 *
 * A job is the route in src/app/api/cron/<name>; its schedule is the one in
 * vercel.json. "Due" is worked out from the last recorded run, so a late or
 * skipped start (GitHub's timer allows both) is caught up next time.
 *
 * Exits 1 when a job failed, so the owner gets GitHub's e-mail. Prints names,
 * outcomes and counts only: the log is public.
 */
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createJiti } from "jiti";

const root = path.resolve(import.meta.dirname, "..");
process.env.STATE_STORE ??= "postgres";
// The routes ask for the job secret; inside this process any value will do.
process.env.CRON_SECRET ||= randomBytes(24).toString("hex");

const jiti = createJiti(import.meta.url, { alias: { "@": path.join(root, "src") }, jsx: true });
const { getCronRun, cronIntervalMinutes } = await jiti.import(path.join(root, "src/lib/cron-auth.ts"));
const { prisma } = await jiti.import(path.join(root, "src/lib/db.ts"));
const { PgStore } = await jiti.import(path.join(root, "src/lib/pg-store.ts"));
const { NextRequest } = await import("next/server.js");

/** These only call an AI service; without a working key they have nothing to do. */
const NEEDS_AI = new Set(["generate-insights", "news-intelligence", "generate-citizen-tips", "platform-report"]);
/** Work on what the others collected, so they run after them. */
const LAST = ["news-intelligence", "translate-content", "dedupe-data", "health-score", "verify-data"];
const JOB_LIMIT_MS = 10 * 60_000;
const BATCH_LIMIT_MS = Number(process.env.JOBS_BUDGET_MINUTES ?? 30) * 60_000;

const { crons } = JSON.parse(readFileSync(path.join(root, "vercel.json"), "utf8"));
const schedule = new Map(crons.map((c) => [c.path.replace("/api/cron/", ""), c.schedule]));

/** Failed runs are tried again at the next batch, not at the next full interval. */
async function isDue(name) {
  const last = await getCronRun(name);
  if (!last?.startedAt || last.status === "error") return true;
  const minutes = (Date.now() - Date.parse(last.startedAt)) / 60_000;
  return minutes >= cronIntervalMinutes(schedule.get(name)) * 0.9;
}

/** A rejected key would fail the same way in every AI job, so ask once. */
async function aiKeyWorks() {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return false;
  const res = await fetch("https://openrouter.ai/api/v1/key", { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(10_000) }).catch(() => null);
  return Boolean(res?.ok);
}

async function run(name) {
  const started = Date.now();
  let timer;
  try {
    const route = await jiti.import(path.join(root, "src/app/api/cron", name, "route.ts"));
    const req = new NextRequest(`https://forthepeople.in/api/cron/${name}`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
    const res = await Promise.race([
      route.GET(req),
      new Promise((_, reject) => (timer = setTimeout(() => reject(new Error("took longer than 10 minutes")), JOB_LIMIT_MS))),
    ]);
    const body = await res.json().catch(() => ({}));
    const record = await getCronRun(name);
    const fresh = record?.startedAt && Date.parse(record.startedAt) >= started - 1000;
    // What the job recorded counts; some answer 200 even when they failed.
    const outcome = !res.ok || body.ok === false ? "error" : fresh ? (record.outcome ?? record.status) : "ok";
    return { name, outcome, count: record?.count, error: outcome === "ok" ? undefined : String((fresh && record.error) || body.error || `HTTP ${res.status}`) };
  } catch (err) {
    return { name, outcome: "error", error: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

/** One short line, with anything that looks like a key or address of ours removed. */
const safe = (text) =>
  String(text ?? "").replace(/\s+/g, " ").replace(/(postgres(ql)?|redis|https?):\/\/[^\s@]*@/g, "$1://***@").replace(/([?&](api-key|appid|key|token)=)[^&\s]+/gi, "$1***").slice(0, 220);

async function main() {
  const asked = process.argv.slice(2);
  if (!asked.length) throw new Error("say which jobs: due, or their names");
  const unknown = asked.filter((n) => n !== "due" && !schedule.has(n));
  if (unknown.length) throw new Error(`unknown job: ${unknown.join(", ")}`);

  let names = asked.filter((n) => n !== "due");
  if (asked.includes("due")) for (const name of schedule.keys()) if (!names.includes(name) && (await isDue(name))) names.push(name);
  // Without the payment key (it has its own step in the workflow) there is nothing to match.
  if (!asked.includes("reconcile-payments") && !process.env.RAZORPAY_KEY_SECRET) names = names.filter((n) => n !== "reconcile-payments");
  names.sort((a, b) => LAST.indexOf(a) - LAST.indexOf(b));

  const withoutAi = names.some((n) => NEEDS_AI.has(n)) && !(await aiKeyWorks());
  if (withoutAi) {
    const skipped = names.filter((n) => NEEDS_AI.has(n));
    names = names.filter((n) => !NEEDS_AI.has(n));
    console.log(`skipped, no working AI key: ${skipped.join(", ")}`);
  }

  const log = console.log;
  if (!process.env.JOBS_VERBOSE) console.log = console.warn = console.error = () => {};
  const started = Date.now();
  const results = [];
  for (const name of names) {
    if (Date.now() - started > BATCH_LIMIT_MS) {
      log(`time is up; left for the next batch: ${names.slice(results.length).join(", ")}`);
      break;
    }
    const t = Date.now();
    const r = await run(name);
    results.push(r);
    log(`${r.outcome.padEnd(8)} ${name.padEnd(22)} ${String(r.count ?? "").padStart(5)} rows ${Math.round((Date.now() - t) / 1000)} s${r.error ? `  ${safe(r.error)}` : ""}`);
  }
  await new PgStore().purgeExpired().catch(() => {});
  await prisma.$disconnect();
  const failed = results.filter((r) => r.outcome === "error").map((r) => r.name);
  log(`${results.length} run, ${failed.length} failed${failed.length ? `: ${failed.join(", ")}` : ""}`);
  process.exit(failed.length ? 1 : 0); // some libraries keep timers open
}

main().catch((err) => {
  process.stderr.write(`${safe(err?.message ?? err)}\n`);
  process.exit(2);
});
