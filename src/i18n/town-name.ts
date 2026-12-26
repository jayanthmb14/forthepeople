/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One town, one name. The election list says "Krishnarajpet", the market list
// "K.R. Pet" and the taluk list "K R Pete": all pages say the taluk's (or the
// district's) name from the registry, in the reader's language. Pure;
// tests/town-name.test.ts.
import { getDistrict } from "@/lib/constants/districts";
import { placeName } from "./place-name";

/** Other spellings of a taluk, by "district/taluk". */
export const TALUK_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "mandya/kr-pete": ["Krishnarajpet", "Krishnarajapete", "K R Pet"],
  "mandya/srirangapatna": ["Srirangapattana"],
};

const key = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** A town as a source spells it → the name every page uses; a town we do not know stays as it is. */
export function townName(town: string, stateSlug: string, districtSlug: string, locale: string): string {
  const d = getDistrict(stateSlug, districtSlug);
  if (!d) return town;
  const k = key(town);
  const place = d.taluks.find((x) => [x.name, ...(TALUK_ALIASES[`${d.slug}/${x.slug}`] ?? [])].some((n) => key(n) === k)) ?? (key(d.name) === k ? d : null);
  return place ? placeName(place, locale) : town;
}
