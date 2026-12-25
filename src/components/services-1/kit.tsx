/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Pieces shared by the Tap water, Power cuts, Buses & trains, Hospitals,
// Schools and Alerts pages (design v6). The cards, search field and sheet
// parts are the ones in services-2/kit; what is left here is small.
//
//    SheetHeading  a small heading inside a sheet
//    matches       does a search text match any of these fields?
//    usePlaceName  a place name in the reader's language
"use client";

import React from "react";
import { useLocale } from "next-intl";
import { nameLang, scriptLang } from "@/lib/utils/script-lang";

export { TapCard, SearchBox, ActionLink, SheetNote, TagList, mapsUrl, telHref, useNow } from "@/components/services-2/kit";

/** Match a search query against several fields, ignoring case and extra spaces. */
export function matches(query: string, ...fields: Array<string | null | undefined>): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => (f ?? "").toLowerCase().includes(q));
}

/** A small heading inside a sheet ("Water tests"). */
export function SheetHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="ftp-title">{children}</h3>;
}

/**
 * A place name in the reader's language: the local-script name when it is
 * written in the page language (ಮಂಡ್ಯ on /kn/), otherwise the English name.
 * Returns the text and its `lang` for screen readers.
 */
export function usePlaceName() {
  const locale = useLocale();
  return (name: string, nameLocal?: string | null): { text: string; lang?: string } => {
    if (nameLocal && nameLocal !== name && scriptLang(nameLocal) === locale) return { text: nameLocal, lang: locale };
    return { text: name, lang: nameLang(name, locale) };
  };
}
