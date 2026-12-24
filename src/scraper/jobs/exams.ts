/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Job: Government exams — from the commissions' own sites only
// Schedule: daily, as the first pass of /api/cron/update-exams.
//
// History. Sept 2026 (v5): the hard-coded exam lists (invented vacancies and
// dates, dead hosts) were removed; exams come only from the bodies' own pages.
// Oct 2026: from two sources (UPSC, SSC) to seven, each with its own parser
// (src/scraper/lib/exam-sources.ts for UPSC and SSC, exam-feeds.ts for the
// rest), and one source failing can no longer fail the run:
//
//   upsc.gov.in   active-exams list + each exam's page. Akamai answers every
//                 non-browser client with HTTP 403 "Access Denied" (even
//                 robots.txt). That is the publisher's choice: we do not work
//                 around it (no borrowed browser identity, no proxy, no
//                 archive copy). The source is reported as "blocked", costs one
//                 request a day, and UPSC rows keep their last official facts.
//   ssc.gov.in    the live-exams JSON the site itself loads.
//   tnpsc.gov.in  home-page announcements + the newest notification PDF.
//   nta.ac.in     public notices that open applications (+ the notice PDF).
//   dsssb.delhi.gov.in  vacancy notices (+ each advertisement PDF).
//   kpsc.karnataka.gov.in/en  notification headlines.
//   cetonline.karnataka.gov.in/kea  one dated notice list per recruitment.
//
// Not collected (docs/RUNBOOKS/exams-sources.md): IBPS (TLS failure), RRB
// (script-rendered), MPSC (data API is Disallowed in robots.txt), WBPSC /
// WBSSC / TGPSC (no connection), RBI (CAPTCHA), UPPSC (PDF-only notices).
//
// Politeness: robots.txt is read once per host per run and obeyed; one request
// every 2.5 s per host (src/scraper/lib/source-fetch.ts); sources run side by
// side because each is a different host; an honest user agent; no login, no
// CAPTCHA.
//
// Matching and writing: an exam is matched to stored rows by its canonical
// exam key in the same place (national, or one state), then written by
// planExamWrite() (src/scraper/lib/exam-write.ts): official facts win, rows
// that never had an official source lose the dates they could not source.
// A dry run (`dryRun: true`, scripts/dry-run-exams.ts) runs the same code
// against a read-only view of the database and returns the plan instead of
// writing.
// ═══════════════════════════════════════════════════════════
import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/db";
import type { ScraperResult } from "../types";
import { examBucket, examPlacement, pickBestExam, correctPlacement, type ExamPlacement, type ExamRow } from "@/lib/dedupe/exam-rules";
import { sameExam } from "@/lib/dedupe/keys";
import { verifiedExamDate } from "@/lib/exams/verified-exam-dates";
import {
  SSC_LIVE_EXAMS_URL,
  UPSC_ACTIVE_EXAMS_URL,
  isBlockedResponse,
  isCurrentExamTitle,
  parseSscLiveExams,
  parseUpscActiveList,
  parseUpscExamPage,
  type OfficialExam,
} from "../lib/exam-sources";
import {
  DSSSB_BASE,
  KEA_BASE,
  KEA_RECRUITMENTS,
  KPSC_HOME_URL,
  NTA_BASE,
  TNPSC_HOME_URL,
  TNPSC_ROOT_URL,
  dsssbExamFromAdvertisement,
  keaExamFromNotices,
  mergeOfficialExams,
  ntaExamFromNotice,
  ntaExamName,
  parseDsssbAdvertisementLines,
  parseDsssbAdvertisementPage,
  parseDsssbHome,
  parseKeaNotices,
  parseKpscHome,
  parseNtaNotices,
  parseTnpscAnnouncements,
  parseTnpscNotificationLines,
  parseTnpscRoot,
  titleCaseOfficial,
  tnpscDisplayName,
  tnpscShortName,
} from "../lib/exam-feeds";
import { planExamWrite, type ExamChange } from "../lib/exam-write";
import { parseRobots, robotsAllows, type RobotsRules } from "../lib/robots";
import { pdfLines, pdfTextRuns } from "../lib/pdf-text";
import { fetchSource, fetchSourceBytes, waitForHost } from "../lib/source-fetch";
import { EXTRA_INTERMEDIATES } from "../lib/tls-intermediates";
import { getWithExtraCa } from "../lib/https-with-ca";
import { indiaRelayConfigured } from "../lib/india-fetch";

