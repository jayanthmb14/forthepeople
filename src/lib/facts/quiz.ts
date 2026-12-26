/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The quiz about a district: five questions made from the same checked facts
// as the topic pages, the same for everybody. A wrong choice is always a true
// thing of another district, or a number far from the right one, and the
// answer says where the other things belong.
// Server only, like the facts themselves. Words: page_quiz.
import { climateYears, compareFact, factDataset, factNumber, factRows, factSource, type AreaKey, type FactSource } from ".";
import { MONUMENTS_ID, oldPlaces, type OldPlace } from "./monuments";

export type QuizTopic = "places" | "made-here" | "family-health" | "climate" | "groundwater";
export type Way = "warmer" | "same" | "cooler";

export type RawQuestion = { topic: QuizTopic; source: FactSource; when: string; right: number } & (
  | { kind: "place"; at: string; options: (OldPlace & { district: string })[] }
  | { kind: "product"; options: { key: string; district: string }[] }
  | { kind: "climate"; then: number; now: number; options: Way[] }
  | { kind: "hotdays"; options: number[] }
  | { kind: "cooking" | "reading" | "water"; area: AreaKey | null; india: number | null; options: number[] }
);

/** The best known old place of each open district; the ones of other states serve as wrong choices. */
export const SIGNATURE: Record<string, string> = {
  mandya: "gumbaz", mysuru: "kesava", "bengaluru-urban": "tipu-palace", mumbai: "buddhist-caves", pune: "shaniwar-wada",
  chennai: "st-mary", hyderabad: "charminar", lucknow: "rumi-darwaza", kolkata: "metcalfe-hall", "new-delhi": "jantar-mantar",
};
/** One thing of each district on the One District One Product list (keys: made-here/products.ts). */
export const PRODUCT: Record<string, [key: string, line: string]> = {
  mandya: ["jaggery", "Jaggery"], mysuru: ["rosewood-inlay", "Rosewood inlay art"], "bengaluru-urban": ["silk-sarees", "Handloom silk sarees"],
  mumbai: ["gems", "Gems and jewellery"], pune: ["engineering", "Engineering goods"], chennai: ["auto-parts", "Engineering and auto components"],
  hyderabad: ["gold-jewellery", "Studded gold jewellery"], lucknow: ["chikan", "Chikankari and Zari Zardozi"], kolkata: ["leather-goods", "Leather goods"],
  "new-delhi": ["auto-refurb", "Automobile refurbishing component"],
};
/** Whose place, and whose product, stand beside the right one. */
const OTHERS: Record<string, { place: [string, string]; product: [string, string] }> = {
  mandya: { place: ["hyderabad", "pune"], product: ["lucknow", "kolkata"] },
  mysuru: { place: ["lucknow", "new-delhi"], product: ["lucknow", "mumbai"] },
  "bengaluru-urban": { place: ["hyderabad", "kolkata"], product: ["mandya", "kolkata"] },
  mumbai: { place: ["hyderabad", "new-delhi"], product: ["mandya", "lucknow"] },
  pune: { place: ["hyderabad", "lucknow"], product: ["mysuru", "mandya"] },
  chennai: { place: ["kolkata", "new-delhi"], product: ["mysuru", "lucknow"] },
  hyderabad: { place: ["lucknow", "new-delhi"], product: ["mandya", "kolkata"] },
  lucknow: { place: ["hyderabad", "pune"], product: ["mysuru", "mumbai"] },
  kolkata: { place: ["lucknow", "pune"], product: ["mandya", "chennai"] },
  "new-delhi": { place: ["hyderabad", "pune"], product: ["lucknow", "mysuru"] },
};

/** Where the right choice stands: the same for everybody, and not the same in every district. */
const spot = (district: string, add: number) => ([...district].reduce((n, c) => n + c.charCodeAt(0), 0) + add) % 3;
const mix = <T,>(right: T, wrong: T[], at: number) => ({ options: [...wrong.slice(0, at), right, ...wrong.slice(at)], right: at });
/** Numbers stand from small to big. */
const numbers = (value: number, wrong: [number, number]) => {
  const right = Math.round(value);
  const options = [right, ...wrong].sort((a, b) => a - b);
  return { options, right: options.indexOf(right) };
};

