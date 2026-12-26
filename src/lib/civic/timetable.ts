/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Bus and train rows as stored: which days a train runs, which times are real.

/** Day codes as stored in TrainSchedule.daysOfWeek, Monday first. */
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/** The days a train runs, 0 = Monday. Accepts "Mon", "Monday" and "Daily". */
export function runningDays(daysOfWeek: readonly string[]): number[] {
  const given = daysOfWeek.map((d) => d.trim().toLowerCase());
  return DAYS.map((_, i) => i).filter((i) => given.some((d) => d === "daily" || d.slice(0, 3) === DAYS[i]));
}

/** A stored time, or null for the "--" that stands for "not given" (a train that starts here has no arrival). */
export function givenTime(time: string | null | undefined): string | null {
  return time && /\d/.test(time) ? time.trim() : null;
}

/** "30 min" / "Every 30 min" / "6 hours" as a number and a unit; null when it is worded another way. */
export function amountOf(text: string): { n: number; unit: "min" | "h" } | null {
  const m = /^(?:every\s+)?(\d+(?:\.\d+)?)\s*(min|mins|minutes|h|hr|hrs|hour|hours)\.?$/i.exec(text.trim());
  return m ? { n: Number(m[1]), unit: /^m/i.test(m[2]) ? "min" : "h" } : null;
}
