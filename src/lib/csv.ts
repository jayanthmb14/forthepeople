/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Every CSV download of the site. toCsv() is pure: tests/csv.test.ts.

/** Excel reads a file as UTF-8 (Hindi, Kannada, ₹) only when it starts with this. */
const BOM = "\uFEFF";

/**
 * One cell. Text is quoted when it needs to be. Text that a spreadsheet would
 * run as a formula (a headline or tender title that starts with "=") gets a
 * leading apostrophe; numbers such as -4.5 stay numbers.
 */
function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+(\.\d+)?%?$/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rows as CSV text; the first row's keys are the column names. */
export function toCsv<T extends Record<string, unknown>>(rows: readonly T[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  return [headers.map(cell).join(","), ...rows.map((row) => headers.map((h) => cell(row[h])).join(","))].join("\r\n");
}

/** Download rows as a CSV file, such as "mandya-crops.csv". Nothing happens without rows. */
export function downloadCSV<T extends Record<string, unknown>>(rows: readonly T[], filename: string): void {
  if (rows.length === 0) return;
  const url = URL.createObjectURL(new Blob([BOM + toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Format today's date as YYYY-MM-DD */
export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
