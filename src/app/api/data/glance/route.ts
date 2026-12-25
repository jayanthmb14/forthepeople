/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
// GET /api/data/glance?district=mandya&state=karnataka
//
// The few facts the glance row shows on every district page, in one small
// cached response (instead of six full module payloads on every page):
//   collector  { name, role }            Leader rows (same filter as /leaders)
//   mp         { name, party }
//   population { value, dataset, year, estimate }  DemographicProfile, else
//                                        the District row (an estimate)
//   projects   { active, total }         InfraProject, LOCAL_INFRA, renamings
//                                        left out; active = stage "building"
//                                        (under construction / ongoing), the
//                                        same rule as the Projects page and
//                                        the home map — never proposed or
//                                        approved work
//   budget     { allocated, fiscalYear, estimate }  newest financial year
//   election   { level, date, yearOnly, approximate }  the next one with a
//                                        date (src/lib/election-rows.ts)
//   alerts     { active, topSeverity, topTitle }
// Every field is null when there is nothing honest to show. Read-only.
// ═══════════════════════════════════════════════════════════════════════
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { cacheGet, cacheKey, cacheSet } from "@/lib/cache";
import { LOCAL_INFRA, NOT_FROM_NEWS_OPTIONAL, OFFICIAL_ALERTS, SHOWN_BUDGET_ENTRY, bySeverity } from "@/lib/data-filters";
import type { GlanceData } from "@/components/district/shell/glance-types";
import { projectStage, realProjects } from "@/lib/civic/project-facts";
import { districtElections, levelOf } from "@/lib/election-rows";
import { isCollectorRole } from "@/lib/leader-roles";
import { publicCacheControl } from "@/lib/read-api";

export const runtime = "nodejs";

const CACHE_SECONDS = 600;

// The district head goes by several titles (src/lib/leader-roles.ts — the
// same rule as the overview's "District leaders" card).
const isCollector = isCollectorRole;
const isMP = (role: string) => /\bmp\b|member of parliament/i.test(role);

