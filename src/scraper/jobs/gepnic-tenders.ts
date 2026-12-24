/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Job: Government contracts (tenders) from the GePNIC portals
// Schedule: every 2 hours via /api/cron/scrape-tenders (vercel.json).
//
// Sept 2026 (v5.1): the first tender orchestrator never ran
// (deleted 28 Sep 2026) and its engines targeted search pages behind
// captchas; the 12 seeded tenders all closed in May. This job follows a
// short list of district bodies on the Maharashtra, Tamil Nadu, West
// Bengal, Delhi and Uttar Pradesh portals, and (Oct 2026) the units of
// central bodies on etenders.gov.in, eprocure.gov.in, defproc.gov.in and
// eprocurebel.co.in that sit in a district (CENTRAL_RULES; a tender is
// kept only when its own page agrees on the place, see gepnic-central.ts).
// It writes one Tender per tender, from the tender's own page, through a
// sink (the database, or nothing at all for a dry run).
//
// Per portal (portals run side by side, one failing never stops the
// others; requests to one portal are 2.5 s apart; a slow portal gets its
// own longer timeouts and retries, see PortalTuning):
//   1. the "Tenders by Organisation" page (starts the session);
//   2. per followed organisation (read once, however many districts use
//      it): its list of active tenders, each given to the first followed
//      unit that matches its organisation chain;
//   3. the tender pages of tenders we do not have yet, or whose closing
//      date moved (a corrigendum), newest first, within the time budget
//      and a fair share per organisation; the rest follow next run;
//   4. each page must agree with the listing (tender id, closing date,
//      organisation) and with the district (PIN code, central portals) or
//      the tender is skipped; a tender on another district's PIN is
//      remembered as "not ours" so it is not read again every run;
//   5. one TenderScraperRun row per portal;
//   6. after all portals: every stored GePNIC tender whose closing date
//      has passed is marked BID_CLOSED (by date, not by today's lists: a
//      body whose last tender closed drops off the organisation list).
// Money is whole rupees (Tender.*Inr). "Tender value" left blank or
// 0.00 by the portal is stored as null, never 0. No person's name from
// the page is stored.
// ═══════════════════════════════════════════════════════════
import { createHash } from "node:crypto";
import { CookieSession } from "../lib/source-fetch";
import { normName, type CollectorDistrict } from "../lib/source-districts";
import {
  CENTRAL_PORTALS,
  GEPNIC_HOSTS,
  GEPNIC_ORGS,
  GEPNIC_PORTALS,
  detailProblems,
  orgListUrl,
  parseOrgList,
  parseOrgTenders,
  parseTenderDetail,
  procurementTypeOf,
  workTypeOf,
  type FollowedOrg,
  type GepnicPortal,
  type ListedTender,
  type TenderDetail,
} from "../lib/gepnic";
import { CENTRAL_PORTAL_KEYS, centralRulesFor, districtDecision, unitMatches } from "../lib/gepnic-central";
import type { RunFailure } from "../lib/run-log";
import type { PortalRunSummary, TenderSink, TenderWrite } from "../lib/tender-sink";

export interface TendersRunResult {
  /** Organisations we tried to read. */
  attempted: number;
  created: number;
  updated: number;
  skipped: number;
  closed: number;
  /** Tenders listed but left for the next run (time budget). */
  pending: number;
  notCovered: string[];
  failures: RunFailure[];
  changedSlugs: string[];
  budgetExhausted: boolean;
  perDistrict: Record<string, { listed: number; created: number; updated: number; pending: number; notOurs: number }>;
  /** Per portal host: what that portal's run did (the TenderScraperRun rows). */
  perPortal: Record<string, { attempted: number; created: number; updated: number; skipped: number; failed: number }>;
}

interface Entry {
  district: CollectorDistrict;
  org: FollowedOrg;
}

interface PortalJob {
  portal: GepnicPortal;
  entries: Entry[];
  states: string[];
}

const DEFAULT_TUNING = { listTimeoutMs: 30_000, orgTimeoutMs: 45_000, detailTimeoutMs: 30_000, retries: 1, retryDelayMs: 2_000 };

