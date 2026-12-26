/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Holidays 2027 — the days the state's offices are closed, from the state's
// own notification. Where we could open no official copy (Uttar Pradesh,
// Telangana) the central government's list stands in, and the page says so.
import { factRows, factSource } from "@/lib/facts";
import { longWeekends, toHolidays } from "./holidays";
import HolidaysView from "./HolidaysView";

const ID = "public-holidays-2027";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const own = factRows(ID, "state", state, "holiday");
  const rows = own.length > 0 ? own : factRows(ID, "india", "india", "holiday");
  const holidays = toHolidays(rows);
  // The notification this list was read from, not the name of the whole set.
  const source = { ...factSource(ID, rows[0]), name: rows[0].ref ?? factSource(ID).name };
  return <HolidaysView locale={locale} state={state} district={district} central={own.length === 0} holidays={holidays} long={longWeekends(holidays)} source={source} />;
}
