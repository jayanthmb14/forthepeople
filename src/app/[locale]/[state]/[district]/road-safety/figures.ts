/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/** How the people who died were travelling, the most first; all others are left over. */
export const WHO = [
  { key: "twoWheeler", metric: "road-deaths-two-wheeler" },
  { key: "foot", metric: "road-deaths-pedestrian" },
  { key: "car", metric: "road-deaths-car" },
] as const;

export type WhoKey = (typeof WHO)[number]["key"];

/** The cities the report counts, by the district page they stand on (names: page_road-safety "city.*"). */
export const CITIES = ["bengaluru-urban", "mumbai", "pune", "new-delhi", "chennai", "hyderabad", "kolkata", "lucknow"] as const;
export type CityKey = (typeof CITIES)[number];