function contentHash(d: TenderDetail): string {
  const canonical = JSON.stringify([d.tenderId, d.title, d.valueInr?.toString() ?? null, d.bidEndAt?.toISOString() ?? null, d.tenderType, d.tenderCategory]);
  return createHash("sha256").update(canonical).digest("hex").slice(0, 32);
}

/** A tender's own page → what the sink stores (pure). */
export function toTenderWrite(portal: GepnicPortal, district: CollectorDistrict, d: TenderDetail): TenderWrite {
  return {
    portalHost: portal.host,
    sourceTenderId: d.tenderId,
    sourceUrl: orgListUrl(portal),
    nitRefNumber: d.refNo?.slice(0, 200) ?? null,
    title: d.title.slice(0, 500),
    description: d.description?.slice(0, 5000) ?? null,
    workType: workTypeOf(d.tenderCategory),
    procurementType: procurementTypeOf(d.tenderType),
    estimatedValueInr: d.valueInr,
    tenderFeeInr: d.feeInr,
    emdAmountInr: d.emdInr,
    publishedAt: d.publishedAt!,
    bidSubmissionStart: d.bidStartAt,
    bidSubmissionEnd: d.bidEndAt!,
    preBidMeetingAt: d.preBidAt,
    technicalOpeningAt: d.bidOpeningAt,
    numberOfCovers: d.covers,
    locationState: district.stateName,
    locationDistrict: district.name,
    locationPincode: d.pincode,
    contentHash: contentHash(d),
  };
}

const msg = (err: unknown) => (err instanceof Error ? err.message : String(err));

