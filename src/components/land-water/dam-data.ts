/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  Dam readings — pure helpers shared by the water page and its sheet
// ═══════════════════════════════════════════════════════════════════════
//  Sept 2026 audit:
//   - One dam, one name: KRS was "Krishna Raja Sagara (KRS)" in Mandya and
//     "KRS Dam (Krishnaraja Sagara)" in Mysuru (old per-district seed
//     spellings), so the river lookup missed it. Every known spelling now
//     maps to one canonical dam (CANONICAL_DAMS, src/scraper/lib/dams.ts).
//   - Per cent full: the Karnataka portal's PercentFull is a whole number
//     cut down (Kabini 56 for 11.048 of 19.516 TMC = 56.6 %), so the share
//     is worked out from the two TMC figures when both are published and
//     shown rounded: 57 %. One figure per dam, everywhere.

import type { DamReading } from "@/hooks/useRealtimeData";
import { canonicalDam } from "@/scraper/lib/dams";

/** The name (and the local one: Hindi for Hindi readers, else Kannada) to show for a reading: the canonical dam's, else the stored ones. */
export function shownDamName(d: Pick<DamReading, "damName" | "damNameLocal">, locale?: string): { damName: string; damNameLocal: string | null } {
  const c = canonicalDam(d.damName);
  return { damName: c?.name ?? d.damName, damNameLocal: (locale === "hi" ? c?.nameHi : null) ?? c?.nameLocal ?? d.damNameLocal ?? null };
}

/** True when two stored names are the same dam (any known spelling). */
export function sameDam(a: string, b: string): boolean {
  if (a === b) return true;
  const ca = canonicalDam(a);
  return ca !== null && ca === canonicalDam(b);
}

/**
 * How full the dam is, as one whole per cent: storage ÷ capacity when both
 * are published, else the portal's stored whole number. The page puts it on
 * every reading once (`storagePct`), so the summary, the tank, the card and
 * the chart cannot say 45% and 45.7% for the same dam.
 */
export function fillPct(d: Pick<DamReading, "storage" | "maxStorage" | "storagePct">): number {
  return Math.round(d.maxStorage > 0 && d.storage >= 0 ? (d.storage / d.maxStorage) * 100 : d.storagePct);
}

/** Filling / emptying / steady, from the latest inflow and outflow. */
export function flowState(d: Pick<DamReading, "inflow" | "outflow">): "filling" | "emptying" | "steady" {
  return d.inflow > d.outflow ? "filling" : d.inflow < d.outflow ? "emptying" : "steady";
}

/** 1 cubic foot is 28.3168 litres. */
const LITRES_PER_CUSEC = 28.3168;

/** A flow in litres every second, to two or three figures: the reading itself is a whole number of cusecs. */
export function litresPerSecond(cusecs: number): number {
  const litres = cusecs * LITRES_PER_CUSEC;
  const step = litres < 1000 ? 10 : 100;
  return Math.round(litres / step) * step;
}

/** The longer change and today's flow point different ways ("41% in October, 46% now, and losing water"): "up" or "down" since then, else null. */
export function turned(d: Pick<DamReading, "inflow" | "outflow" | "storagePct">, beforePct: number): "up" | "down" | null {
  const flow = flowState(d);
  if (d.storagePct > beforePct && flow === "emptying") return "up";
  if (d.storagePct < beforePct && flow === "filling") return "down";
  return null;
}

/** How full the dams are together: all stored water ÷ all capacity, in per cent; null without a capacity. */
export function together(dams: readonly Pick<DamReading, "storage" | "maxStorage">[]): number | null {
  const known = dams.filter((d) => d.maxStorage > 0);
  const capacity = known.reduce((s, d) => s + d.maxStorage, 0);
  return capacity > 0 ? (known.reduce((s, d) => s + d.storage, 0) / capacity) * 100 : null;
}

/** One point per day with each dam's per cent full: { day, d0, d1 … } in the order of `names`, oldest first. */
export type TrendPoint = { day: string } & { [dam: `d${number}`]: number };
export function damTrend(readings: readonly Pick<DamReading, "damName" | "storagePct" | "recordedAt">[], names: readonly string[]): TrendPoint[] {
  const days = new Map<string, TrendPoint>();
  for (const r of [...readings].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))) {
    const i = names.indexOf(r.damName);
    if (i < 0) continue;
    const day = r.recordedAt.slice(0, 10);
    const point: TrendPoint = days.get(day) ?? { day };
    point[`d${i}`] = r.storagePct; // the day's last reading wins
    days.set(day, point);
  }
  return [...days.values()];
}