export async function GET(req: NextRequest) {
  const districtSlug = req.nextUrl.searchParams.get("district");
  const stateSlug = req.nextUrl.searchParams.get("state") ?? "";
  if (!districtSlug) return NextResponse.json({ error: "district required" }, { status: 400 });

  const key = cacheKey(districtSlug, "glance:v6");
  const cached = await cacheGet<GlanceData>(key);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "Cache-Control": publicCacheControl(CACHE_SECONDS) },
    });
  }

  const district = await prisma.district.findFirst({
    where: { slug: districtSlug, ...(stateSlug ? { state: { slug: stateSlug } } : {}) },
    select: { id: true, population: true, state: { select: { slug: true } } },
  });
  if (!district) return NextResponse.json({ error: "District not found" }, { status: 404 });
  const did = district.id;

  const [leaders, profile, projects, history, newestBudget, events, alertRows] = await Promise.all([
    prisma.leader.findMany({
      where: { districtId: did, active: true, ...NOT_FROM_NEWS_OPTIONAL },
      select: { name: true, role: true, party: true, lastVerifiedAt: true },
      orderBy: [{ lastVerifiedAt: { sort: "desc", nulls: "last" } }],
    }),
    prisma.demographicProfile.findFirst({
      where: { districtId: did, totalPopulation: { not: null } },
      orderBy: [{ year: "desc" }, { updatedAt: "desc" }],
      select: { totalPopulation: true, dataset: true, year: true },
    }),
    prisma.infraProject.findMany({ where: { districtId: did, ...LOCAL_INFRA }, select: { status: true, name: true, description: true } }),
    // Census head count from the population history when there is no census profile.
    prisma.populationHistory.findFirst({
      where: {
        districtId: did,
        source: { startsWith: "Census of India", mode: "insensitive" },
        NOT: [{ source: { contains: "estimat", mode: "insensitive" } }, { source: { contains: "postpon", mode: "insensitive" } }],
        year: { lte: new Date().getFullYear() },
      },
      orderBy: { year: "desc" },
      select: { year: true, population: true },
    }),
    // Seed rows are never a district budget: collector rows only (SHOWN_BUDGET_ENTRY, data-filters).
    prisma.budgetEntry.findFirst({
      where: { districtId: did, ...SHOWN_BUDGET_ENTRY },
      orderBy: { fiscalYear: "desc" },
      select: { fiscalYear: true },
    }),
    prisma.electionEvent.findMany({
      where: { isActive: true, OR: [{ state: null }, { state: district.state.slug }] },
      select: { id: true, type: true, district: true, pollingDate: true, nextExpected: true },
    }),
    // Official warnings only (OFFICIAL_ALERTS — NDMA SACHET rows): news stories are not warnings.
    prisma.localAlert.findMany({
      where: {
        districtId: did,
        active: true,
        ...OFFICIAL_ALERTS,
        // A warning past its end is not active, even before the job marks it.
        AND: [{ OR: [{ endDate: null }, { endDate: { gte: new Date() } }] }],
      },
      select: { severity: true, title: true },
      take: 50,
    }),
  ]);

  const now = Date.now();
  const usable = (name: string) => name.trim().length > 0 && !name.startsWith("[");

  const collector = leaders.find((l) => isCollector(l.role) && usable(l.name)) ?? null;
  // A district can span several Lok Sabha seats (Pune: four). Keep every
  // distinct Lok Sabha MP so the row can say "4 MPs" instead of picking one.
  const mpRows = leaders.filter((l) => isMP(l.role) && usable(l.name) && !/rajya/i.test(l.role));
  const mpNames = [...new Set(mpRows.map((l) => l.name.trim()))];
  const mp = mpRows[0] ?? null;

  let budget: GlanceData["budget"] = null;
  if (newestBudget) {
    const rows = await prisma.budgetEntry.findMany({
      where: { districtId: did, fiscalYear: newestBudget.fiscalYear, ...SHOWN_BUDGET_ENTRY },
      select: { allocated: true, source: true },
    });
    const allocated = rows.reduce((s, r) => s + (r.allocated || 0), 0);
    if (allocated > 0) {
      budget = {
        allocated,
        fiscalYear: newestBudget.fiscalYear,
        estimate: rows.some((r) => /estimat/i.test(r.source ?? "")),
      };
    }
  }

  // The next election and its date, by the rule of the Elections page.
  const iso = (d: Date | null) => d?.toISOString() ?? null;
  const { next } = districtElections(district.state.slug, districtSlug, events.map((e) => ({ ...e, pollingDate: iso(e.pollingDate), nextExpected: iso(e.nextExpected) })), now);
  const due = next?.item?.due;
  const election: GlanceData["election"] = next && next.at !== null
    ? {
        level: levelOf(next),
        // Without a voting day: the middle of the month it is due by, so every time zone reads that month.
        date: next.event?.pollingDate ?? (due ? new Date(Date.UTC(due.year, (due.month ?? 12) - 1, 15)).toISOString() : new Date(next.at).toISOString()),
        yearOnly: !next.event?.pollingDate && Boolean(due && !due.month),
        approximate: !next.event?.pollingDate,
      }
    : null;

  // Same ranking as the alerts page (bySeverity).
  const sortedAlerts = [...alertRows].sort(bySeverity);
  // Same rule as the Projects page and the home map (src/lib/civic/project-facts.ts).
  const listed = realProjects(projects);
  const beingBuilt = listed.filter((p) => projectStage(p.status) === "building");

  const data: GlanceData = {
    collector: collector ? { name: collector.name, role: collector.role } : null,
    mp: mp ? { name: mp.name, party: mp.party, count: mpNames.length, names: mpNames } : null,
    population: profile?.totalPopulation
      ? { value: profile.totalPopulation, dataset: profile.dataset, year: profile.year, estimate: false }
      : history?.population
        ? { value: history.population, dataset: `Census ${history.year}`, year: history.year, estimate: false }
        : district.population
          ? { value: district.population, dataset: null, year: null, estimate: true }
          : null,
    projects: listed.length > 0 ? { active: beingBuilt.length, total: listed.length } : null,
    budget,
    election,
    alerts: {
      active: alertRows.length,
      topSeverity: sortedAlerts[0]?.severity?.toLowerCase() ?? null,
      topTitle: sortedAlerts[0]?.title ?? null,
    },
    checkedAt: new Date(now).toISOString(),
  };

  await cacheSet(key, data, CACHE_SECONDS);
  return NextResponse.json(data, {
    headers: { "Cache-Control": publicCacheControl(CACHE_SECONDS) },
  });
}
