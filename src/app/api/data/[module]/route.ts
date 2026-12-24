/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// ForThePeople.in — Unified API Route: /api/data/[module]
// Query params: ?district=mandya&state=karnataka&taluk=...
// Response: { data: T, meta: { district, module, updatedAt, fromCache } }
// ═══════════════════════════════════════════════════════════
import { workingLink } from "@/lib/working-link";
import { cropName } from "@/lib/crop-names";
import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { prisma } from "@/lib/db";
import { cacheGet, cacheSet, cacheKey, getModuleTTL } from "@/lib/cache";
import { isSlug, publicCacheHeaders } from "@/lib/read-api";
import { contentLocale } from "@/lib/translation/content";
import { localizeRows } from "@/lib/translation/overlay";
import {
  ACTIVE_TRANSPORT,
  BORN_HERE_PERSONALITY,
  lastingBio,
  electionResultsWithheld,
  JJM_DISTRICT_TOTAL,
  LOCAL_INFRA,
  NJDG_COURTSTAT,
  NOT_FROM_NEWS,
  NOT_FROM_NEWS_OPTIONAL,
  NOT_SEEDED_RAINFALL,
  OFFICIAL_ALERTS,
  SHOW_CITIZEN_TIP_ROWS,
  SHOW_TALUK_FIGURES,
  SHOWN_BUDGET_ALLOCATION,
  SHOWN_BUDGET_ENTRY,
  SHOWN_CRIME,
  SHOWN_SCHEME,
  SHOWN_TRAFFIC,
  VERIFIED_PANCHAYAT,
  VERIFIED_SUGAR_SEASON,
  bySeverity,
  shownCropPrices,
  SHOWN_SCHOOL,
  shownIndustries,
  taluksForDisplay,
  districtForDisplay,
  villagesForDisplay,
} from "@/lib/data-filters";
import { withPublishedSpend } from "@/lib/money/budget-shown";
import { readDistrictSnapshot } from "@/scraper/lib/district-snapshot";
import type { NregaSnapshotData } from "@/scraper/lib/nrega";
import { shownRoleLocal } from "@/lib/local-text";
import type { UdiseSnapshotData } from "@/scraper/lib/udise";
import { dedupeStories } from "@/lib/news-dedupe";
import { leaderOfficePhone } from "@/lib/government-checks";
import { isRelatedNews } from "@/lib/related-news";
import { getStateConfig } from "@/lib/constants/state-config";
import { withCensusFigures } from "@/lib/census-2011";
import { loadCensus2011 } from "@/lib/census-2011-db";
import { schoolForDisplay } from "@/lib/school-rows";
import { displayHeadline, newsForDisplay } from "@/lib/news-quality";
import { districtAliases } from "@/lib/news-keywords";
import { realProjects } from "@/lib/civic/project-facts";

// Modules whose payload carries live text with stored translations
// (src/lib/translation). Every other module ignores ?locale=.
const LOCALIZED_MODULES = new Set(["news"]);

/**
 * Every module fetchModule answers (tests/data-modules.test.ts keeps this
 * list and the switch in step). Anything else is 404 before any cache or
 * database work.
 */
const MODULES = new Set([
  "overview", "leaders", "budget", "revenue", "crops", "weather", "rainfall", "soil", "water",
  "infrastructure", "schemes", "news", "police", "rti", "courts", "elections", "panchayats",
  "schools", "jjm", "housing", "power", "transport", "factories", "local-industries", "services",
  "tips", "alerts", "offices", "agri", "population", "taluks", "famous-personalities",
]);

/** `{ data, meta }`, plus `snapshot` for modules with a collector snapshot (schools, panchayats). */
type ModuleResult = { data: unknown; meta: Record<string, unknown>; [extra: string]: unknown };

// ── Params type (Next.js 15+) ───────────────────────────
type RouteContext = { params: Promise<{ module: string }> };

