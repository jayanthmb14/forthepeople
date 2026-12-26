/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The lists of the People page, from one district's census profile. Pure, so
// tests/census-lists.test.ts can check what is shown and what is left out.
//
// A list is drawn only when the profile has its figures. A real 0 (no
// Scheduled Tribe residents counted) is kept; a missing figure is not a 0.

export type CensusListKey =
  | "literacy" | "age" | "education" | "employment" | "amenities"
  | "language" | "origins" | "reasons" | "religion" | "caste";

export interface CensusRow {
  /** Message key of the row's name, or null when `name` is used as published. */
  key: string | null;
  name?: string;
  value: number;
}

export interface CensusList {
  key: CensusListKey;
  /** Counts of people, not per cent. */
  counts?: boolean;
  rows: CensusRow[];
}

/** The parts of a census profile the lists read. */
export interface CensusProfileLike {
  literacyMale?: number | null;
  literacyFemale?: number | null;
  pop_0_6?: number | null;
  pop_7_14?: number | null;
  pop_15_59?: number | null;
  pop_60_plus?: number | null;
  education?: unknown;
  employment?: unknown;
  householdAmenities?: unknown;
  language?: unknown;
  migration?: unknown;
  religion?: unknown;
  caste?: unknown;
}

const RELIGIONS = ["Buddhist", "Christian", "Hindu", "Jain", "Muslim", "NotStated", "Other", "Sikh"];
const EDUCATION = ["illiterate", "belowPrimary", "primary", "middle", "secondary", "higherSec", "graduate", "postgrad"];
const AMENITIES = ["electricityPct", "tapWaterPct", "toiletPct", "lpgCleanFuelPct", "bankedHouseholdsPct"];

/** Rows for the fields that hold a number, in the given order. */
function pick(source: unknown, keys: readonly string[], names: Record<string, string> = {}): CensusRow[] {
  if (typeof source !== "object" || source === null) return [];
  const o = source as Record<string, unknown>;
  return keys.flatMap((k) => (typeof o[k] === "number" && Number.isFinite(o[k]) ? [{ key: names[k] ?? k, value: o[k] as number }] : []));
}

/** Every list this profile can fill, in the order of the page. */
export function censusLists(profile: CensusProfileLike | null | undefined): CensusList[] {
  if (!profile) return [];
  const migration = profile.migration as { reasons?: unknown } | null | undefined;
  const top10 = (profile.language as { top10?: { name: string; pct: number }[] } | null | undefined)?.top10 ?? [];
  const lists: CensusList[] = [
    { key: "literacy", rows: pick(profile, ["literacyMale", "literacyFemale"], { literacyMale: "men", literacyFemale: "women" }) },
    { key: "age", counts: true, rows: pick(profile, ["pop_0_6", "pop_7_14", "pop_15_59", "pop_60_plus"], { pop_0_6: "b0", pop_7_14: "b7", pop_15_59: "b15", pop_60_plus: "b60" }) },
    { key: "education", rows: pick(profile.education, EDUCATION) },
    { key: "employment", rows: pick(profile.employment, ["mainWorkersPct", "marginalWorkersPct", "nonWorkersPct"], { mainWorkersPct: "main", marginalWorkersPct: "marginal", nonWorkersPct: "non" }) },
    { key: "amenities", rows: pick(profile.householdAmenities, AMENITIES) },
    { key: "language", rows: top10.filter((l) => typeof l.pct === "number").map((l) => ({ key: null, name: l.name, value: l.pct })) },
    { key: "origins", rows: pick(migration, ["fromSameState", "fromOtherState", "fromAbroad"], { fromSameState: "sameState", fromOtherState: "otherState", fromAbroad: "abroad" }) },
    { key: "reasons", rows: pick(migration?.reasons, ["work", "marriage", "family", "education", "other"]) },
    // A to Z on purpose: no religion is ranked.
    { key: "religion", rows: pick(profile.religion, RELIGIONS) },
    { key: "caste", rows: pick(profile.caste, ["SC", "ST", "Other"]) },
  ];
  // One age band alone (0 to 6) is not an age list.
  return lists.filter((l) => l.rows.length >= (l.key === "age" ? 2 : 1));
}

/** Lists the profile cannot fill; the two migration lists count as one. */
export function missingLists(shown: CensusList[]): string[] {
  const have = new Set<string>(shown.map((l) => l.key));
  const missing: string[] = ["literacy", "age", "education", "employment", "amenities", "language", "religion", "caste"].filter((k) => !have.has(k));
  if (!have.has("origins") && !have.has("reasons")) missing.push("migration");
  return missing;
}