// Names ForThePeople.in honestly; kept as it was.
const BROWSER_UA =
  "Mozilla/5.0 (compatible; ForThePeople.in/1.0; +https://forthepeople.in) AppleWebKit/537.36 (KHTML, like Gecko)";
const FETCH_TIMEOUT_MS = 12_000;
/** Exams whose exam date is further back than this are not refreshed. */
const STALE_EXAM_DAYS = 180;

/** The publisher refuses automated access on purpose (bot protection): reported, not retried, not a failure. */
export class BlockedByPublisher extends Error {
  constructor(
    readonly host: string,
    readonly status: number,
  ) {
    super(`${host} blocks automated access (HTTP ${status}); not worked around`);
    this.name = "BlockedByPublisher";
  }
}

export interface SourceOutcome {
  source: string;
  ok: boolean;
  /** The publisher refused us on purpose. Not counted as a failure. */
  blocked?: boolean;
  exams: number;
  error?: string;
}

export interface PlannedWrite {
  action: "created" | "updated" | "refreshed";
  title: string;
  shortName: string;
  place: string;
  rowId?: string;
  status: string | null;
  changes: ExamChange[];
}

export interface OfficialExamsResult extends ScraperResult {
  /** Per-source outcome, for the run log. */
  sources: SourceOutcome[];
  /** Dry runs only: what a real run would write. */
  plan?: PlannedWrite[];
}

// ── Fetching ──────────────────────────────────────────────────

interface Ctx {
  log: (m: string) => void;
  deadlineMs: number;
  now: Date;
  text(url: string, headers?: Record<string, string>, redirect?: "follow" | "manual"): Promise<string>;
  pdf(url: string): Promise<string[]>;
}

/**
 * A host that omits an intermediate certificate (tls-intermediates.ts). Direct,
 * we add the certificate; verification stays on. With the India relay set, ask
 * it first, and go direct only if it fails: we cannot hand the relay a
 * certificate, so it may not be able to check this server's chain.
 */
async function getIncompleteChain(
  url: string,
  extraCa: string[],
  headers: Record<string, string>,
  timeoutMs: number,
  viaRelay: () => Promise<{ ok: boolean; status: number; text: string; error?: string }>,
) {
  const relayed = indiaRelayConfigured() ? await viaRelay() : null;
  if (relayed?.ok) return relayed;
  await waitForHost(new URL(url).host.toLowerCase(), 2_500);
  const direct = await getWithExtraCa(url, extraCa, headers, timeoutMs);
  // Both failed: the relay's answer says more than a time-out from abroad.
  return direct.ok || !relayed ? direct : relayed;
}

