/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "Did you know?" on a district's overview: three checked facts that most
// people of the district would not guess, the most surprising one first.
// Only figures are picked here; the words are in page_know (know-text.ts).
// The two parts of Mumbai stand beside each other, never added up.
// Server only, like the facts themselves.
import { compareFact, factNumber } from ".";
import { MONUMENTS_ID, oldPlaces } from "./monuments";
import { SIGNATURE } from "./quiz";

export type KnowTopic = "climate" | "groundwater" | "trees" | "places" | "family-health";

export type KnowFact =
  | { topic: "climate"; kind: "hotter"; then: number; now: number; /** Degrees more than in the 1960s. */ more: number }
  | { topic: "climate"; kind: "hotdays"; days: number }
  | { topic: "groundwater"; kind: "groundwater"; /** Taken out for every 100 that may safely be taken. */ taken: number }
  | { topic: "trees"; kind: "trees"; of100: number; india: number }
  | { topic: "trees"; kind: "treesTwo"; city: number; suburbs: number }
  | { topic: "places"; kind: "places"; count: number; place: string | null }
  | { topic: "places"; kind: "placesTwo"; city: number; suburbs: number; place: string | null }
  | { topic: "family-health"; kind: "children"; of100: number; india: number };

const HEAT = "heat-and-rain-since-1961";
/** From here on the number of old places is a surprise in itself. */
const MANY_PLACES = 14;
/** Up to this share of the land the trees are the surprise. */
const FEW_TREES = 13;

export function didYouKnow(state: string, district: string): KnowFact[] {
  const heat = (metric: string) => factNumber(HEAT, "district", district, metric);
  const place = oldPlaces("district", district).some((p) => p.key === SIGNATURE[district]) ? SIGNATURE[district] : null;
  /** One figure for the district, or the two of Mumbai. */
  const parts = (id: string, metric: string) => {
    const c = compareFact(id, metric, state, district);
    const part = (area: string) => c.here.find((h) => h.area === area)?.value;
    const [city, suburbs] = [part("mumbai-city"), part("mumbai-suburban")];
    return { one: c.here.length === 1 ? c.here[0].value : null, two: city !== undefined && suburbs !== undefined ? { city, suburbs } : null, india: c.india };
  };

  // The rule of the climate page: up to 0.3 degrees is no clear change, and then the hot days are asked for.
  const [then, now, days] = [heat("temp-mean-c-1961-1970"), heat("temp-mean-c-2016-2025"), heat("hot-days-35c-2016-2025")];
  const more = then !== null && now !== null ? Math.round((now - then) * 10) / 10 : null;
  const climate: KnowFact | null =
    then !== null && now !== null && more !== null && more > 0.3
      ? { topic: "climate", kind: "hotter", then, now, more }
      : days !== null && days >= 1 ? { topic: "climate", kind: "hotdays", days: Math.round(days) } : null;

  const water = parts("groundwater-extraction-2025", "gw-stage-pct").one;
  const groundwater: KnowFact | null = water === null ? null : { topic: "groundwater", kind: "groundwater", taken: Math.round(water) };

  const land = parts("forest-cover-2023", "forest-cover-pct");
  const trees: KnowFact | null = land.two
    ? { topic: "trees", kind: "treesTwo", city: Math.round(land.two.city), suburbs: Math.round(land.two.suburbs) }
    : land.one !== null && land.one >= 0.5 && land.india !== null ? { topic: "trees", kind: "trees", of100: Math.round(land.one), india: Math.round(land.india) } : null;

  const list = parts(MONUMENTS_ID, "protected-monuments");
  const places: KnowFact | null = list.two ? { topic: "places", kind: "placesTwo", ...list.two, place } : list.one ? { topic: "places", kind: "places", count: list.one, place } : null;

  const short = parts("nfhs5-children-stunted", "children-stunted");
  const children: KnowFact | null = short.one !== null && short.india !== null ? { topic: "family-health", kind: "children", of100: Math.round(short.one), india: Math.round(short.india) } : null;

  const third = (list.one ?? 0) >= MANY_PLACES ? [places, trees, children] : land.two || (land.one ?? 100) <= FEW_TREES ? [trees, places, children] : [children, places, trees];
  const first = water !== null && water > 100 ? [groundwater, climate] : [climate, groundwater];
  return [...first, ...third].filter((x) => x !== null).slice(0, 3);
}
