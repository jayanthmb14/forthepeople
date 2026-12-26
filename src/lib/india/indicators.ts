/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The one loader for every India page: IndiaIndicator, IndiaTimeSeries,
 * IndiaStateBreakdown, and the checked facts in the repository (fact-rows.ts). A failed query returns nothing, so a database hiccup
 * hides figures instead of breaking the page. What is shown is decided in
 * src/lib/india/topics.ts.
 */

import { cache } from "react";
import { prisma } from "@/lib/db";
import { indiaFactRows } from "./fact-rows";
import type { IndicatorRow, ModuleSeries, StateValue } from "./topics";

/** Every indicator row, grouped by topic slug, in display order. */
export const getAllIndicators = cache(async (): Promise<Record<string, IndicatorRow[]>> => {
  const out: Record<string, IndicatorRow[]> = {};
  for (const r of indiaFactRows()) (out[r.moduleSlug] ??= []).push(r);
  try {
    const rows = await prisma.indiaIndicator.findMany({
      orderBy: [{ displayOrder: "asc" }, { metricKey: "asc" }],
      take: 2000,
    });
    for (const r of rows) {
      (out[r.moduleSlug] ??= []).push({
        moduleSlug: r.moduleSlug,
        metricKey: r.metricKey,
        metricLabel: r.metricLabel,
        value: r.numericValue == null ? null : Number(r.numericValue),
        unit: r.unit,
        asOf: r.asOfDate.toISOString(),
        source: r.source,
        sourceUrl: r.sourceUrl,
        quality: r.dataQuality === "derived" || r.dataQuality === "estimated" ? r.dataQuality : "published",
        previousValue: r.previousValue == null ? null : Number(r.previousValue),
        previousAsOf: r.previousAsOfDate?.toISOString() ?? null,
      });
    }
  } catch {
    // The facts still stand.
  }
  return out;
});

/** The first metric of a topic counted at three or more dates, oldest first. */
export async function getSeries(moduleSlug: string): Promise<ModuleSeries | null> {
  try {
    const rows = await prisma.indiaTimeSeries.findMany({ where: { moduleSlug }, orderBy: { date: "asc" }, take: 500 });
    const by = new Map<string, ModuleSeries>();
    for (const r of rows) {
      const s = by.get(r.metricKey) ?? { metricKey: r.metricKey, unit: r.unit, source: "", sourceUrl: "", points: [] };
      s.points.push({ date: r.date.toISOString(), value: Number(r.value) });
      s.source = r.source;
      s.sourceUrl = r.sourceUrl;
      by.set(r.metricKey, s);
    }
    return [...by.values()].find((s) => s.points.length >= 3) ?? null;
  } catch {
    return null;
  }
}

/** One measure of a topic for three or more states, largest first. */
export async function getStates(moduleSlug: string): Promise<StateValue[]> {
  try {
    const rows = await prisma.indiaStateBreakdown.findMany({ where: { moduleSlug }, orderBy: { value: "desc" }, take: 200 });
    const by = new Map<string, StateValue[]>();
    for (const r of rows) {
      const list = by.get(r.metricKey) ?? [];
      list.push({
        stateSlug: r.stateSlug,
        stateName: r.stateName,
        value: Number(r.value),
        unit: r.unit,
        asOf: r.asOfDate.toISOString(),
        source: r.source,
        sourceUrl: r.sourceUrl,
      });
      by.set(r.metricKey, list);
    }
    return [...by.values()].find((l) => l.length >= 3) ?? [];
  } catch {
    return [];
  }
}
