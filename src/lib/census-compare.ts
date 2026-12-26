/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A district's Census 2011 figure against its state and India (pure).
//
// Only the two measures that are the same everywhere: literacy of people
// aged 7 and over, and females per 1,000 males. The state and India figures
// are the Census's own, as printed in the Reserve Bank's Handbook of
// Statistics on Indian States (15 Nov 2023), tables 5 and 6, read on
// 25 Dec 2026. Telangana is not in those tables (it was formed in 2014), so
// Hyderabad is compared with India only.

export const CENSUS_COMPARE_SOURCE = {
  sexRatio: "https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=22069",
  literacy: "https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=22070",
} as const;

export type CensusMeasure = keyof typeof CENSUS_COMPARE_SOURCE;

const FIGURES: Record<CensusMeasure, Record<string, number>> = {
  literacy: { india: 72.99, karnataka: 75.37, "tamil-nadu": 80.09, "west-bengal": 76.26, "uttar-pradesh": 67.68, maharashtra: 82.34, delhi: 86.21 },
  sexRatio: { india: 943, karnataka: 973, "tamil-nadu": 996, "west-bengal": 950, "uttar-pradesh": 912, maharashtra: 929, delhi: 868 },
};
/** Decimals shown, so "above" and "below" always agree with the numbers on the page. */
const DIGITS: Record<CensusMeasure, number> = { literacy: 1, sexRatio: 0 };

export type CensusSide = "above" | "below" | "same";
export interface CensusPeer {
  /** State slug, or "india". */
  place: string;
  value: number;
}

const shown = (n: number, digits: number) => Number(n.toFixed(digits));

/** The state and India, grouped by whether the district is above, below or the same. Empty without a figure. */
export function compareCensus2011(measure: CensusMeasure, stateSlug: string, value: number | null | undefined): { side: CensusSide; peers: CensusPeer[] }[] {
  if (!value) return [];
  const digits = DIGITS[measure];
  const own = shown(value, digits);
  const groups: { side: CensusSide; peers: CensusPeer[] }[] = [];
  for (const place of [stateSlug, "india"]) {
    const figure = FIGURES[measure][place];
    if (figure === undefined) continue;
    const peer = { place, value: shown(figure, digits) };
    const side: CensusSide = own > peer.value ? "above" : own < peer.value ? "below" : "same";
    const group = groups.find((g) => g.side === side);
    if (group) group.peers.push(peer);
    else groups.push({ side, peers: [peer] });
  }
  return groups;
}
