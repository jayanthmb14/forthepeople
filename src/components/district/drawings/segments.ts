/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A line over time stops where there are no readings: drawn across the gap it
// would look like measured values (tests/time-lines.test.ts).

/** Readings further apart than this are not joined. */
export const MAX_GAP_DAYS = 4;

type Point = { at: number };

/**
 * Splits one series into runs of close readings. Run n of "d0" is stored
 * under "d0#n", so each run is drawn as its own line.
 */
export function splitAtGaps(data: readonly Point[], keys: readonly string[], maxGapDays = MAX_GAP_DAYS): { data: Point[]; runs: { key: string; of: string; points: number }[] } {
  const out = data.map((p) => ({ at: p.at }) as Point & Record<string, number>);
  const runs: { key: string; of: string; points: number }[] = [];
  for (const of of keys) {
    let last: number | null = null;
    let run: { key: string; of: string; points: number } | null = null;
    data.forEach((p, i) => {
      const v = (p as unknown as Record<string, unknown>)[of];
      if (typeof v !== "number") return;
      if (!run || last === null || p.at - last > maxGapDays * 86_400_000) {
        run = { key: `${of}#${runs.filter((r) => r.of === of).length}`, of, points: 0 };
        runs.push(run);
      }
      out[i][run.key] = v;
      run.points += 1;
      last = p.at;
    });
  }
  return { data: out, runs };
}
