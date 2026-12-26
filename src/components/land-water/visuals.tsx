/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Names on the land and water pages (dams, canals, panchayats).

import { scriptLang } from "@/lib/utils/script-lang";

// The district name for sentences: one shared implementation.
export { useDistrictName } from "@/i18n/client";

/**
 * Pick which of a (name, local-script name) pair leads, for a data name
 * such as a dam or a panchayat: the local one leads when it is in the
 * reader's language. Returns the lang tag of each so screen readers
 * switch voice. A Hindi reader gets no second name in a third script.
 */
export function namePair(
  name: string,
  nameLocal: string | null | undefined,
  locale: string,
): { primary: string; primaryLang?: string; secondary?: string; secondaryLang?: string } {
  const local = nameLocal && nameLocal !== name ? nameLocal : undefined;
  if (local && scriptLang(local) === locale) {
    return { primary: local, primaryLang: scriptLang(local), secondary: name, secondaryLang: "en" };
  }
  return locale === "hi" ? { primary: name, primaryLang: "en" } : { primary: name, secondary: local, secondaryLang: scriptLang(local) };
}
