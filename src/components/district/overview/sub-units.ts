/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

import { shownSubUnits, type District } from "@/lib/constants/districts";
import { placeNamePair, type NamedPlace } from "@/i18n/place-name";
import type { ListedPlace } from "./PlaceList";

/** A district's checked taluks for a list of links; a unit without a page here is plain text. */
export function listedSubUnits(state: string, district: District, locale: string): ListedPlace[] {
  const listed = (u: NamedPlace, slug?: string): ListedPlace => {
    const pair = placeNamePair(u, locale);
    return { slug, name: pair.primary, lang: pair.primaryLang, note: pair.secondary, noteLang: pair.secondaryLang };
  };
  const units = shownSubUnits(state, district);
  return [...units.taluks.map((u) => listed(u, u.slug)), ...units.missing.map((u) => listed(u))];
}