export async function GET(req: NextRequest, ctx: RouteContext) {
  const { module } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const districtSlug = sp.get("district") ?? "";
  const stateSlug = sp.get("state") ?? "";

  if (!districtSlug) {
    return NextResponse.json({ error: "district param required" }, { status: 400 });
  }
  if (!isSlug(districtSlug)) {
    return NextResponse.json({ error: "invalid district" }, { status: 400 });
  }
  if (!MODULES.has(module)) {
    return NextResponse.json({ error: "Unknown module" }, { status: 404 });
  }
  // ?locale=kn → overlay STORED translations of live text (no API calls).
  const locale = LOCALIZED_MODULES.has(module) ? contentLocale(sp.get("locale")) : null;
  const ttl = getModuleTTL(module);
  const headers = publicCacheHeaders(ttl);

  // ── Cache check ──────────────────────────────────────
  // One entry per district and module (and language): no client sends
  // ?taluk=, and a free-form value in the key let any request skip the cache.
  const baseKey = cacheKey(districtSlug, module);
  const key = locale ? `${baseKey}@${locale}` : baseKey;
  const cached = await cacheGet<ModuleResult>(key);
  if (cached) {
    return NextResponse.json({ ...cached, meta: { ...cached.meta, fromCache: true } }, { headers });
  }

  // ── Fetch ────────────────────────────────────────────
  try {
    let result = locale ? await cacheGet<ModuleResult>(baseKey) : null;
    if (!result) {
      const fetched = await fetchModule(module, districtSlug, stateSlug);
      if (!fetched) {
        // Same answer as before for a district we do not hold, but never
        // cached, so made-up slugs cannot fill Redis.
        const meta = { module, district: districtSlug, updatedAt: new Date().toISOString(), fromCache: false, error: "District not found" };
        return NextResponse.json({ data: null, meta }, { headers: { "Cache-Control": "no-store" } });
      }
      result = fetched;
      await cacheSet(baseKey, result, ttl);
    }
    if (locale) {
      result = await localizeModule(module, result, locale);
      // Short TTL so translations written by the job show up within minutes.
      await cacheSet(key, result, Math.min(ttl, 600));
    }
    return NextResponse.json(result, { headers });
  } catch (err) {
    Sentry.captureException(err);
    console.error(`[API] ${module} error:`, err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ── Live-text overlay ────────────────────────────────────
async function localizeModule(module: string, result: ModuleResult, locale: string): Promise<ModuleResult> {
  if (module === "news" && Array.isArray(result.data)) {
    const rows = await localizeRows("news", result.data as { id: string; title: string }[], locale);
    return { ...result, data: rows.map((r) => ({ ...r, headline: r.title })), meta: { ...result.meta, locale } };
  }
  return result;
}

/** ISO time of the first row's date field (rows come newest first), or null. */
function newestDate<K extends string>(rows: ReadonlyArray<{ [k in K]: Date | null }>, field: K): string | null {
  return rows[0]?.[field]?.toISOString() ?? null;
}

// ── Module resolver ──────────────────────────────────────
/** One module's payload for a district; null when we hold no such district. */
async function fetchModule(module: string, districtSlug: string, stateSlug: string): Promise<ModuleResult | null> {
  const now = new Date().toISOString();
  const meta = { module, district: districtSlug, updatedAt: now, fromCache: false };

  // Resolve district id once
  const district = await prisma.district.findFirst({
    where: { slug: districtSlug },
    select: { id: true, name: true, nameLocal: true, state: { select: { name: true } } },
  });

  if (!district) return null;

  const did = district.id;

  switch (module) {
    // ══════════════════════════════════════════════════
    // 1. OVERVIEW
    // ══════════════════════════════════════════════════
    case "overview": {
      const udise = await readDistrictSnapshot<UdiseSnapshotData>("udise", districtSlug);
      const d = await prisma.district.findUnique({
        where: { id: did },
        include: {
          taluks: { select: { id: true, name: true, nameLocal: true, slug: true } },
          leaders: { where: { active: true, ...NOT_FROM_NEWS_OPTIONAL }, orderBy: { tier: "asc" } },
          // Counted below by the Projects page's rule (no news items, no doubles).
          infraProjects: { where: LOCAL_INFRA, select: { name: true, status: true, description: true } },
          _count: {
            select: {
              schemes: { where: SHOWN_SCHEME },
              policeStations: true,
              schools: true,
            },
          },
        },
      });
      // Schools: the district's UDISE+ count (collector) when we have it, not
      // the schools we list by name (compare reads this).
      if (d && udise) d._count.schools = udise.data.totals.schools;
      if (d) d.leaders = d.leaders.map((l) => ({ ...l, phone: leaderOfficePhone(l.phone) }));
      // People figures (population, literacy, sex ratio, density): the
      // checked Census 2011 row, not the hand-typed District columns
      // (Sept 2026 audit — src/lib/census-2011.ts).
      const census = await loadCensus2011(did);
      const shown = d ? withCensusFigures(d, census) : d;
      if (!shown) return { data: shown, meta };
      const { infraProjects, ...fields } = shown;
      return {
        data: {
          ...districtForDisplay(fields),
          _count: { ...shown._count, infraProjects: realProjects(infraProjects).length },
          schoolsFrom: udise ? "udise" : "listed",
          figuresFrom: census ? "census-2011" : "district",
        },
        meta,
      };
    }

    // ══════════════════════════════════════════════════
    // 2. LEADERS
    // ══════════════════════════════════════════════════
    case "leaders": {
      // Use DISTINCT ON via raw query to deduplicate by name+role, keeping newest.
      // Filters out rows explicitly marked inactive (e.g. replaced officeholders).
      const raw = await prisma.$queryRaw<{
        id: string; districtId: string; name: string; role: string; tier: number;
        party: string | null; constituency: string | null; since: string | null;
        photoUrl: string | null; source: string | null; lastVerifiedAt: Date | null;
        active: boolean; roleDescription: string | null;
        talukId: string | null; nameLocal: string | null; roleLocal: string | null;
        phone: string | null; email: string | null; photoLicense: string | null;
      }[]>`
        SELECT DISTINCT ON (LOWER("name"), LOWER("role"))
          id, "districtId", name, role, tier,
          party, constituency, since, "photoUrl",
          source, "lastVerifiedAt", active, "roleDescription",
          "talukId", "nameLocal", "roleLocal", phone, email, "photoLicense"
        FROM "Leader"
        WHERE "districtId" = ${did} AND active = true
          AND (source IS NULL OR source NOT LIKE 'http%')
        ORDER BY LOWER("name"), LOWER("role"), id DESC
      `;
      const data = raw.map(r => ({
        ...r,
        // A helpline short code ("100") is never one person's office phone.
        phone: leaderOfficePhone(r.phone),
        lastVerifiedAt: r.lastVerifiedAt ? r.lastVerifiedAt.toISOString() : null,
        // A hand-written Hindi/Kannada role is served only while it names the
        // same offices as the checked English role (src/lib/local-text.ts).
        roleLocal: shownRoleLocal(r.role, r.roleLocal),
      }));
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 3. BUDGET
    // ══════════════════════════════════════════════════
    case "budget": {
      // Only rows that trace to a published source; spend figures a row
      // calls an estimate are blanked (Sept 2026 audit, data-filters.ts).
      const [entryRows, allocationRows] = await Promise.all([
        prisma.budgetEntry.findMany({
          where: { districtId: did, ...SHOWN_BUDGET_ENTRY },
          orderBy: [{ fiscalYear: "desc" }, { sector: "asc" }],
        }),
        prisma.budgetAllocation.findMany({
          where: { districtId: did, ...SHOWN_BUDGET_ALLOCATION },
          orderBy: [{ fiscalYear: "desc" }, { department: "asc" }],
        }),
      ]);
      const entries = entryRows.map(withPublishedSpend);
      const allocations = allocationRows.map(withPublishedSpend);
      return { data: { entries, allocations }, meta };
    }

    // ══════════════════════════════════════════════════
    // 4. REVENUE
    // ══════════════════════════════════════════════════
    case "revenue": {
      const [entries, collections] = await Promise.all([
        prisma.revenueEntry.findMany({
          where: { districtId: did },
          orderBy: [{ fiscalYear: "desc" }, { month: "asc" }],
        }),
        prisma.revenueCollection.findMany({
          where: { districtId: did },
          orderBy: [{ fiscalYear: "desc" }, { month: "desc" }],
          take: 24,
        }),
      ]);
      return { data: { entries, collections }, meta };
    }

    // ══════════════════════════════════════════════════
    // 5. CROPS
    // ══════════════════════════════════════════════════
    case "crops": {
      const data = await prisma.cropPrice.findMany({
        // No seed rows, no livestock / per-nut / per-stem prices, no per-bunch
        // figures under ₹1 a kg (min or modal), only mandis in the district
        // (Sept 2026 audit: land & water + national).
        where: { districtId: did, ...shownCropPrices(districtSlug) },
        orderBy: [{ date: "desc" }, { commodity: "asc" }],
        take: 100,
      });
      const named = data.map((r) => ({ ...r, commodity: cropName(r.commodity) }));
      return { data: named, meta: { ...meta, lastUpdated: newestDate(data, "date") } };
    }

    // ══════════════════════════════════════════════════
    // 6. WEATHER
    // ══════════════════════════════════════════════════
    case "weather": {
      const data = await prisma.weatherReading.findMany({
        where: { districtId: did },
        orderBy: { recordedAt: "desc" },
        take: 48,
      });
      return { data, meta: { ...meta, lastUpdated: newestDate(data, "recordedAt") } };
    }

    // ══════════════════════════════════════════════════
    // 7. RAINFALL
    // ══════════════════════════════════════════════════
    case "rainfall": {
      const data = await prisma.rainfallHistory.findMany({
        where: { districtId: did, ...NOT_SEEDED_RAINFALL },
        orderBy: [{ year: "desc" }, { month: "asc" }],
        take: 60,
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 8. SOIL
    // ══════════════════════════════════════════════════
    case "soil": {
      const [soil, advisories] = await Promise.all([
        prisma.soilHealth.findMany({
          where: { districtId: did },
          orderBy: { testedAt: "desc" },
          take: 20,
        }),
        prisma.agriAdvisory.findMany({
          where: { districtId: did },
          orderBy: { weekOf: "desc" },
          take: 10,
        }),
      ]);
      return { data: { soil, advisories }, meta };
    }

    // ══════════════════════════════════════════════════
    // 9. WATER (dams + canals)
    // ══════════════════════════════════════════════════
    case "water": {
      const [dams, canals] = await Promise.all([
        prisma.damReading.findMany({
          where: { districtId: did },
          orderBy: { recordedAt: "desc" },
          take: 20,
        }),
        prisma.canalRelease.findMany({
          where: { districtId: did },
          orderBy: { scheduledDate: "desc" },
          take: 20,
        }),
      ]);
      return { data: { dams, canals }, meta: { ...meta, lastUpdated: newestDate(dams, "recordedAt") } };
    }

    // ══════════════════════════════════════════════════
    // 10. INFRASTRUCTURE
    // ══════════════════════════════════════════════════
    case "infrastructure": {
      const data = await prisma.infraProject.findMany({
        where: { districtId: did, ...LOCAL_INFRA },
        include: {
          updates: {
            orderBy: { date: "desc" },
            take: 25,
            select: {
              id: true, date: true, headline: true, summary: true,
              updateType: true, personName: true, personRole: true, personParty: true,
              budgetChange: true, progressPct: true, statusChange: true,
              newsUrl: true, newsTitle: true, newsSource: true, newsDate: true,
              verified: true,
            },
          },
        },
        orderBy: [{ lastNewsAt: "desc" }, { status: "asc" }, { startDate: "desc" }],
      });
      const infraUpdated = data.reduce<Date | null>((latest, p) => {
        const ts = (p as { updatedAt?: Date }).updatedAt;
        if (!ts) return latest;
        return !latest || ts > latest ? ts : latest;
      }, null);
      return { data, meta: { ...meta, lastUpdated: infraUpdated?.toISOString() ?? null } };
    }

    // ══════════════════════════════════════════════════
    // 11. SCHEMES
    // ══════════════════════════════════════════════════
    case "schemes": {
      // active=false = no longer running or replaced (e.g. KCR Kit, Lakshmir
      // Bhandar); the page never showed the flag, so retired schemes looked
      // current (Sept 2026 audit).
      const data = await prisma.scheme.findMany({
        where: { districtId: did, ...SHOWN_SCHEME },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      });
      return { data: data.map((s) => ({ ...s, applyUrl: workingLink(s.applyUrl) })), meta };
    }

    // ══════════════════════════════════════════════════
    // 12. NEWS
    // ══════════════════════════════════════════════════
    case "news": {
      // Filter out near-duplicates (duplicateOf != null) so the public list
      // shows one article per story. Admin retains full visibility.
      const rows = await prisma.newsItem.findMany({
        where: { districtId: did, duplicateOf: null },
        orderBy: { publishedAt: "desc" },
        take: 60,
        // The feed's raw HTML text; no page uses it.
        omit: { originalSummary: true },
      });
      const stateName = district.state.name || getStateConfig(stateSlug)?.name || "";
      // Sept 2026 audit (src/lib/news-quality.ts): no promotions, no
      // keyword-only rows that may be about another place, clean headlines,
      // today's topic rules — for rows saved by older code too.
      const shown = newsForDisplay(rows, { districtName: district.name, stateName });
      // The same story from several outlets, reworded, slips past the
      // ingest-time prefix check; collapse it here (src/lib/news-dedupe.ts).
      // `related`: may this story appear as related news on its module's page
      // (src/lib/related-news.ts)? Checked on the English text (the cleaned
      // headline and today's topic), before any translation overlay.
      const data = dedupeStories(shown, [districtSlug, stateName, ...districtAliases(district.name)])
        .slice(0, 30)
        .map((r) => {
          const title = displayHeadline(r.title);
          return { ...r, title, headline: title, related: isRelatedNews({ ...r, title }, district.name, stateName) };
        });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 13. POLICE
    // ══════════════════════════════════════════════════
    case "police": {
      const [stations, crime, traffic] = await Promise.all([
        prisma.policeStation.findMany({
          where: { districtId: did },
          orderBy: { name: "asc" },
        }),
        // Estimates ("… (estimated)", "Estimated from …") are never sent, so
        // the page, compare and AI insights only ever see published figures.
        prisma.crimeStat.findMany({
          where: { districtId: did, ...SHOWN_CRIME },
          orderBy: [{ year: "desc" }, { category: "asc" }],
        }),
        prisma.trafficCollection.findMany({
          where: { districtId: did, ...SHOWN_TRAFFIC },
          orderBy: { date: "desc" },
          take: 24,
        }),
      ]);
      // Seeded traffic fines were generated with Math.random() (fractional
      // paise, e.g. 4709484.63874892); real collections are whole rupees.
      const realTraffic = traffic.filter((r) => Number.isInteger(r.amount));
      return { data: { stations, crime, traffic: realTraffic }, meta };
    }

    // ══════════════════════════════════════════════════
    // 14. RTI
    // ══════════════════════════════════════════════════
    case "rti": {
      const [stats, templates] = await Promise.all([
        prisma.rtiStat.findMany({
          where: { districtId: did },
          orderBy: [{ year: "desc" }, { department: "asc" }],
        }),
        prisma.rtiTemplate.findMany({
          where: { districtId: did },
          orderBy: { department: "asc" },
        }),
      ]);
      return { data: { stats, templates }, meta };
    }

    // ══════════════════════════════════════════════════
    // 15. COURTS
    // ══════════════════════════════════════════════════
    case "courts": {
      // Only rows the NJDG collector wrote; hand-seeded rows are never sent.
      const data = await prisma.courtStat.findMany({
        where: { districtId: did, ...NJDG_COURTSTAT },
        orderBy: [{ year: "desc" }, { courtName: "asc" }],
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 16. ELECTIONS
    // ══════════════════════════════════════════════════
    case "elections": {
      // Results are WITHHELD until checked against ECI (Sept 2026). The
      // ElectionResult rows were seeded, not taken from ECI: wrong winners
      // (Mandya 2024 lists Nikhil Kumaraswamy; H.D. Kumaraswamy won), a
      // Mysuru seat filed under Mandya, round "votes" (520000), placeholder
      // runners-up ("AIADMK candidate"), rows marked "approximate", and the
      // same seat twice with different counts — all labelled "ECI". Showing
      // them would break the no-fabrication rule. Flip ELECTION_RESULTS_WITHHELD
      // (src/lib/data-filters.ts) to false once the table is re-loaded from
      // results.eci.gov.in.
      const withheld = electionResultsWithheld(districtSlug);
      const [results, booths] = await Promise.all([
        withheld
          ? Promise.resolve([])
          : prisma.electionResult.findMany({
              where: { districtId: did },
              orderBy: [{ year: "desc" }, { constituency: "asc" }],
              take: 100,
            }),
        prisma.pollingBooth.findMany({
          where: { districtId: did },
          orderBy: { boothNumber: "asc" },
          take: 50,
        }),
      ]);
      return { data: { results, booths, resultsWithheld: withheld }, meta };
    }

    // ══════════════════════════════════════════════════
    // 17. PANCHAYATS
    // ══════════════════════════════════════════════════
    case "panchayats": {
      // Seeded GramPanchayat rows (round numbers, no real source) are never
      // sent (VERIFIED_PANCHAYAT). The district's MGNREGA figures come from
      // the NREGA collector's checked snapshot (/api/cron/scrape-mgnrega),
      // sent as `snapshot` (null for urban districts / before its first run).
      const [data, snapshot] = await Promise.all([
        prisma.gramPanchayat.findMany({
          where: { districtId: did, ...VERIFIED_PANCHAYAT },
          orderBy: { name: "asc" },
        }),
        readDistrictSnapshot<NregaSnapshotData>("mgnrega", districtSlug),
      ]);
      return { data, meta: { ...meta, lastUpdated: snapshot?.fetchedAt ?? null }, snapshot };
    }

    // ══════════════════════════════════════════════════
    // 18. SCHOOLS
    // ══════════════════════════════════════════════════
    case "schools": {
      // `data`: the schools listed one by one (entered by hand). `snapshot`:
      // the district's UDISE+ totals from /api/cron/scrape-schools (schools,
      // teachers, students for the school year) — the page's headline
      // figures come from it whenever it exists, never from adding up the list.
      const [rows, snapshot] = await Promise.all([
        prisma.school.findMany({
          where: { districtId: did, ...SHOWN_SCHOOL },
          include: { results: { orderBy: { year: "desc" }, take: 3 } },
          orderBy: { name: "asc" },
          take: 200,
        }),
        readDistrictSnapshot<UdiseSnapshotData>("udise", districtSlug),
      ]);
      // Per-school students / teachers only for a school with a UDISE+ code;
      // the address without the notes a seed packed into it (Sept 2026 audit).
      const data = rows.map(schoolForDisplay);
      return { data, meta: { ...meta, lastUpdated: snapshot?.fetchedAt ?? null }, snapshot };
    }

    // ══════════════════════════════════════════════════
    // 19. JJM (Jal Jeevan Mission)
    // ══════════════════════════════════════════════════
    case "jjm": {
      // Only the JJM dashboard's district total (JJM_DISTRICT_TOTAL); the
      // seeded area rows are never sent or added to it. `level` tells the
      // page this row is the whole district, not one area — it has no water
      // test of its own, so it stays out of the water-test figures.
      const rows = await prisma.jJMStatus.findMany({
        where: { districtId: did, ...JJM_DISTRICT_TOTAL },
        orderBy: { updatedAt: "desc" },
        take: 1,
      });
      const data = rows.map((r) => ({ ...r, level: "district" as const }));
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 20. HOUSING
    // ══════════════════════════════════════════════════
    case "housing": {
      const data = await prisma.housingScheme.findMany({
        where: { districtId: did },
        orderBy: { schemeName: "asc" },
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 21. POWER
    // ══════════════════════════════════════════════════
    case "power": {
      const data = await prisma.powerOutage.findMany({
        where: { districtId: did, ...NOT_FROM_NEWS },
        orderBy: { startTime: "desc" },
        take: 30,
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 22. TRANSPORT
    // ══════════════════════════════════════════════════
    case "transport": {
      const [buses, trains] = await Promise.all([
        // Active rows only: unchecked seeded rows are set inactive (ACTIVE_TRANSPORT).
        prisma.busRoute.findMany({
          where: { districtId: did, ...ACTIVE_TRANSPORT },
          orderBy: { routeNumber: "asc" },
        }),
        prisma.trainSchedule.findMany({
          where: { districtId: did, ...ACTIVE_TRANSPORT },
          orderBy: { trainNumber: "asc" },
        }),
      ]);
      return { data: { buses, trains }, meta };
    }

    // ══════════════════════════════════════════════════
    // 23. FACTORIES (Sugar)
    // ══════════════════════════════════════════════════
    case "factories": {
      // active=false = retired (not a sugar mill, or not in this district).
      // Season figures only from a collector that read them (none yet; the
      // seeded seasons were one invented season for every mill).
      const rows = await prisma.sugarFactory.findMany({
        where: { districtId: did, active: true },
        include: {
          seasonData: { where: VERIFIED_SUGAR_SEASON, orderBy: { season: "desc" }, take: 3 },
        },
        orderBy: { name: "asc" },
      });
      // Seeded arrears were Math.random() amounts (fractional rupees); a real
      // figure from the Sugar Directorate is whole rupees. Show none rather
      // than an invented one.
      const data = rows.map((f) => ({
        ...f,
        seasonData: f.seasonData.map((sd) =>
          sd.totalArrears !== null && !Number.isInteger(sd.totalArrears) ? { ...sd, totalArrears: null } : sd,
        ),
      }));
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // LOCAL INDUSTRIES (IT Parks, Heritage, etc.)
    // ══════════════════════════════════════════════════
    case "local-industries": {
      const data = await prisma.localIndustry.findMany({
        where: { districtId: did, ...shownIndustries(districtSlug) },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 24. SERVICES (Citizen service guides)
    // ══════════════════════════════════════════════════
    case "services": {
      // active=false = hidden (a guide that could not be checked; Sept 2026 audit).
      const data = await prisma.serviceGuide.findMany({
        where: { districtId: did, active: true },
        orderBy: { category: "asc" },
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 25. TIPS (Citizen tips)
    // ══════════════════════════════════════════════════
    case "tips": {
      // Nothing is served (SHOW_CITIZEN_TIP_ROWS in src/lib/data-filters.ts):
      // CitizenTip has no source column and every row was typed into the
      // Mar 2026 seeds, with wrong facts (Sept 2026 audit). No page reads
      // this endpoint; the civic tips on citizen-corner come from
      // /api/ai/citizen-tips.
      if (!SHOW_CITIZEN_TIP_ROWS) return { data: [], meta };
      // active=false = retired (the duplicate guard retires copies this way).
      const data = await prisma.citizenTip.findMany({
        where: { districtId: did, active: true },
        orderBy: { category: "asc" },
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 26. ALERTS (Local alerts)
    // ══════════════════════════════════════════════════
    case "alerts": {
      const rows = await prisma.localAlert.findMany({
        where: {
          districtId: did,
          active: true,
          // Official warnings only (NDMA SACHET), never news stories (Sept 2026 audit).
          ...OFFICIAL_ALERTS,
        },
        orderBy: { createdAt: "desc" },
      });
      // Most serious first (bySeverity), newest first within a level.
      const data = [...rows].sort(bySeverity);
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 27. OFFICES (Government offices)
    // ══════════════════════════════════════════════════
    case "offices": {
      // active=false = hidden (an office whose details could not be checked; Sept 2026 audit).
      const data = await prisma.govOffice.findMany({
        where: { districtId: did, active: true },
        orderBy: [{ department: "asc" }, { name: "asc" }],
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 28. AGRI (Agri advisories)
    // ══════════════════════════════════════════════════
    case "agri": {
      const data = await prisma.agriAdvisory.findMany({
        where: { districtId: did },
        orderBy: { weekOf: "desc" },
        take: 20,
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 29. POPULATION
    // ══════════════════════════════════════════════════
    case "population": {
      // Exclude non-district metro-area estimates (e.g. "Mumbai Metropolitan Region")
      // so Overview (district) and Population page (district census) stay consistent.
      // (The profile comes from /api/data/population/profile, reconciled with
      // the Census row; this payload no longer carries an unreconciled copy.)
      const data = await prisma.populationHistory.findMany({
        where: {
          districtId: did,
          NOT: { source: { contains: "Metropolitan Region", mode: "insensitive" } },
        },
        orderBy: { year: "asc" },
      });
      return { data, meta };
    }

    // ══════════════════════════════════════════════════
    // 30. TALUKS
    // ══════════════════════════════════════════════════
    case "taluks": {
      const rows = await prisma.taluk.findMany({
        where: { districtId: did },
        include: {
          villages: { orderBy: { name: "asc" } },
          _count: { select: { villages: true } },
        },
        orderBy: { name: "asc" },
      });
      // Seeded taluk people, areas and villages are never sent (SHOW_TALUK_FIGURES, SHOW_VILLAGES).
      const census = SHOW_TALUK_FIGURES ? await loadCensus2011(did) : null;
      return { data: villagesForDisplay(taluksForDisplay(rows, { census })), meta };
    }

    case "famous-personalities": {
      // Born in the district only (BORN_HERE_PERSONALITY).
      const rows = await prisma.famousPersonality.findMany({
        where: { districtId: did, ...BORN_HERE_PERSONALITY },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      });
      return { data: rows.map((p) => ({ ...p, bio: lastingBio(p.bio), wikiUrl: workingLink(p.wikiUrl) })), meta };
    }

    default:
      return { data: null, meta: { ...meta, error: `Unknown module: ${module}` } };
  }
}
