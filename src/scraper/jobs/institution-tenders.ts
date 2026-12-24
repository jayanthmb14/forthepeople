/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Job: tenders from institutions' own notice pages
// Runs inside /api/cron/scrape-tenders (every 2 hours), after the GePNIC
// portals. Adapters and the rules each page follows are in
// src/scraper/lib/institution-tenders.ts; the pages and their districts are
// INSTITUTION_SOURCES in src/lib/constants/tender-portals.ts (CSIR-CFTRI
// and BRBNMPL, Mysuru).
//
// Per page: one request (2.5 s apart per host, longer timeout, 2 retries),
// parse, keep only rows that have a published date and a closing date (and,
// for BRBNMPL, that name the Mysuru press), skip rows older than 30 days
// past their closing date, write one Tender per row. A page that yields no
// row at all is reported as a failure and nothing is written. Estimated
// value is not on these pages: stored as null, never 0.
// ═══════════════════════════════════════════════════════════
import { createHash } from "node:crypto";
import { fetchSource } from "../lib/source-fetch";
import type { CollectorDistrict } from "../lib/source-districts";
import { INSTITUTION_SOURCES, type InstitutionSource } from "@/lib/constants/tender-portals";
import {
  COVERED_PORTAL_HOSTS,
  parseBrbnmplTenders,
  parseCftriTenders,
  type InstitutionTender,
} from "../lib/institution-tenders";
import type { PortalRunSummary, TenderSink, TenderWrite } from "../lib/tender-sink";

export interface InstitutionRunResult {
  attempted: number;
  created: number;
  updated: number;
  skipped: number;
  closed: number;
  failures: { district: string; error?: string }[];
  changedSlugs: string[];
  perDistrict: Record<string, { listed: number; created: number; updated: number }>;
}

/** Rows whose closing date is older than this are not stored. */
const KEEP_AFTER_CLOSING_MS = 30 * 86_400_000;

type Adapter = (html: string, pageUrl: string) => InstitutionTender[];
const ADAPTERS: Record<InstitutionSource["code"], Adapter> = {
  CFTRI: parseCftriTenders,
  BRBNMPL: parseBrbnmplTenders,
};

/** Which rows of a page belong to the district and are worth storing (pure). */
export function rowsToKeep(source: InstitutionSource, rows: InstitutionTender[], now: Date): { keep: InstitutionTender[]; skipped: number } {
  const keep: InstitutionTender[] = [];
  for (const r of rows) {
    const complete = r.publishedAt && r.bidEndAt;
    const duplicate = r.bidPortalHost !== null && COVERED_PORTAL_HOSTS.includes(r.bidPortalHost);
    const ours = source.code !== "BRBNMPL" || r.place === "mysuru";
    const recent = r.bidEndAt ? r.bidEndAt.getTime() >= now.getTime() - KEEP_AFTER_CLOSING_MS : false;
    if (complete && !duplicate && ours && recent) keep.push(r);
  }
  return { keep, skipped: rows.length - keep.length };
}

export function institutionWrite(source: InstitutionSource, district: CollectorDistrict, r: InstitutionTender): TenderWrite {
  const hash = createHash("sha256")
    .update(JSON.stringify([r.sourceTenderId, r.title, r.bidEndAt?.toISOString() ?? null]))
    .digest("hex")
    .slice(0, 32);
  return {
    portalHost: source.host,
    sourceTenderId: r.sourceTenderId,
    sourceUrl: r.noticeUrl ?? source.pageUrl,
    nitRefNumber: r.refNo,
    title: r.title,
    description: null,
    // The pages say neither; unknown values are kept as "not stated", never guessed.
    workType: "NOT STATED",
    procurementType: "NOT STATED",
    estimatedValueInr: null,
    tenderFeeInr: null,
    emdAmountInr: null,
    publishedAt: r.publishedAt!,
    bidSubmissionStart: r.bidStartAt,
    bidSubmissionEnd: r.bidEndAt!,
    preBidMeetingAt: r.preBidAt,
    technicalOpeningAt: r.openingAt,
    numberOfCovers: null,
    locationState: district.stateName,
    locationDistrict: district.name,
    locationPincode: null,
    contentHash: hash,
  };
}

