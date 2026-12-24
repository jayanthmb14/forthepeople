/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Finding a taluk (mandal, tehsil…) or a topic by name, for the header's
// place switcher. Pure; tests/place-search.test.ts. Only taluks that have a
// page: those of a live district whose list has been checked (shownSubUnits).
import { INDIA_STATES, shownSubUnits, type District, type State, type Taluk } from "@/lib/constants/districts";
import { compact, keyScore, normaliseSearch } from "@/components/home/district-search";
import { TOPIC_WORDS } from "./topic-words";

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

/** Is the query in the text? English words match from their start: "rti" is not in "certificates". */
export function holds(text: string, q: string): boolean {
  const x = normaliseSearch(text);
  return /[a-z0-9]/.test(q) ? ` ${x}`.includes(` ${q}`) : x.includes(q);
}

/**
 * Topics whose name holds the query, then those people know by that word
 * (topic-words.ts), then those whose one-line description does ("water" finds
 * Tap water, then Dams and rivers), then those that hold every word of it
 * somewhere. `words` gives a topic's texts in every language to look in:
 * [names, descriptions].
 */
export function searchTopics<T extends { slug: string }>(query: string, topics: readonly T[], words: (topic: T) => [string[], string[]]): T[] {
  const q = normaliseSearch(query);
  if (!q) return [];
  const rank = (topic: T) => {
    const [names, about] = words(topic);
    const everyday = TOPIC_WORDS[topic.slug] ?? [];
    const level = [names, everyday, about].findIndex((texts) => texts.some((x) => holds(x, q)));
    if (level >= 0) return level;
    const all = [...names, ...everyday, ...about];
    return q.split(" ").every((w) => all.some((x) => holds(x, w))) ? 3 : 4;
  };
  const ranked = topics.map((topic) => ({ topic, rank: rank(topic) }));
  return [0, 1, 2, 3].flatMap((n) => ranked.filter((x) => x.rank === n).map((x) => x.topic));
}

/**
 * "mandya crop price" or "schools in pune": the live district it names, and
 * what is left to look for. Null when no live district is named, or nothing
 * but its name was typed.
 */
export function placeAndTopic<D extends { active: boolean; keys: string[]; aliasKeys: string[] }>(query: string, districts: readonly D[]): { district: D; topic: string } | null {
  const q = normaliseSearch(query);
  for (const district of districts) {
    if (!district.active) continue;
    for (const key of [...district.keys, ...district.aliasKeys]) {
      if (!` ${q} `.includes(` ${key} `)) continue;
      const topic = ` ${q} `.replace(` ${key} `, " ").trim().replace(/^(in|of) | (in|of)$/g, "");
      if (topic) return { district, topic };
    }
  }
  return null;
}