async function runPortal(
  job: PortalJob,
  out: TendersRunResult,
  opts: { deadlineMs: number; log: (m: string) => void; maxDetails: number; sink: TenderSink },
): Promise<void> {
  const { portal, entries, } = job;
  const { sink } = opts;
  const tune = { ...DEFAULT_TUNING, ...(portal.tuning ?? {}) };
  const startedAt = new Date();
  const summary: PortalRunSummary = {
    code: portal.code,
    name: portal.name,
    baseUrl: portal.app,
    engineType: "nicgep",
    appliesToStates: job.states,
    startedAt,
    attempted: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    failures: [],
    budgetExhausted: false,
  };
  const finish = async () => {
    out.perPortal[portal.host] = { attempted: summary.attempted, created: summary.created, updated: summary.updated, skipped: summary.skipped, failed: summary.failures.length };
    await sink.recordRun(summary);
  };
  const fail = (district: string, error: string) => {
    summary.failures.push({ district, error });
    out.failures.push({ district, error });
  };

  // Organisations, each read once; a body can serve several districts (CSIR).
  const groups = new Map<string, Entry[]>();
  for (const e of entries) {
    const k = normName(e.org.org);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  for (const e of entries) out.perDistrict[e.district.slug] ??= { listed: 0, created: 0, updated: 0, pending: 0, notOurs: 0 };

  const session = new CookieSession({ deadlineMs: opts.deadlineMs, referer: orgListUrl(portal) });
  // Never start a request that could outlive the run's time budget.
  const get = (url: string, timeoutMs: number) =>
    session.request(url, {
      timeoutMs: Math.min(timeoutMs, Math.max(10_000, opts.deadlineMs - Date.now() + 15_000)),
      retries: tune.retries,
      retryDelayMs: tune.retryDelayMs,
    });

  let orgs;
  try {
    orgs = parseOrgList(await get(orgListUrl(portal), tune.listTimeoutMs), portal.app);
  } catch (err) {
    // Attempts go into the run total too, or failures can outnumber them and
    // a run where other portals worked is recorded as a total failure.
    summary.attempted += groups.size;
    out.attempted += groups.size;
    for (const g of groups.values()) fail(g[0].district.slug, msg(err));
    await finish();
    return;
  }
  if (orgs.length === 0) {
    summary.attempted += groups.size;
    out.attempted += groups.size;
    for (const g of groups.values()) fail(g[0].district.slug, `${portal.host}: organisation list unreadable`);
    await finish();
    return;
  }

  const authorityIds = new Map<string, string>();
  const authorityFor = async (e: Entry) => {
    let id = authorityIds.get(e.org.shortCode);
    if (!id) {
      id = await sink.authority({
        shortCode: e.org.shortCode,
        name: e.org.name ?? e.org.org,
        authorityType: e.org.authorityType,
        state: e.district.stateName,
        district: e.district.name,
        websiteUrl: orgListUrl(portal),
      });
      authorityIds.set(e.org.shortCode, id);
    }
    return id;
  };

  let detailsLeft = opts.maxDetails;
  const all = Array.from(groups.values());
  for (let gi = 0; gi < all.length; gi++) {
    const group = all[gi];
    const orgName = group[0].org.org;
    const link = orgs.find((o) => normName(o.name) === normName(orgName));
    if (!link) {
      // Not on today's list = no active tenders right now; not an error.
      opts.log(`${portal.host}: ${orgName} has no active tenders listed`);
      continue;
    }
    if (Date.now() > opts.deadlineMs) {
      summary.budgetExhausted = true;
      out.budgetExhausted = true;
      break;
    }
    summary.attempted++;
    out.attempted++;
    try {
      const listedAll = parseOrgTenders(await get(link.href, tune.orgTimeoutMs), portal.app).filter(
        (t) => normName(t.orgChain[0] ?? "") === normName(orgName),
      );
      if (listedAll.length === 0 && link.count > 0) throw new Error(`${orgName}: list said ${link.count} tenders, page had none`);

      // Every followed unit whose chain pattern matches is a candidate for the
      // tender; its own page then says which district (if any) it belongs to.
      const assigned: Array<{ t: ListedTender; es: Entry[] }> = [];
      for (const t of listedAll) {
        const es = group.filter((x) => unitMatches(x.org, t.orgChain));
        if (es.length === 0) continue;
        assigned.push({ t, es });
        out.perDistrict[es[0].district.slug].listed++;
      }

      const ids = assigned.map((a) => a.t.tenderId);
      const known = await sink.known(portal.host, ids);
      const notOurs = await sink.rejected(portal.host, ids);
      const todo = assigned
        .filter(({ t }) => {
          if (notOurs.has(t.tenderId)) return false;
          const end = known.get(t.tenderId);
          return end === undefined || !t.closingAt || Math.abs(end - t.closingAt.getTime()) > 60_000;
        })
        .sort((a, b) => (b.t.publishedAt?.getTime() ?? 0) - (a.t.publishedAt?.getTime() ?? 0));

      // Fair share of this run's tender pages for each remaining organisation.
      const share = Math.max(5, Math.floor(detailsLeft / (all.length - gi)));
      let done = 0;
      let failedInARow = 0;
      const newlyNotOurs: string[] = [];
      for (const { t, es } of todo) {
        if (done >= share || detailsLeft <= 0 || Date.now() + 5_000 > opts.deadlineMs) break;
        done++;
        detailsLeft--;
        let html: string;
        try {
          html = await get(t.href, tune.detailTimeoutMs);
          failedInARow = 0;
        } catch (err) {
          // One bad page is skipped; three in a row means the portal is in trouble.
          out.skipped++;
          summary.skipped++;
          if (++failedInARow >= 3) throw err;
          continue;
        }
        const d = parseTenderDetail(html);
        const now = new Date();
        const problems = d ? detailProblems(t, d, orgName, now) : ["tender page unreadable"];
        if (!d || problems.length > 0) {
          out.skipped++;
          summary.skipped++;
          opts.log(`${t.tenderId}: skipped (${problems.join("; ")})`);
          continue;
        }
        const decisions = es.map((x) => ({ e: x, where: districtDecision(x.org, x.district.slug, d.pincode) }));
        const hit = decisions.find((x) => x.where.ok);
        if (!hit) {
          out.skipped++;
          summary.skipped++;
          out.perDistrict[es[0].district.slug].notOurs++;
          newlyNotOurs.push(t.tenderId);
          const why = decisions.map((x) => `${x.e.district.slug}: ${(x.where as { reason: string }).reason}`).join("; ");
          opts.log(`${t.tenderId}: not ours (${why})`);
          continue;
        }
        const e = hit.e;
        const stats = out.perDistrict[e.district.slug];
        const res = await sink.write(await authorityFor(e), toTenderWrite(portal, e.district, d), now);
        if (res === "created") {
          out.created++;
          summary.created++;
          stats.created++;
        } else {
          out.updated++;
          summary.updated++;
          stats.updated++;
        }
        if (!out.changedSlugs.includes(e.district.slug)) out.changedSlugs.push(e.district.slug);
      }
      if (newlyNotOurs.length > 0) await sink.reject(portal.host, newlyNotOurs);
      const pending = todo.length - done;
      for (const { es } of todo.slice(done)) out.perDistrict[es[0].district.slug].pending++;
      out.pending += pending;
      if (pending > 0) {
        out.budgetExhausted = true;
        summary.budgetExhausted = true;
      }
      opts.log(`${portal.host}: ${orgName} — ${assigned.length} of ${listedAll.length} listed are followed, ${done} pages read, ${pending} left for next run`);
    } catch (err) {
      fail(group[0].district.slug, msg(err));
      opts.log(`${portal.host}: ${orgName} — ${msg(err)}`);
    }
  }
  await finish();
}

/** The portals to read for the live districts: the state portals' district bodies, then the central portals' units. */
export function planPortalJobs(districts: CollectorDistrict[]): { jobs: PortalJob[]; notCovered: string[] } {
  const byHost = new Map<string, PortalJob>();
  const covered = new Set<string>();
  const add = (portal: GepnicPortal, d: CollectorDistrict, org: FollowedOrg) => {
    const job = byHost.get(portal.host) ?? { portal, entries: [], states: [] };
    job.entries.push({ district: d, org });
    if (!job.states.includes(d.stateSlug)) job.states.push(d.stateSlug);
    byHost.set(portal.host, job);
    covered.add(d.slug);
  };
  const slugs = new Set(districts.map((d) => d.slug));
  for (const d of districts) {
    const portal = GEPNIC_PORTALS[d.stateSlug];
    const orgs = GEPNIC_ORGS[d.slug];
    if (portal && orgs) for (const org of orgs) add(portal, d, org);
  }
  for (const key of CENTRAL_PORTAL_KEYS) {
    for (const r of centralRulesFor(key, slugs)) {
      const d = districts.find((x) => x.slug === r.district);
      if (d) add(CENTRAL_PORTALS[key], d, r);
    }
  }
  return { jobs: Array.from(byHost.values()), notCovered: districts.filter((d) => !covered.has(d.slug)).map((d) => d.slug) };
}

export async function collectGepnicTenders(
  districts: CollectorDistrict[],
  opts: {
    deadlineMs: number;
    log: (m: string) => void;
    maxDetailsPerPortal?: number;
    /** Where results go. Default: the database (src/scraper/jobs/tender-sink-db.ts). */
    sink?: TenderSink;
    /** Read only these portals (hosts). Default: all. */
    onlyHosts?: string[];
  },
): Promise<TendersRunResult> {
  const out: TendersRunResult = {
    attempted: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    closed: 0,
    pending: 0,
    notCovered: [],
    failures: [],
    changedSlugs: [],
    budgetExhausted: false,
    perDistrict: {},
    perPortal: {},
  };
  const sink = opts.sink ?? (await import("./tender-sink-db")).createDbSink();
  const plan = planPortalJobs(districts);
  out.notCovered = plan.notCovered;
  const jobs = plan.jobs.filter((j) => !opts.onlyHosts || opts.onlyHosts.includes(j.portal.host));

  // Portals run side by side; one that throws only loses its own run.
  const settled = await Promise.allSettled(
    jobs.map((j) => runPortal(j, out, { deadlineMs: opts.deadlineMs, log: opts.log, maxDetails: opts.maxDetailsPerPortal ?? 80, sink })),
  );
  settled.forEach((r, i) => {
    if (r.status === "rejected") {
      const slug = jobs[i].entries[0]?.district.slug ?? jobs[i].portal.host;
      out.failures.push({ district: slug, error: `${jobs[i].portal.host}: ${msg(r.reason)}` });
      out.attempted++;
    }
  });

  // Close by date, whatever happened to the lists this run. The sweep used
  // to run per body, only for bodies on today's list and reached in time,
  // so a body whose last tender closed (it drops off the list) kept its
  // stored tenders "Open" for ever next to a passed deadline.
  out.closed += await sink.closeExpired(GEPNIC_HOSTS, new Date());
  return out;
}
