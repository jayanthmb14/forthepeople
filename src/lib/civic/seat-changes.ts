/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Seats that changed hands after the general election the Elections page
// shows: a by-election, or a seat that is empty. ElectionResult holds only
// general elections, so without this line a former member would look like
// today's. Checked by hand against ECI's by-election notices of 2024 to 2026
// and the reports named here; update it together with the Leader rows.
// Tested in tests/election-results.test.ts.
import { typeKey } from "./election-results";

/** The day this list was last checked. */
export const SEAT_CHANGES_CHECKED = "2026-12-25";

export interface SeatChange {
  district: string;
  type: "assembly" | "loksabha";
  /** The general election whose result has been overtaken. */
  year: number;
  constituency: string;
  kind: "byElection" | "died" | "disqualified";
  /** The new member, or the member who left. */
  name: string;
  /** The new member's party. */
  party?: string;
  /** Day of the result, or since when the seat is empty; "YYYY-MM" when only the month is certain. */
  date: string;
  /** Who reported it. */
  source: string;
}

export const SEAT_CHANGES: readonly SeatChange[] = [
  { district: "hyderabad", type: "assembly", year: 2023, constituency: "Jubilee Hills", kind: "byElection", name: "V. Naveen Yadav", party: "INC", date: "2025-11-14", source: "Deccan Herald, Siasat" },
  { district: "hyderabad", type: "assembly", year: 2023, constituency: "Secunderabad Cantt", kind: "byElection", name: "Sri Ganesh", party: "INC", date: "2024-06-04", source: "Telangana Today, The News Minute" },
  { district: "hyderabad", type: "assembly", year: 2023, constituency: "Khairatabad", kind: "disqualified", name: "Danam Nagender", date: "2026-09-18", source: "Telangana Today, Siasat" },
  { district: "lucknow", type: "assembly", year: 2022, constituency: "Lucknow East", kind: "byElection", name: "O.P. Srivastava", party: "BJP", date: "2024-06", source: "Oneindia" },
  { district: "pune", type: "assembly", year: 2024, constituency: "Baramati", kind: "byElection", name: "Sunetra Pawar", party: "NCP", date: "2026-05-04", source: "Deccan Herald, ThePrint" },
  { district: "chennai", type: "assembly", year: 2026, constituency: "Kolathur", kind: "died", name: "V.S. Babu", date: "2026-11-19", source: "The News Minute, DT Next" },
];

/** What happened to this seat after the result in the row, if anything. */
export function seatChange(district: string, r: { electionType: string; year: number; constituency: string }): SeatChange | null {
  return SEAT_CHANGES.find((c) => c.district === district && c.type === typeKey(r.electionType) && c.year === r.year && c.constituency === r.constituency) ?? null;
}