const msg = (err: unknown) => (err instanceof Error ? err.message : String(err));

export async function collectInstitutionTenders(
  districts: CollectorDistrict[],
  opts: {
    deadlineMs: number;
    log: (m: string) => void;
    sink?: TenderSink;
    /** Read only these adapters (codes). Default: all. */
    onlyCodes?: string[];
    /** Test hook: returns the page's HTML. Default: a polite fetch. */
    fetchPage?: (url: string) => Promise<string>;
  },
): Promise<InstitutionRunResult> {
  const out: InstitutionRunResult = { attempted: 0, created: 0, updated: 0, skipped: 0, closed: 0, failures: [], changedSlugs: [], perDistrict: {} };
  const sink = opts.sink ?? (await import("./tender-sink-db")).createDbSink();
  const fetchPage =
    opts.fetchPage ??
    (async (url: string) => {
      const res = await fetchSource(url, { timeoutMs: 40_000, retries: 2, retryDelayMs: 3_000, deadlineMs: opts.deadlineMs });
      if (!res.ok) throw new Error(`${new URL(url).host}: ${res.error ?? `HTTP ${res.status}`}`);
      return res.text;
    });

  for (const source of INSTITUTION_SOURCES) {
    if (opts.onlyCodes && !opts.onlyCodes.includes(source.code)) continue;
    const district = districts.find((d) => d.slug === source.district && d.stateSlug === source.stateSlug);
    if (!district) continue;
    const stats = (out.perDistrict[district.slug] ??= { listed: 0, created: 0, updated: 0 });
    const summary: PortalRunSummary = {
      code: source.code,
      name: source.name,
      baseUrl: source.pageUrl,
      engineType: "institution",
      appliesToStates: [source.stateSlug],
      startedAt: new Date(),
      attempted: 1,
      created: 0,
      updated: 0,
      skipped: 0,
      failures: [],
      budgetExhausted: false,
    };
    out.attempted++;
    try {
      if (Date.now() > opts.deadlineMs) {
        summary.budgetExhausted = true;
        summary.attempted = 0;
        out.attempted--;
        continue;
      }
      const rows = ADAPTERS[source.code](await fetchPage(source.pageUrl), source.pageUrl);
      if (rows.length === 0) throw new Error(`${source.host}: no tender could be read from the page`);
      const now = new Date();
      const { keep, skipped } = rowsToKeep(source, rows, now);
      stats.listed += keep.length;
      summary.skipped += skipped;
      out.skipped += skipped;

      const known = await sink.known(source.host, keep.map((r) => r.sourceTenderId));
      const authorityId = await sink.authority({
        shortCode: source.authority.shortCode,
        name: source.authority.name,
        authorityType: source.authority.authorityType,
        state: district.stateName,
        district: district.name,
        websiteUrl: source.pageUrl,
      });
      for (const r of keep) {
        const end = known.get(r.sourceTenderId);
        if (end !== undefined && Math.abs(end - r.bidEndAt!.getTime()) <= 60_000) continue; // already stored, same closing date
        const res = await sink.write(authorityId, institutionWrite(source, district, r), now);
        if (res === "created") {
          out.created++;
          summary.created++;
          stats.created++;
        } else {
          out.updated++;
          summary.updated++;
          stats.updated++;
        }
        if (!out.changedSlugs.includes(district.slug)) out.changedSlugs.push(district.slug);
      }
      opts.log(`${source.host}: ${rows.length} rows, ${keep.length} kept, ${summary.created} new`);
    } catch (err) {
      summary.failures.push({ district: district.slug, error: msg(err) });
      out.failures.push({ district: district.slug, error: msg(err) });
      opts.log(`${source.host}: ${msg(err)}`);
    } finally {
      if (summary.attempted > 0) await sink.recordRun(summary);
    }
  }
  out.closed += await sink.closeExpired(
    INSTITUTION_SOURCES.map((s) => s.host),
    new Date(),
  );
  return out;
}
