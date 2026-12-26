/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Power-cut notices: where each one stands now, and how long it lasts.

/** One outage notice as /api/data/power returns it (the Prisma PowerOutage row). */
export interface Outage {
  id: string;
  area: string;
  type?: string | null;
  reason?: string | null;
  startTime: string;
  endTime?: string | null;
  duration?: string | null;
  source?: string | null;
  active?: boolean;
  createdAt?: string | null;
}

export type OutageStatus = "now" | "soon" | "over" | "unclear";

const HOUR = 3_600_000;
const ORDER: Record<OutageStatus, number> = { now: 0, soon: 1, unclear: 2, over: 3 };

/**
 * soon: the start is in the future. now: started, and either the end is in the
 * future or there is no end yet and it started less than a day ago. over: the
 * end has passed, or the notice was withdrawn. unclear: no end time, started
 * over a day ago. `now` 0 means the reader's clock is not known yet.
 */
export function statusOf(o: Outage, now: number): OutageStatus {
  if (!now) return "unclear";
  const start = Date.parse(o.startTime);
  const end = o.endTime ? Date.parse(o.endTime) : NaN;
  if (start > now) return "soon";
  if (!Number.isNaN(end)) return end > now ? "now" : "over";
  if (o.active === false) return "over";
  return now - start < 24 * HOUR ? "now" : "unclear";
}

/** Hours without power: from the start and end times, else from the notice's own text ("8 hours"). */
export function hoursOf(o: Outage): number | null {
  if (o.endTime) {
    const h = (Date.parse(o.endTime) - Date.parse(o.startTime)) / HOUR;
    if (Number.isFinite(h) && h > 0) return h;
  }
  const text = (o.duration ?? "").trim();
  const h = /^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i.exec(text);
  if (h) return Number(h[1]);
  const m = /^(\d+)\s*(?:min|mins|minutes)\b/i.exec(text);
  return m ? Number(m[1]) / 60 : null;
}

/** Planned / unplanned from the notice's own word, or null when it says something else. */
export function kindOf(o: Outage): "planned" | "unplanned" | null {
  const k = (o.type ?? "").toLowerCase();
  if (/unplanned|unscheduled|emergency|breakdown/.test(k)) return "unplanned";
  if (/planned|scheduled|maintenance/.test(k)) return "planned";
  return null;
}

/** Notices with their status: on now first, then the next to come, then the latest of the others. */
export function sortOutages(outages: readonly Outage[], now: number): { o: Outage; status: OutageStatus }[] {
  return outages
    .map((o) => ({ o, status: statusOf(o, now) }))
    .sort(
      (a, b) =>
        ORDER[a.status] - ORDER[b.status] ||
        (a.status === "soon" ? a.o.startTime.localeCompare(b.o.startTime) : b.o.startTime.localeCompare(a.o.startTime)),
    );
}
