/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// The real tender sink: Tender / TenderAuthority rows, one
// TenderScraperRun row per portal per run, and a Redis list of tender ids
// that were read once and found not to belong to a district we serve (so a
// big central portal's other-district tenders are not re-read every run).
// Only /api/cron/scrape-tenders uses this; scripts/tenders-dry-run.ts uses
// the dry-run sink and never loads this file.
// ═══════════════════════════════════════════════════════════
import { prisma } from "@/lib/db";
import { redis } from "@/lib/redis";
import { runRowFinish } from "../lib/tender-run-log";
import type { AuthorityWrite, PortalRunSummary, TenderSink, TenderWrite } from "../lib/tender-sink";

const REJECT_TTL_SECONDS = 14 * 86_400;
const rejectKey = (host: string) => `ftp:tenders:notours:${host}`;

export function createDbSink(): TenderSink {
  return {
    dryRun: false,

    async known(host, ids) {
      if (ids.length === 0) return new Map();
      const rows = await prisma.tender.findMany({
        where: { sourcePortal: host, sourceTenderId: { in: ids } },
        select: { sourceTenderId: true, bidSubmissionEnd: true },
      });
      return new Map(rows.map((r) => [r.sourceTenderId, r.bidSubmissionEnd.getTime()]));
    },

    async rejected(host, ids) {
      if (!redis || ids.length === 0) return new Set();
      try {
        const flags = await redis.hmget<Record<string, string | number | null>>(rejectKey(host), ...ids);
        return new Set(ids.filter((id) => flags?.[id] != null));
      } catch {
        return new Set();
      }
    },

    async reject(host, ids) {
      if (!redis || ids.length === 0) return;
      try {
        const fields: Record<string, number> = {};
        for (const id of ids) fields[id] = 1;
        await redis.hset(rejectKey(host), fields);
        await redis.expire(rejectKey(host), REJECT_TTL_SECONDS);
      } catch {
        /* the list only saves requests */
      }
    },

    async authority(a: AuthorityWrite) {
      const row = await prisma.tenderAuthority.upsert({
        where: { shortCode: a.shortCode },
        create: { shortCode: a.shortCode, name: a.name, authorityType: a.authorityType, state: a.state, district: a.district, websiteUrl: a.websiteUrl },
        update: { name: a.name, authorityType: a.authorityType, state: a.state, district: a.district },
        select: { id: true },
      });
      return row.id;
    },

    async write(authorityId: string, t: TenderWrite, now: Date) {
      const status = t.bidSubmissionEnd.getTime() > now.getTime() ? "OPEN_FOR_BIDS" : "BID_CLOSED";
      const data = {
        sourceUrl: t.sourceUrl,
        nitRefNumber: t.nitRefNumber,
        title: t.title,
        description: t.description,
        workType: t.workType,
        procurementType: t.procurementType,
        authorityId,
        estimatedValueInr: t.estimatedValueInr,
        tenderFeeInr: t.tenderFeeInr,
        emdAmountInr: t.emdAmountInr,
        publishedAt: t.publishedAt,
        bidSubmissionStart: t.bidSubmissionStart,
        bidSubmissionEnd: t.bidSubmissionEnd,
        preBidMeetingAt: t.preBidMeetingAt,
        technicalOpeningAt: t.technicalOpeningAt,
        numberOfCovers: t.numberOfCovers,
        locationState: t.locationState,
        locationDistrict: t.locationDistrict,
        locationPincode: t.locationPincode,
        lastCheckedAt: now,
        contentHash: t.contentHash,
      };
      const existing = await prisma.tender.findUnique({
        where: { sourcePortal_sourceTenderId: { sourcePortal: t.portalHost, sourceTenderId: t.sourceTenderId } },
        select: { id: true, status: true },
      });
      if (existing) {
        await prisma.tender.update({
          where: { id: existing.id },
          data: { ...data, status, ...(existing.status !== status ? { statusChangedAt: now } : {}) },
        });
        return "updated";
      }
      await prisma.tender.create({
        data: { ...data, sourcePortal: t.portalHost, sourceTenderId: t.sourceTenderId, status, statusChangedAt: now },
      });
      return "created";
    },

    async closeExpired(hosts, now) {
      const r = await prisma.tender.updateMany({
        where: { sourcePortal: { in: hosts }, status: "OPEN_FOR_BIDS", bidSubmissionEnd: { lt: now } },
        data: { status: "BID_CLOSED", statusChangedAt: now },
      });
      return r.count;
    },

    async recordRun(s: PortalRunSummary) {
      try {
        // The config row is created on first use; later runs only touch its timestamps.
        const config = await prisma.tenderScraperConfig.upsert({
          where: { portalCode: s.code },
          create: {
            portalCode: s.code,
            portalName: s.name,
            baseUrl: s.baseUrl,
            engineType: s.engineType,
            isActive: true,
            scrapeIntervalMinutes: 120,
            rateLimitSeconds: 3,
            appliesToStates: s.appliesToStates,
          },
          update: {},
          select: { id: true },
        });
        const finish = runRowFinish(s, new Date());
        await prisma.tenderScraperRun.create({
          data: { configId: config.id, startedAt: s.startedAt, ...finish },
        });
        await prisma.tenderScraperConfig.update({
          where: { id: config.id },
          data:
            finish.status === "FAILED"
              ? { lastFailureAt: finish.completedAt, lastFailureReason: (s.failures[0]?.error ?? "every read failed").slice(0, 300) }
              : { lastSuccessfulRunAt: finish.completedAt },
        });
      } catch (err) {
        // A run-log problem must never fail the collector.
        console.error(`[scrape-tenders] run log for ${s.code} not written: ${err instanceof Error ? err.message : String(err)}`);
      }
    },
  };
}
