/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Finding a taluk (mandal, tehsil…) or a topic by name, for the header's
// place switcher. Pure; tests/place-search.test.ts. Only taluks that have a
// page: those of a live district whose list has been checked (shownSubUnits).
import { INDIA_STATES, shownSubUnits, type District, type State, type Taluk } from "@/lib/constants/districts";
import { compact, keyScore, normaliseSearch } from "@/components/home/district-search";

export interface TalukMatch {
  taluk: Taluk;
  district: District;
  state: State;
}

export function searchTaluks(query: string, limit = 6): TalukMatch[] {
  const q = normaliseSearch(query);
  if (!q) return [];
  const qc = compact(q);
  const found: (TalukMatch & { score: number })[] = [];
  for (const state of INDIA_STATES) {
    for (const district of state.districts) {
      if (!district.active) continue;
      for (const taluk of shownSubUnits(state.slug, district).taluks) {
        const score = Math.max(...[taluk.name, taluk.nameLocal].filter(Boolean).map((x) => keyScore(normaliseSearch(x), q, qc)));
        if (score > 0) found.push({ taluk, district, state, score });
      }
    }
  }
  return found
    .sort((a, b) => b.score - a.score || a.taluk.name.localeCompare(b.taluk.name))
    .slice(0, limit)
    .map(({ taluk, district, state }) => ({ taluk, district, state }));
}

/**
 * Topics whose name holds the query, then those whose one-line description
 * does ("water" finds Tap water, then Dams and rivers). `words` gives a
 * topic's texts in every language to look in: [names, descriptions].
 */
export function searchTopics<T extends { slug: string }>(query: string, topics: readonly T[], words: (topic: T) => [string[], string[]]): T[] {
  const q = normaliseSearch(query);
  if (!q) return [];
  const has = (texts: string[]) => texts.some((x) => normaliseSearch(x).includes(q));
  const byName = topics.filter((x) => has(words(x)[0]));
  return [...byName, ...topics.filter((x) => !byName.includes(x) && has(words(x)[1]))];
}
