/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Finding a state, a taluk (mandal, tehsil…) or a topic by name, for the
// header's place switcher and the home page's box. Pure; tests/place-search.test.ts. Only taluks that have a
// page: those of a live district whose list has been checked (shownSubUnits).
import { INDIA_STATES, shownSubUnits, type District, type State, type Taluk } from "@/lib/constants/districts";
import { compact, keyScore, normaliseSearch } from "@/components/home/district-search";
import { FILLER_WORDS, PRICE_WORDS, TOPIC_WORDS } from "./topic-words";

export interface TalukMatch {
  taluk: Taluk;
  district: District;
  state: State;
}

/** Other spellings of a taluk; the page always says the name in districts.ts. */
const TALUK_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "mandya/kr-pete": ["Krishnarajpet", "Krishnarajapete", "K R Pet"],
};

export function searchTaluks(query: string, limit = 6): TalukMatch[] {
  const q = normaliseSearch(query);
  if (!q) return [];
  const qc = compact(q);
  const found: (TalukMatch & { score: number })[] = [];
  for (const state of INDIA_STATES) {
    for (const district of state.districts) {
      if (!district.active) continue;
      for (const taluk of shownSubUnits(state.slug, district).taluks) {
        const score = Math.max(...[taluk.name, taluk.nameLocal, ...(TALUK_ALIASES[`${district.slug}/${taluk.slug}`] ?? [])].filter(Boolean).map((x) => keyScore(normaliseSearch(x), q, qc)));
        if (score > 0) found.push({ taluk, district, state, score });
      }
    }
  }
  return found
    .sort((a, b) => b.score - a.score || a.taluk.name.localeCompare(b.taluk.name))
    .slice(0, limit)
    .map(({ taluk, district, state }) => ({ taluk, district, state }));
}

/** Other names of a state; its page says the name of today. */
const STATE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  kerala: ["Keralam", "केरल", "केरलम", "ಕೇರಳ", "ಕೇರಳಂ"],
  odisha: ["Orissa"],
  uttarakhand: ["Uttaranchal"],
  puducherry: ["Pondicherry", "Pondy"],
  "jammu-kashmir": ["Jammu and Kashmir", "Kashmir", "J&K"],
  "andaman-nicobar": ["Andaman and Nicobar"],
  "dadra-nagar-haveli": ["Daman", "Diu", "Daman and Diu"],
};

/**
 * Every state and union territory has a page, with or without an open
 * district. Found by its name ("ker", "kashmir") or by a line that names it
 * ("capital of karnataka", "holidays in goa"). Best match first; the score is
 * that of keyScore, 1 for a name inside a longer line. `label` gives the name
 * in the page's language.
 */
export function searchStates(query: string, label: (slug: string, name: string) => string, limit = 6): { state: State; score: number }[] {
  const q = normaliseSearch(query);
  if (!q) return [];
  return INDIA_STATES.map((state) => {
    const keys = [state.name, state.nameLocal, label(state.slug, state.name), ...(STATE_ALIASES[state.slug] ?? [])].filter(Boolean).map(normaliseSearch);
    const named = Math.max(...keys.map((k) => keyScore(k, q, compact(q))));
    return { state, score: named >= 2 ? named : keys.some((k) => ` ${q} `.includes(` ${k} `)) ? 1 : 0 };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.state.name.localeCompare(b.state.name))
    .slice(0, limit);
}

/** "gold rate today", "petrol": asked on the prices page of all India. */
export function asksPrices(query: string): boolean {
  const kept = normaliseSearch(query).split(" ").filter((w) => w.length > 2 && !FILLER_WORDS.has(w));
  return kept.length > 0 && kept.every((w) => PRICE_WORDS.some((x) => holds(x, w)));
}

/** Is the query in the text? English words match from their start: "rti" is not in "certificates". */
export function holds(text: string, q: string): boolean {
  const x = normaliseSearch(text);
  return /[a-z0-9]/.test(q) ? ` ${x}`.includes(` ${q}`) : x.includes(q);
}

/** "potatoes" is looked up as "potato" too, "loans" as "loan". */
const singular = (w: string): string[] => (/^[a-z]{4,}s$/.test(w) ? [w, w.slice(0, -1), ...(w.endsWith("es") ? [w.slice(0, -2)] : [])] : [w]);

/**
 * Topics whose name holds the query, then those people know by that word
 * (topic-words.ts), then those whose one-line description does ("water" finds
 * Tap water, then Dams and rivers), then those that hold every word of it
 * somewhere. When the whole line finds nothing, the words around the thing are
 * left out ("hospital near me"), and at last one word of it is enough
 * ("cheap potato seller"). `words` gives a topic's texts in every language to
 * look in: [names, descriptions].
 */
export function searchTopics<T extends { slug: string }>(query: string, topics: readonly T[], words: (topic: T) => [string[], string[]]): T[] {
  const q = normaliseSearch(query);
  if (!q) return [];
  const texts = topics.map((topic) => {
    const [names, about] = words(topic);
    return { topic, levels: [names, TOPIC_WORDS[topic.slug] ?? [], about] };
  });
  const look = (line: string): T[] => {
    const parts = line.split(" ").map(singular);
    const whole = parts.length === 1 ? parts[0] : [line];
    const ranked = texts.map(({ topic, levels }) => {
      const level = levels.findIndex((xs) => xs.some((x) => whole.some((w) => holds(x, w))));
      if (level >= 0) return { topic, rank: level };
      const all = levels.flat();
      return { topic, rank: parts.every((forms) => all.some((x) => forms.some((w) => holds(x, w)))) ? 3 : 4 };
    });
    return [0, 1, 2, 3].flatMap((n) => ranked.filter((x) => x.rank === n).map((x) => x.topic));
  };
  const hits = look(q);
  const kept = q.split(" ").filter((w) => !FILLER_WORDS.has(w));
  if (hits.length > 0 || kept.length === 0) return hits;
  const without = kept.length < q.split(" ").length ? look(kept.join(" ")) : [];
  if (without.length > 0 || kept.length === 1) return without;
  // One word of the line, as a whole word: "new" is not in "news".
  const hasWord = (x: string, w: string) => ` ${normaliseSearch(x)} `.includes(` ${w} `);
  return texts.filter(({ levels }) => kept.some((k) => k.length > 2 && singular(k).some((w) => [...levels[0], ...levels[1]].some((x) => hasWord(x, w))))).map((x) => x.topic);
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
