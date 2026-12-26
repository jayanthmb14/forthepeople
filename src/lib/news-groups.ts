/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One event, one row: on the news page the stories that several papers wrote
// about the same event stand as one ("2 papers wrote about this"), with the
// others in its sheet. The feed itself keeps them (src/lib/news-dedupe.ts
// only drops reworded copies): here nothing is dropped, only put together,
// so the words are compared a little more loosely ("takes over" and "take
// over", "M.B. Patil" and "MB Patil"). Pure, tested in tests/news-groups.test.ts.

import { headlineTokens, sameStory } from "@/lib/news-dedupe";

const WINDOW_MS = 48 * 60 * 60 * 1000;

/** Words that many unrelated stories of one district share. */
const COMMON = ["karnataka", "maharashtra", "uttar", "pradesh", "tamil", "nadu", "telangana", "delhi", "cm", "minister", "chief", "police", "live", "update", "updat", "bjp", "congress", "man", "woman"];

/** Words that count, but do not make two stories one event on their own ("Calcutta HC", "Bengal govt"). */
const GENERIC = new Set(["govt", "hc", "sc", "court", "order", "centr", "bengal", "calcutta", "bombay", "madra", "allahabad"]);

function sameEvent(a: Set<string>, b: Set<string>): boolean {
  return sameStory(a, b) && [...a].filter((w) => b.has(w) && !GENERIC.has(w)).length >= 2;
}

/** The words that say what a story is about, with their endings off. */
export function eventWords(headline: string, drop: string[] = []): Set<string> {
  const plain = headline
    .replace(/\b([A-Za-z])\.\s?(?=[A-Za-z]\b\.?)/g, "$1") // "M.B. Patil", "M. B. Patil" → "MB Patil"
    .replace(/\bhigh court\b/gi, "hc")
    .replace(/\bgovernment\b/gi, "govt")
    // One paper's "die after eating" is the other's "die of food poisoning".
    .replace(/\bfood poisoning\b/gi, "eating")
    .replace(/(\p{L})-(\p{L})/gu, "$1 $2");
  const words = [...headlineTokens(plain, [...drop, ...COMMON])].map((w) => (w.length > 5 ? w.replace(/(ing|ed)$/, "") : w)).map((w) => (w.length > 3 ? w.replace(/e$/, "") : w));
  return new Set(words);
}

/** The newest story of an event, and the other papers' stories about it (newest first). */
export interface NewsEvent<T> {
  lead: T;
  others: T[];
}

/** Rows (newest first) put together by event; the order of the newest story of each is kept. */
export function groupByEvent<T extends { headline: string; publishedAt: string }>(rows: readonly T[], drop: string[] = []): NewsEvent<T>[] {
  const events: { lead: T; others: T[]; words: Set<string>; at: number }[] = [];
  for (const row of rows) {
    const words = eventWords(row.headline, drop);
    const at = new Date(row.publishedAt).getTime();
    const same = events.find((e) => Math.abs(e.at - at) <= WINDOW_MS && sameEvent(e.words, words));
    if (same) same.others.push(row);
    else events.push({ lead: row, others: [], words, at });
  }
  return events.map(({ lead, others }) => ({ lead, others }));
}
