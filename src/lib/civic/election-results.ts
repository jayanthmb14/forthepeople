/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Counting over election results. Pure, tested in tests/election-results.test.ts.

/** "ASSEMBLY" / "Assembly" → "assembly"; "LOK_SABHA" / "Lok Sabha" / "LokSabha" → "loksabha". */
export function typeKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z]/g, "");
}

/** Seats won by each party in the newest election that filled two or more seats here. */
export function seatsByParty(results: readonly { electionType: string; year: number; winnerParty: string }[]): { type: string; year: number; parties: { party: string; n: number }[] } | null {
  const groups = new Map<string, { type: string; year: number; count: number; by: Map<string, number> }>();
  for (const r of results) {
    const k = `${typeKey(r.electionType)}|${r.year}`;
    const g = groups.get(k) ?? { type: r.electionType, year: r.year, count: 0, by: new Map<string, number>() };
    g.count += 1;
    g.by.set(r.winnerParty, (g.by.get(r.winnerParty) ?? 0) + 1);
    groups.set(k, g);
  }
  const pick = [...groups.values()].filter((g) => g.count >= 2).sort((a, b) => b.year - a.year || b.count - a.count)[0];
  if (!pick) return null;
  return { type: pick.type, year: pick.year, parties: [...pick.by].map(([party, n]) => ({ party, n })).sort((a, b) => b.n - a.n) };
}
