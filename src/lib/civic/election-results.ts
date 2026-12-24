/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Election results as the Elections page shows them. Pure, tested in
// tests/election-results.test.ts.

export interface ResultRow {
  electionType: string;
  year: number;
  constituency: string;
  winnerParty: string;
  votesPolled?: number | null;
  totalVoters?: number | null;
  source: string;
}

/** "ASSEMBLY" / "Assembly" → "assembly"; "LOK_SABHA" / "Lok Sabha" / "LokSabha" → "loksabha". */
export function typeKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z]/g, "");
}

export interface ElectionGroup<T> {
  /** typeKey of the election. */
  key: string;
  type: string;
  year: number;
  rows: T[];
  /** Seats by party, most seats first. */
  parties: { party: string; n: number }[];
  /** Voters who voted, in percent, over all the seats together; null when a seat has no count. */
  turnout: number | null;
}

/**
 * One group per kind of election, always the newest of its kind (an older
 * election is not mixed in), the one with the most seats first.
 */
export function electionGroups<T extends ResultRow>(results: readonly T[]): ElectionGroup<T>[] {
  return [...new Set(results.map((r) => typeKey(r.electionType)))]
    .map((key) => {
      const all = results.filter((r) => typeKey(r.electionType) === key);
      const year = Math.max(...all.map((r) => r.year));
      const rows = all.filter((r) => r.year === year);
      const by = new Map<string, number>();
      for (const r of rows) by.set(r.winnerParty, (by.get(r.winnerParty) ?? 0) + 1);
      const counted = rows.every((r) => r.votesPolled && r.totalVoters);
      const sum = (pick: (r: T) => number | null | undefined) => rows.reduce((s, r) => s + (pick(r) ?? 0), 0);
      return {
        key,
        type: rows[0].electionType,
        year,
        rows,
        parties: [...by].map(([party, n]) => ({ party, n })).sort((a, b) => b.n - a.n),
        turnout: counted ? (100 * sum((r) => r.votesPolled)) / sum((r) => r.totalVoters) : null,
      };
    })
    .sort((a, b) => b.rows.length - a.rows.length || b.year - a.year);
}

/** "Mandya — covers K.R. Nagar" → the seat, and the parts of this district that vote in it. */
export function seatName(constituency: string): { name: string; covers: string | null } {
  const [name, covers] = constituency.split(/\s+— covers\s+/);
  return { name, covers: covers ?? null };
}

/** "Name of the report (https://…), read 25 Dec 2026" → its parts; any other text is the label. */
export function resultSource(source: string): { label: string; href: string | null; read: string | null } {
  const m = /^(.+?) \((https:\/\/[^\s)]+)\)(?:, read (\d{1,2} \w{3} \d{4}))?$/.exec(source);
  return m ? { label: m[1], href: m[2], read: m[3] ?? null } : { label: source, href: null, read: null };
}
