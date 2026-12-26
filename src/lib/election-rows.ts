/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One list of elections for the Elections page. Two records describe the same
// elections: the checked "due by" list (src/lib/next-elections.ts: why and by
// when, with sources) and the calendar rows in the database (polling dates,
// seats, last held). They are paired here so each election appears once.
// Pure, tested in tests/election-rows.test.ts.

import { nextElectionsFor, type NextElectionItem, type NextElectionLevel } from "@/lib/next-elections";

/** The calendar fields the pairing reads. */
export interface CalendarElection {
  id: string;
  type: string;
  district: string | null;
  pollingDate: string | null;
  nextExpected: string | null;
}

export interface ElectionRow<E extends CalendarElection> {
  key: string;
  item: NextElectionItem | null;
  event: E | null;
  /** When it is due, for ordering: the polling day, else the end of the due month or year, else the expected month. Null when no date is known. */
  at: number | null;
}

const LEVEL_OF_TYPE: Record<string, NextElectionLevel> = {
  LOK_SABHA: "lokSabha",
  STATE_ASSEMBLY: "assembly",
};

const ms = (iso: string | null | undefined): number | null => {
  const n = iso ? new Date(iso).getTime() : NaN;
  return Number.isFinite(n) ? n : null;
};

/** The last moment of the due month (or year). */
function dueEnd(item: NextElectionItem | null): number | null {
  if (!item?.due) return null;
  const { year, month } = item.due;
  return Date.UTC(year, month ?? 12, 1) - 1;
}

/** Every election once: soonest first, then those with no date, then those already held. */
export function electionRows<E extends CalendarElection>(items: readonly NextElectionItem[], events: readonly E[], nowMs: number): ElectionRow<E>[] {
  const left = [...events];
  const rows: ElectionRow<E>[] = items.map((item) => {
    const i = left.findIndex((e) => LEVEL_OF_TYPE[e.type] === item.level);
    const event = i >= 0 ? left.splice(i, 1)[0] : null;
    return { key: item.id, item, event, at: ms(event?.pollingDate) ?? dueEnd(item) ?? ms(event?.nextExpected) };
  });
  for (const e of left) rows.push({ key: e.id, item: null, event: e, at: ms(e.pollingDate) ?? ms(e.nextExpected) });
  const today = nowMs - 86_400_000;
  const group = (r: ElectionRow<E>) => (r.at === null ? 1 : r.at >= today ? 0 : 2);
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => group(a.r) - group(b.r) || (a.r.at ?? 0) - (b.r.at ?? 0) || a.i - b.i)
    .map((x) => x.r);
}

/** The first row whose date is still ahead, or null. */
export function nextDated<E extends CalendarElection>(rows: readonly ElectionRow<E>[], nowMs: number): ElectionRow<E> | null {
  return rows.find((r) => r.at !== null && r.at >= nowMs - 86_400_000) ?? null;
}

/**
 * The elections of a district's voters and the next one with a date: the one
 * rule behind the overview's figure, the Leaders page and the Elections page.
 */
export function districtElections<E extends CalendarElection>(state: string, district: string, events: readonly E[], nowMs: number): { rows: ElectionRow<E>[]; next: ElectionRow<E> | null } {
  const rows = electionRows(nextElectionsFor(state, district), events.filter((e) => !e.district || e.district === district), nowMs);
  return { rows, next: nextDated(rows, nowMs) };
}

/** Which body a row elects; a calendar row we do not know is a local one. */
export const levelOf = (row: ElectionRow<CalendarElection>): NextElectionLevel => row.item?.level ?? LEVEL_OF_TYPE[row.event?.type ?? ""] ?? "urban";
