/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  Home page — the data shapes the server loaders (home-data.ts) hand to
//  the home components. Plain JSON only (they cross the server → client
//  boundary), no Prisma types, safe to import from client components.
// ═══════════════════════════════════════════════════════════════════════

/** Live facts for one district on the home map (same rules as the district pages). */
export interface MapDistrictStat {
  population: { value: number; dataset: string | null; estimate: boolean } | null;
  /** Projects being built (the Projects page's "being built" count); null = no projects listed. */
  building: number | null;
  /** Newest reading or story we hold for the district (ISO), or null. */
  newest: string | null;
}

/** The tiles under the search: districts live, records held, newest collection. */
export interface PlatformStats {
  activeDistricts: number;
  /** States and union territories those districts are in. */
  states: number;
  /** Rows of district data we hold for the live districts; null when the count failed. */
  dataPoints: number | null;
  /** When we last collected anything (ISO), or null. */
  lastUpdate: string | null;
}

/** A live district in the list and on the map. */
export interface HomeDistrict {
  slug: string;
  name: string;
  nameLocal: string | null;
  stateSlug: string;
  stateName: string;
}

/** One headline national figure in the "Explore India" part. */
export interface IndiaFigure {
  id: "states" | "seats" | "languages" | "area";
  /** The figure's numbers: states {a, b}; seats, languages {n}; area {n} in lakh sq km. */
  values: Record<string, number>;
  source: string;
  sourceUrl: string | null;
  /** When the figure was last checked against its source (ISO). */
  asOf: string;
}

/** One everyday price in the line under the search. */
export interface BasicPrice {
  key: "gold24" | "silver" | "petrol" | "diesel";
  /** Rupees: gold per gram, silver per kilogram, fuel per litre in Delhi. */
  value: number;
  decimals: number;
  /** The day of the price, "YYYY-MM-DD". */
  day: string;
}