function makeCtx(log: (m: string) => void, deadlineMs: number): Ctx {
  const robots = new Map<string, Promise<RobotsRules | null>>();
  const rulesFor = (url: string): Promise<RobotsRules | null> => {
    const u = new URL(url);
    let p = robots.get(u.host);
    if (!p) {
      const extraCa = EXTRA_INTERMEDIATES[u.host.toLowerCase()];
      const robotsUrl = `${u.origin}/robots.txt`;
      const viaFetch = () => fetchSource(robotsUrl, { headers: { "User-Agent": BROWSER_UA }, timeoutMs: 8_000, retries: 0, deadlineMs });
      const get = extraCa
        ? getIncompleteChain(robotsUrl, extraCa, { "User-Agent": BROWSER_UA }, 8_000, viaFetch)
        : viaFetch();
      // A missing or unreadable robots.txt allows everything (RFC 9309).
      p = get.then((r) => (r.ok ? parseRobots(r.text) : null));
      robots.set(u.host, p);
    }
    return p;
  };
  const allowed = async (url: string) => {
    const rules = await rulesFor(url);
    const u = new URL(url);
    if (rules && !robotsAllows(rules, u.pathname + u.search)) throw new Error(`${u.host}${u.pathname} is disallowed by robots.txt`);
  };
  return {
    log,
    deadlineMs,
    now: new Date(),
    async text(url, headers = {}, redirect = "follow") {
      await allowed(url);
      const host = new URL(url).host.toLowerCase();
      const extraCa = EXTRA_INTERMEDIATES[host];
      let res: { ok: boolean; status: number; text: string; error?: string };
      if (extraCa) {
        const h = { "User-Agent": BROWSER_UA, "Accept-Language": "en-IN,en;q=0.9", ...headers };
        res = await getIncompleteChain(url, extraCa, h, FETCH_TIMEOUT_MS, () =>
          fetchSource(url, { headers: h, redirect, timeoutMs: FETCH_TIMEOUT_MS, retries: 0, deadlineMs }),
        );
      } else {
        res = await fetchSource(url, { headers: { "User-Agent": BROWSER_UA, ...headers }, redirect, timeoutMs: FETCH_TIMEOUT_MS, retries: 0, deadlineMs });
      }
      if (!res.ok) {
        if (isBlockedResponse(res.status, res.text)) throw new BlockedByPublisher(new URL(url).host, res.status);
        throw new Error(`${new URL(url).host} ${res.error ?? `HTTP ${res.status}`}`);
      }
      return res.text;
    },
    async pdf(url) {
      await allowed(url);
      const res = await fetchSourceBytes(url, { headers: { "User-Agent": BROWSER_UA }, timeoutMs: 25_000, retries: 0, deadlineMs });
      if (!res.ok) {
        if (isBlockedResponse(res.status, "")) throw new BlockedByPublisher(new URL(url).host, res.status);
        throw new Error(`${new URL(url).host} ${res.error ?? `HTTP ${res.status}`}`);
      }
      return pdfLines(pdfTextRuns(res.bytes)).map((l) => l.join(" "));
    },
  };
}

// ── The sources ───────────────────────────────────────────────

