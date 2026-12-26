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

/** A fee up to this long is shown whole on a card. */
const FEE_MAX = 60;

/**
 * The first line of a fee, for a card: "About 7.6% of the property's value"
 * out of "About 7.6% of the property's value: 5% stamp duty, …". `more` is
 * true when other amounts follow, so the card can say so. The whole text
 * stays in the guide. null when there is no short beginning.
 */
export function shortFee(text: string | null | undefined): { text: string; more: boolean } | null {
  const s = (text ?? "").trim();
  if (!s) return null;
  if (s.length <= FEE_MAX) return { text: s, more: false };
  // The total or the rule comes before a colon or a dash; after the other marks come more amounts.
  for (const [mark, more] of [[/:\s/, false], [/\s[—–]\s/, false], [/;\s/, true], [/,\s/, true], [/\s\+\s/, true]] as const) {
    const head = s.split(mark)[0].trim();
    if (head.length < s.length && head.length >= 4 && head.length <= FEE_MAX && (more ? /\d/.test(head) : true)) return { text: head, more };
  }
  return null;
}
