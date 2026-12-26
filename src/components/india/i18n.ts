/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The names of India topics and groups in the reader's language: page_india
 * "mod.<slug>", "group.<slug>" and "subGroup.<KEY>", with the registry's
 * English as the fallback for a topic that has no translation yet.
 */

/** Namespace for the text the India pages share. */
export const INDIA_NS = "page_india";

/** The part of a next-intl translator these helpers need. */
export interface Tr {
  (key: string, values?: Record<string, string | number | Date>): string;
  has(key: string): boolean;
}

/** @param t translator for the "page_india" namespace */
export function indiaNames(t: Tr) {
  const pick = (key: string, fallback: string) => (t.has(key) ? t(key) : fallback);
  return {
    topic: (m: { slug: string; title: string }) => pick(`mod.${m.slug}`, m.title),
    group: (g: { slug: string; title: string }) => pick(`group.${g.slug}`, g.title),
    subGroup: (g: string) => pick(`subGroup.${g}`, g.charAt(0) + g.slice(1).toLowerCase()),
  };
}
