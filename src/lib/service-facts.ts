/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The time and fee of a certificate guide are stored in English. The plain
 * ones ("15-30 days", "Free") are said in the reader's language; anything
 * with a condition in it stays as the office wrote it.
 */

/** "15-30 days" → { key: "days", range: "15-30" }; null for any other text. */
export function plainFact(text: string | null | undefined): { key: "days" | "day" | "daysPlus" | "free" | "varies"; range: string } | null {
  const s = (text ?? "").trim();
  if (/^free$/i.test(s)) return { key: "free", range: "" };
  if (/^varies$/i.test(s)) return { key: "varies", range: "" };
  const m = /^(\d+)(?:\s*[-–]\s*(\d+)|(\+))?\s+days?$/i.exec(s);
  if (!m) return null;
  if (m[3]) return { key: "daysPlus", range: m[1] };
  if (m[2]) return { key: "days", range: `${m[1]}-${m[2]}` };
  return { key: m[1] === "1" ? "day" : "days", range: m[1] };
}
