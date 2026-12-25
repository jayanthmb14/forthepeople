/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  Crop prices — pure helpers shared by the crops page and its sheet
// ═══════════════════════════════════════════════════════════════════════
//  The API sends at most 100 AGMARKNET rows per district, newest date
//  first (the collector keeps only the newest 100). Everything here works
//  on those rows only: nothing is estimated or filled in.

import type { CropPrice } from "@/hooks/useRealtimeData";

/** Commodity names sometimes differ only by case/spaces between mandis. */
export function commodityKey(name: string): string {
  return name.trim().toLowerCase();
}

/** Calendar day of a row ("2026-09-26"). */
export function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

/** Whole days from day `a` to day `b` (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(dayOf(b)) - Date.parse(dayOf(a))) / 86_400_000);
}

/** What most kitchens buy, then what most farmers sell: shown first, in this order. */
const EVERYDAY = ["Onion", "Tomato", "Potato", "Rice", "Paddy", "Ragi", "Wheat", "Gur"];

/** A crop's place among the everyday ones ("Paddy (Common)" is Paddy), -1 for the others. */
export function everydayRank(commodity: string): number {
  return EVERYDAY.findIndex((c) => commodity === c || commodity.startsWith(`${c} (`));
}

/** The everyday crops first, the rest in the order they came. */
export function everydayFirst<T extends { commodity: string }>(rows: readonly T[]): T[] {
  const known = rows.filter((r) => everydayRank(r.commodity) >= 0).sort((a, b) => everydayRank(a.commodity) - everydayRank(b.commodity));
  return [...known, ...rows.filter((r) => everydayRank(r.commodity) < 0)];
}

/** Newest row per commodity, in the API order (newest day first, then name). */
export function latestPerCrop(prices: CropPrice[]): CropPrice[] {
  const seen = new Map<string, CropPrice>();
  for (const p of prices) {
    const k = commodityKey(p.commodity);
    if (!seen.has(k)) seen.set(k, p);
  }
  return Array.from(seen.values());
}

/** Prices older than this many days say nothing about which way prices are moving now. */
export const MOVES_MAX_AGE_DAYS = 7;

/**
 * The newest market day on its own, and every crop whose last price is
 * from an earlier day. Mandya's list once put 24 Oct and 1 Apr prices under
 * one "latest" heading (Dec 2026 audit).
 */
export function byMarketDay(latest: CropPrice[]): { day: string | null; onDay: CropPrice[]; earlier: CropPrice[] } {
  const day = latest.reduce<string | null>((best, p) => (!best || dayOf(p.date) > best ? dayOf(p.date) : best), null);
  return {
    day,
    onDay: latest.filter((p) => dayOf(p.date) === day),
    earlier: latest.filter((p) => dayOf(p.date) !== day).sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/** Rows for one commodity (newest first). */
export function rowsOf(prices: CropPrice[], key: string): CropPrice[] {
  return prices.filter((p) => commodityKey(p.commodity) === key);
}

/** The newest row for this commodity at each mandi, newest first. */
export function latestPerMarket(prices: CropPrice[], key: string): CropPrice[] {
  const seen = new Map<string, CropPrice>();
  for (const p of rowsOf(prices, key)) if (!seen.has(p.market)) seen.set(p.market, p);
  return Array.from(seen.values());
}

/** Variety names sometimes differ only by case/spaces; a missing variety is "". */
function varietyKey(v: string | null | undefined): string {
  return (v ?? "").trim().toLowerCase();
}

/** Same commodity, same mandi and same variety (a price comparison must compare like with like). */
function sameLot(a: CropPrice, b: CropPrice): boolean {
  return commodityKey(a.commodity) === commodityKey(b.commodity) && a.market === b.market && varietyKey(a.variety) === varietyKey(b.variety);
}

/**
 * Most days back that still count as "the market day before": a weekend
 * plus a holiday. Sept 2026 audit: with no limit, Mumbai's green peas
 * were compared with a price from two months earlier (the collector was
 * down) and called "down 56.5% since the last market day".
 */
export const MAX_PREVIOUS_DAY_GAP = 4;

/**
 * The same commodity and variety at the same mandi on the market day
 * before `row`, at most MAX_PREVIOUS_DAY_GAP days earlier. Undefined when
 * there is none (then nothing is compared).
 */
export function previousDay(prices: CropPrice[], row: CropPrice): CropPrice | undefined {
  return prices.find((x) => {
    if (!sameLot(x, row)) return false;
    const back = daysBetween(x.date, row.date);
    return back >= 1 && back <= MAX_PREVIOUS_DAY_GAP;
  });
}

/**
 * The same commodity and variety at the same mandi about a week before
 * `row`: the row closest to 7 days earlier, between 5 and 10 days
 * earlier. Undefined when the mandi has no price in that window.
 */
export function weekBefore(prices: CropPrice[], row: CropPrice): CropPrice | undefined {
  let best: CropPrice | undefined;
  let bestGap = Infinity;
  for (const x of prices) {
    if (!sameLot(x, row)) continue;
    const back = daysBetween(x.date, row.date);
    if (back < 5 || back > 10) continue;
    const gap = Math.abs(back - 7);
    if (gap < bestGap) {
      best = x;
      bestGap = gap;
    }
  }
  return best;
}

/**
 * One row per day for a commodity, oldest → newest, for a trend line.
 * Prefers the mandi of `row` so the line compares like with like; when
 * that mandi has fewer than two days it falls back to all mandis.
 */
export function dailySeries(prices: CropPrice[], row: CropPrice): { rows: CropPrice[]; oneMarket: boolean } {
  const key = commodityKey(row.commodity);
  const onePerDay = (list: CropPrice[]) => {
    const byDay = new Map<string, CropPrice>();
    for (const p of list) if (!byDay.has(dayOf(p.date))) byDay.set(dayOf(p.date), p);
    return Array.from(byDay.values()).reverse();
  };
  const all = rowsOf(prices, key);
  const same = onePerDay(all.filter((p) => p.market === row.market));
  if (same.length > 1) return { rows: same, oneMarket: true };
  const mixed = onePerDay(all);
  return { rows: mixed, oneMarket: mixed.every((p) => p.market === row.market) };
}
