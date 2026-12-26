/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Small helpers shared by the "Know your district" pages (news, exams,
// famous people, map, population, contributors):
//   useNow           the clock a page counts with (src/hooks/useClientNow.ts)
//   withScheme       make sure a stored URL has https:// before linking
//   cleanText        tidy HTML entities that news feeds leave in text
"use client";

export { useClientNow as useNow } from "@/hooks/useClientNow";

/** Make sure a stored URL has a scheme before we link to it. */
export function withScheme(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/** News feeds sometimes leave HTML entities in text; tidy them up. */
export function cleanText(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
