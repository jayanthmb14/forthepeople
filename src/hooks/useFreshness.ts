/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License with Attribution.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  useFreshness — how old each dataset of a district is
// ═══════════════════════════════════════════════════════════════════════
//
//  The tabs, the "Today in <district>" tiles and any FreshnessPill can
//  all ask "how old is the weather / crops / dam / news data?" without each
//  making its own request: they share one React Query entry, which the page
//  as published already holds. Statuses are judged again in the browser,
//  because the file can be older than its reader (rejudged()).
//
//  The response shape mirrors src/app/api/data/freshness/route.ts:
//    modules.weather   { status, age, lastUpdated }
//    modules.crops     { status, age, lastUpdated, dataDate }
//    modules.dam       { status, age, lastUpdated }
//    modules.news      { status, age, lastUpdated }
//    modules.alerts    { activeCount, status: "ok" }      ← no timestamp
//    modules.aiInsights{ status, age, lastUpdated }
//    summary           { green, amber, red, unknown }
//    datasets          v5: one row per dataset on the district's pages
//                      (src/lib/freshness.ts) — status current / late /
//                      unknown / not_collected / reference
//
"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiQuery } from "@/lib/api-client";
import { freshnessUrl } from "@/lib/page-queries";
import { rejudged, type DatasetFreshness } from "@/lib/freshness";
import { useClientNow } from "./useClientNow";

export type { DatasetFreshness, DatasetStatus } from "@/lib/freshness";

/** Traffic-light status as computed by the API. */
export type FreshnessStatus = "green" | "amber" | "red" | "unknown";

/** Keys the API reports on. */
export type FreshnessKey = "weather" | "crops" | "dam" | "news" | "alerts" | "aiInsights";

/** Normalised per-module freshness. */
export interface ModuleFreshness {
  /** ISO timestamp of the newest row, or null when there is no data. */
  asOf: string | null;
  status: FreshnessStatus;
  /** Human age from the API, e.g. "12 min ago" or "no data". */
  age: string | null;
  /** Only for alerts: number of active alerts right now. */
  activeCount?: number;
}

/** Raw shape returned by GET /api/data/freshness?district=<slug>. */
export interface FreshnessResponse {
  district: string;
  districtSlug: string;
  checkedAt: string;
  modules: {
    weather: { status: FreshnessStatus; age: string; lastUpdated: string | null };
    crops: { status: FreshnessStatus; age: string; lastUpdated: string | null; dataDate: string | null };
    dam: { status: FreshnessStatus; age: string; lastUpdated: string | null };
    news: { status: FreshnessStatus; age: string; lastUpdated: string | null };
    alerts: { activeCount: number; status: "ok" };
    aiInsights: { status: FreshnessStatus; age: string; lastUpdated: string | null };
  };
  summary: { green: number; amber: number; red: number; unknown: number };
  /** v5 — absent from a cached pre-v5 response. */
  datasets?: DatasetFreshness[];
}

export interface FreshnessResult {
  /** Per-module freshness, keyed by FreshnessKey. Empty until loaded. */
  modules: Partial<Record<FreshnessKey, ModuleFreshness>>;
  summary: FreshnessResponse["summary"] | null;
  /** When the API computed these numbers. */
  checkedAt: string | null;
  loading: boolean;
  error: string | null;
  /**
   * Freshness for a sidebar module slug (e.g. "water" → dam data).
   * Returns null when the module has no freshness feed.
   */
  forModule: (slug: string) => ModuleFreshness | null;
  /** v5: every dataset, in registry order (empty until loaded). */
  datasets: DatasetFreshness[];
  /** v5: the datasets a module page shows, main first. */
  datasetsFor: (slug: string) => DatasetFreshness[];
  /** v5: a module's main dataset, or null (meta pages, not loaded yet). */
  primary: (slug: string) => DatasetFreshness | null;
}

/**
 * Sidebar module slug → freshness key. Modules not listed here have no
 * live feed.
 */
export const MODULE_TO_FRESHNESS_KEY: Record<string, FreshnessKey> = {
  weather: "weather",
  crops: "crops",
  water: "dam",
  news: "news",
};

/** Turn the raw API payload into the flat ModuleFreshness map. */
export function normaliseFreshness(data: FreshnessResponse): Partial<Record<FreshnessKey, ModuleFreshness>> {
  const m = data.modules;
  const ts = (v: string | null | undefined) => (v ? new Date(v).toISOString() : null);
  return {
    weather: { asOf: ts(m.weather?.lastUpdated), status: m.weather?.status ?? "unknown", age: m.weather?.age ?? null },
    crops: { asOf: ts(m.crops?.lastUpdated), status: m.crops?.status ?? "unknown", age: m.crops?.age ?? null },
    dam: { asOf: ts(m.dam?.lastUpdated), status: m.dam?.status ?? "unknown", age: m.dam?.age ?? null },
    news: { asOf: ts(m.news?.lastUpdated), status: m.news?.status ?? "unknown", age: m.news?.age ?? null },
    // Alerts carry no timestamp; expose the count and leave the light unknown.
    alerts: { asOf: null, status: "unknown", age: null, activeCount: m.alerts?.activeCount ?? 0 },
    aiInsights: { asOf: ts(m.aiInsights?.lastUpdated), status: m.aiInsights?.status ?? "unknown", age: m.aiInsights?.age ?? null },
  };
}

const EMPTY_MODULES: Partial<Record<FreshnessKey, ModuleFreshness>> = {};
const EMPTY_DATASETS: DatasetFreshness[] = [];

/**
 * useFreshness(stateSlug, districtSlug)
 *
 * Returns { modules, summary, checkedAt, loading, error, forModule }.
 * One read per district, shared by every caller on the page.
 *
 * @example
 *   const fresh = useFreshness("karnataka", "mandya");
 *   const crops = fresh.forModule("crops");   // { asOf, status, age }
 */
export function useFreshness(stateSlug: string, districtSlug: string): FreshnessResult {
  const { data, error, isPending } = useQuery<FreshnessResponse>({
    ...apiQuery<FreshnessResponse>(freshnessUrl(districtSlug)),
    enabled: Boolean(stateSlug && districtSlug),
  });
  const now = useClientNow();
  const modules = useMemo(() => (data ? normaliseFreshness(data) : EMPTY_MODULES), [data]);
  const datasets = useMemo(() => {
    const rows = data?.datasets ?? EMPTY_DATASETS;
    return now ? rows.map((d) => rejudged(d, new Date(now))) : rows;
  }, [data, now]);

  return {
    modules,
    summary: data?.summary ?? null,
    checkedAt: data?.checkedAt ?? null,
    loading: isPending,
    error: error ? error.message : null,
    forModule: (slug: string) => {
      const k = MODULE_TO_FRESHNESS_KEY[slug];
      return k ? (modules[k] ?? null) : null;
    },
    datasets,
    datasetsFor: (slug: string) => datasets.filter((d) => d.module === slug),
    primary: (slug: string) => datasets.find((d) => d.module === slug && d.primary) ?? null,
  };
}
