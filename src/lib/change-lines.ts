/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The update log as lines. One line is every change of one kind, to one
// page, from one source, on one day (India): 288 weather readings are one
// line, not 288.

export interface ChangeRow {
  id: string;
  source: string;
  action: string;
  moduleName: string | null;
  description: string | null;
  recordCount: number | null;
  tableName: string;
  timestamp: string;
}

export interface ChangeLine {
  key: string;
  /** Calendar day in India, "YYYY-MM-DD". */
  day: string;
  moduleName: string | null;
  action: string;
  source: string;
  records: number;
  newest: string;
  oldest: string;
  rows: ChangeRow[];
}

const istDay = (ts: string) => new Date(ts).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Rows arrive newest first; so do the lines. */
export function changeLines(rows: readonly ChangeRow[]): ChangeLine[] {
  const lines = new Map<string, ChangeLine>();
  for (const r of rows) {
    const day = istDay(r.timestamp);
    const key = `${day}|${r.moduleName ?? ""}|${r.action}|${r.source}`;
    let line = lines.get(key);
    if (!line) {
      line = { key, day, moduleName: r.moduleName, action: r.action, source: r.source, records: 0, newest: r.timestamp, oldest: r.timestamp, rows: [] };
      lines.set(key, line);
    }
    line.records += r.recordCount && r.recordCount > 0 ? r.recordCount : 1;
    line.oldest = r.timestamp;
    line.rows.push(r);
  }
  return [...lines.values()].sort((a, b) => b.day.localeCompare(a.day));
}

/** Lines under their day, in order. */
export function byDay(lines: readonly ChangeLine[]): Array<{ day: string; lines: ChangeLine[] }> {
  const out: Array<{ day: string; lines: ChangeLine[] }> = [];
  for (const l of lines) {
    const last = out[out.length - 1];
    if (last?.day === l.day) last.lines.push(l);
    else out.push({ day: l.day, lines: [l] });
  }
  return out;
}