const shareWrong = (v: number): [number, number] => (v > 80 ? [v - 24, v - 48] : [v + 18, v - 26]);
const waterWrong = (v: number): [number, number] => (v > 150 ? [v - 60, v - 110] : v > 110 ? [v - 55, v + 55] : v > 55 ? [v - 35, v + 45] : [v + 40, v + 85]);

const SHARES = {
  cooking: { id: "nfhs5-clean-cooking-fuel", metric: "clean-cooking-fuel", topic: "family-health", when: "2019-21", wrong: shareWrong },
  water: { id: "groundwater-extraction-2025", metric: "gw-stage-pct", topic: "groundwater", when: "2025", wrong: waterWrong },
  reading: { id: "nfhs5-women-literate", metric: "women-literate", topic: "family-health", when: "2019-21", wrong: shareWrong },
} as const;

export function quizQuestions(state: string, district: string): RawQuestion[] {
  const others = OTHERS[district];
  const all: (RawQuestion | null)[] = [];

  const placeOf = (d: string) => {
    const p = oldPlaces("district", d).find((x) => x.key === SIGNATURE[d]);
    return p ? { key: p.key, kind: p.kind, at: p.at, district: d } : null;
  };
  const place = placeOf(district);
  if (place && others) {
    const wrong = others.place.map(placeOf).filter((p) => p !== null);
    all.push({ kind: "place", topic: "places", source: factSource(MONUMENTS_ID), when: "2025", at: place.at, ...mix(place, wrong, spot(district, 0)) });
  }

  const share = (kind: keyof typeof SHARES): RawQuestion | null => {
    const m = SHARES[kind];
    const c = compareFact(m.id, m.metric, state, district);
    const h = c.here[0];
    if (!h) return null;
    return { kind, topic: m.topic, source: factSource(m.id), when: m.when, area: h.area, india: c.india === null ? null : Math.round(c.india), ...numbers(h.value, m.wrong(Math.round(h.value))) };
  };
  // 99.5 in 100 would read "100 of 100", which is not true of every home: ask about reading there.
  const cooking = share("cooking");
  if (cooking && cooking.options[cooking.right] !== 100) all.push(cooking);

  const product = PRODUCT[district];
  const line = product && factRows("made-here", "district", district, "odop-dpiit").find((r) => String(r.value).startsWith(product[1]));
  if (line && others) {
    const wrong = others.product.map((d) => ({ key: PRODUCT[d][0], district: d }));
    all.push({ kind: "product", topic: "made-here", source: factSource("made-here", line), when: "2026", ...mix({ key: product[0], district }, wrong, spot(district, 1)) });
  }

  // The same rule as the climate page: up to 0.3 degrees is no clear change.
  // There the number of hot days makes the better question.
  const HEAT = "heat-and-rain-since-1961";
  const heat = { ...factSource(HEAT), url: factDataset(HEAT).source.url };
  const then = factNumber(HEAT, "district", district, "temp-mean-c-1961-1970");
  const now = factNumber(HEAT, "district", district, "temp-mean-c-2016-2025");
  const hot = factNumber(HEAT, "district", district, "hot-days-35c-2016-2025");
  if (then !== null && now !== null && climateYears(district).length > 0) {
    const diff = Math.round((now - then) * 10) / 10;
    if (Math.abs(diff) > 0.3) {
      const options: Way[] = ["warmer", "same", "cooler"];
      all.push({ kind: "climate", topic: "climate", source: heat, when: "1961-2025", then, now, options, right: diff > 0 ? 0 : 2 });
    } else if (hot !== null && hot > 95) {
      all.push({ kind: "hotdays", topic: "climate", source: heat, when: "2016-2025", ...numbers(hot, [Math.round(hot) - 50, Math.round(hot) - 90]) });
    }
  }

  all.push(share("water"), share("reading"));
  return all.filter((q) => q !== null).slice(0, 5);
}