/** UPSC active exams with the facts from each exam's page. Blocked → throws BlockedByPublisher after ONE request. */
async function collectUpsc(ctx: Ctx): Promise<OfficialExam[]> {
  // redirect "manual": upsc.gov.in answers a moved page with a redirect to its home page.
  const list = parseUpscActiveList(await ctx.text(UPSC_ACTIVE_EXAMS_URL, {}, "manual"));
  const current = list.filter((x) => isCurrentExamTitle(x.title, ctx.now));
  ctx.log(`UPSC: ${list.length} active exams listed, ${current.length} current`);
  const out: OfficialExam[] = [];
  for (let i = 0; i < current.length; i++) {
    if (Date.now() > ctx.deadlineMs) {
      ctx.log(`UPSC: time budget reached, ${current.length - i} exam page(s) left for tomorrow`);
      break;
    }
    const x = current[i];
    try {
      out.push(parseUpscExamPage(await ctx.text(x.url, {}, "manual"), x.url, x.title));
    } catch (err) {
      if (err instanceof BlockedByPublisher) throw err;
      ctx.log(`UPSC: "${x.title}" page failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return out;
}

/** SSC exams taking applications now (SSC's own feed). */
async function collectSsc(ctx: Ctx): Promise<OfficialExam[]> {
  const body = await ctx.text(SSC_LIVE_EXAMS_URL, { Referer: "https://ssc.gov.in/", Accept: "application/json" });
  return parseSscLiveExams(JSON.parse(body));
}

async function collectTnpsc(ctx: Ctx): Promise<OfficialExam[]> {
  const exams = parseTnpscAnnouncements(await ctx.text(TNPSC_HOME_URL), ctx.now);
  // The newest notification's PDF carries the application window and exam date.
  try {
    const [notice] = parseTnpscRoot(await ctx.text(TNPSC_ROOT_URL)).filter((n) => n.year >= ctx.now.getUTCFullYear());
    if (notice) {
      const english = /Combined[\s\S]*$/i.exec(notice.title)?.[0] ?? notice.title;
      const shortName = tnpscShortName(english.toUpperCase(), notice.year);
      const dates = parseTnpscNotificationLines(await ctx.pdf(notice.pdfUrl));
      const found = exams.find((e) => e.shortName === shortName);
      const from: OfficialExam = found ?? {
        body: "TNPSC",
        department: "Tamil Nadu Public Service Commission",
        title: `${titleCaseOfficial(tnpscDisplayName(english))} ${notice.year}`,
        shortName,
        pageUrl: TNPSC_ROOT_URL,
        notificationUrl: null,
        notificationDate: null,
        startDate: null,
        endDate: null,
        examDate: null,
        admitCardDate: null,
        resultDate: null,
        examHeld: false,
        resultOut: false,
        ageLimit: null,
        applicationFee: null,
        level: "state",
        stateSlug: "tamil-nadu",
        category: "STATE_PSC",
      };
      exams.push({ ...from, ...dates, notificationDate: dates.notificationDate ?? from.notificationDate, notificationUrl: notice.pdfUrl, shortName });
    }
  } catch (err) {
    if (err instanceof BlockedByPublisher) throw err;
    ctx.log(`TNPSC: notification PDF not read: ${err instanceof Error ? err.message : String(err)}`);
  }
  return mergeOfficialExams(exams);
}

async function collectNta(ctx: Ctx): Promise<OfficialExam[]> {
  const notices = parseNtaNotices(await ctx.text(`${NTA_BASE}/`)).filter((n) => ntaExamName(n.title) !== null);
  const out: OfficialExam[] = [];
  for (const n of notices.slice(0, 3)) {
    if (Date.now() > ctx.deadlineMs) break;
    try {
      const e = ntaExamFromNotice(n, await ctx.pdf(n.url));
      if (e) out.push(e);
      else ctx.log(`NTA: "${n.title.slice(0, 60)}": no schedule readable in the notice`);
    } catch (err) {
      if (err instanceof BlockedByPublisher) throw err;
      ctx.log(`NTA: notice failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return mergeOfficialExams(out);
}

async function collectDsssb(ctx: Ctx): Promise<OfficialExam[]> {
  const ads = parseDsssbHome(await ctx.text(`${DSSSB_BASE}/`)).slice(0, 3);
  const out: OfficialExam[] = [];
  for (const ad of ads) {
    if (Date.now() > ctx.deadlineMs) break;
    try {
      const pdfUrl = parseDsssbAdvertisementPage(await ctx.text(ad.detailUrl));
      const win = pdfUrl ? parseDsssbAdvertisementLines(await ctx.pdf(pdfUrl)) : { startDate: null, endDate: null };
      out.push(dsssbExamFromAdvertisement(ad, pdfUrl, win));
    } catch (err) {
      if (err instanceof BlockedByPublisher) throw err;
      ctx.log(`DSSSB: advertisement ${ad.adNo} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return out;
}

async function collectKpsc(ctx: Ctx): Promise<OfficialExam[]> {
  return parseKpscHome(await ctx.text(KPSC_HOME_URL));
}

async function collectKea(ctx: Ctx): Promise<OfficialExam[]> {
  const out: OfficialExam[] = [];
  let read = 0;
  let lastError = "";
  for (const rec of KEA_RECRUITMENTS) {
    if (Date.now() > ctx.deadlineMs) break;
    try {
      const notices = parseKeaNotices(await ctx.text(`${KEA_BASE}/${rec.page}.aspx`));
      const cal = rec.calendarKey ? verifiedExamDate(rec.calendarKey, ctx.now) : null;
      const e = keaExamFromNotices(rec, notices, cal ? { examDate: cal.examDate, sourceUrl: cal.sourceUrl } : null);
      read++;
      // A page with no notice of its own says nothing about the exam.
      if (e.notificationDate || e.startDate || e.admitCardDate || e.examHeld || e.resultOut || e.examDate) out.push(e);
    } catch (err) {
      if (err instanceof BlockedByPublisher) throw err;
      lastError = err instanceof Error ? err.message : String(err);
      ctx.log(`KEA: ${rec.page} failed: ${lastError}`);
    }
  }
  if (read === 0) throw new Error(lastError || "no KEA page could be read");
  return out;
}

const SOURCES: Array<{ source: string; run: (ctx: Ctx) => Promise<OfficialExam[]> }> = [
  { source: "upsc.gov.in", run: collectUpsc },
  { source: "ssc.gov.in", run: collectSsc },
  { source: "tnpsc.gov.in", run: collectTnpsc },
  { source: "nta.ac.in", run: collectNta },
  { source: "dsssb.delhi.gov.in", run: collectDsssb },
  { source: "kpsc.karnataka.gov.in", run: collectKpsc },
  { source: "cetonline.karnataka.gov.in (KEA)", run: collectKea },
];

// ── Database access ───────────────────────────────────────────

type Db = typeof prisma;
type ReadDb = Pick<Db, "governmentExam" | "state">;

/**
 * A read-only view of the database for dry runs: only the two lookups the
 * writer needs. Anything else (create, update, delete, raw SQL) does not
 * exist on it, so a dry run cannot write by mistake.
 */
function readOnlyDb(): ReadDb {
  return {
    governmentExam: { findMany: prisma.governmentExam.findMany.bind(prisma.governmentExam) },
    state: { findFirst: prisma.state.findFirst.bind(prisma.state) },
  } as unknown as ReadDb;
}

async function placementFor(db: ReadDb, e: OfficialExam, cache: Map<string, string | null>): Promise<ExamPlacement | null> {
  if (e.level !== "state") return examPlacement("NATIONAL", null, null);
  const slug = e.stateSlug ?? "";
  if (!cache.has(slug)) cache.set(slug, (await db.state.findFirst({ where: { slug }, select: { id: true } }))?.id ?? null);
  const id = cache.get(slug);
  return id ? examPlacement("STATE", id, null) : null;
}

/** Write one official exam: update every stored copy in its place, or create one. */
async function writeOfficialExam(
  db: ReadDb,
  dry: boolean,
  e: OfficialExam,
  nowMs: number,
  states: Map<string, string | null>,
): Promise<PlannedWrite | null> {
  const placement = await placementFor(db, e, states);
  if (!placement) throw new Error(`state "${e.stateSlug}" not found`);
  const identity = { title: e.title, shortName: e.shortName, organizingBody: e.body };
  const bucket = examBucket({ level: placement.level, scope: placement.scope, stateId: placement.stateId, districtId: null });
  const candidates = await db.governmentExam.findMany({
    where: placement.stateId ? { stateId: placement.stateId } : { OR: [{ level: "national" }, { scope: "NATIONAL", stateId: null }] },
    take: 2000,
  });
  const existing = (candidates as unknown as ExamRow[]).filter((r) => examBucket(r) === bucket && sameExam(r, identity));
  const place = placement.stateId ? `state ${e.stateSlug}` : "national";

  if (existing.length === 0) {
    const plan = planExamWrite(null, e, nowMs, placement);
    if (!dry) await (db as Db).governmentExam.create({ data: plan.data as Prisma.GovernmentExamUncheckedCreateInput });
    return { action: "created", title: e.title, shortName: e.shortName, place, status: String(plan.data.status), changes: [] };
  }

  const best = pickBestExam(existing);
  let first: PlannedWrite | null = null;
  for (const row of existing) {
    const plan = planExamWrite(row, e, nowMs, placement);
    const fix = correctPlacement(row);
    const data: Record<string, unknown> = { ...plan.data, ...(row.id === best.id && fix.misplaced ? fix.placement : {}) };
    if (!dry) {
      await (db as Db).governmentExam.update({
        where: { id: row.id },
        data: { ...data, sourceUrls: data.sourceUrls as Prisma.InputJsonValue } as Prisma.GovernmentExamUncheckedUpdateInput,
      });
    }
    first = first ?? {
      action: plan.action,
      title: e.title,
      shortName: e.shortName,
      place,
      rowId: row.id,
      status: (data.status as string | undefined) ?? row.status,
      changes: plan.changes,
    };
  }
  return first;
}

// ── Orchestration ─────────────────────────────────────────────

/**
 * Collect every source and write national / state GovernmentExam rows.
 * A source that fails or is blocked is reported; the others still run, and
 * what a failed source did not say is never written.
 */
export async function collectOfficialExams(
  log: (m: string) => void,
  opts: { deadlineMs?: number; dryRun?: boolean } = {},
): Promise<OfficialExamsResult> {
  const deadlineMs = opts.deadlineMs ?? Date.now() + 60_000;
  const dry = opts.dryRun === true;
  const ctx = makeCtx(log, deadlineMs);

  // Each source is a different host, so they run side by side (each host still gets one request per 2.5 s).
  const settled = await Promise.allSettled(SOURCES.map((s) => s.run(ctx)));
  const sources: SourceOutcome[] = [];
  const exams: OfficialExam[] = [];
  settled.forEach((r, i) => {
    const source = SOURCES[i].source;
    if (r.status === "fulfilled") {
      exams.push(...r.value);
      sources.push({ source, ok: true, exams: r.value.length });
      return;
    }
    const err = r.reason;
    const msg = err instanceof Error ? err.message : String(err);
    if (err instanceof BlockedByPublisher) {
      log(`${source}: blocked by the publisher (HTTP ${err.status}); skipped, not worked around`);
      sources.push({ source, ok: false, blocked: true, exams: 0, error: msg });
    } else {
      log(`${source}: ${msg}`);
      sources.push({ source, ok: false, exams: 0, error: msg });
    }
  });

  const db: ReadDb = dry ? readOnlyDb() : prisma;
  const states = new Map<string, string | null>();
  const nowMs = Date.now();
  let created = 0;
  let updated = 0;
  const plan: PlannedWrite[] = [];
  for (const e of exams) {
    if (e.examDate && nowMs - e.examDate.getTime() > STALE_EXAM_DAYS * 86_400_000 && !e.resultOut) continue;
    try {
      const w = await writeOfficialExam(db, dry, e, nowMs, states);
      if (!w) continue;
      plan.push(w);
      if (w.action === "created") created++;
      else if (w.action === "updated") updated++;
    } catch (err) {
      log(`write failed for "${e.shortName}": ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const failed = sources.filter((s) => !s.ok && !s.blocked);
  log(
    `official exams${dry ? " (dry run, nothing written)" : ""}: ${created} new, ${updated} updated (${sources
      .map((s) => `${s.source} ${s.ok ? s.exams : s.blocked ? "blocked" : "failed"}`)
      .join(", ")})`,
  );
  return {
    // A run counts as done when any source answered, or nothing failed except publisher blocks.
    success: sources.some((s) => s.ok) || failed.length === 0,
    recordsNew: created,
    recordsUpdated: updated,
    error: failed.length ? failed.map((s) => `${s.source}: ${s.error}`).join("; ") : undefined,
    sources,
    ...(dry ? { plan } : {}),
  };
}
