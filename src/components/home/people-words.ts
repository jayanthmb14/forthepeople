/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

import type { useTranslations } from "next-intl";
import { NUMBER_LOCALE } from "@/i18n/languages";

/** 19,40,428 → "19.4 lakh"; 1,27,65,000 → "1.28 crore" (message keys carry the words). */
export function peopleWords(n: number, t: ReturnType<typeof useTranslations>) {
  if (n >= 1e7) return t("map.crore", { n: (n / 1e7).toLocaleString(NUMBER_LOCALE, { maximumFractionDigits: 2 }) });
  if (n >= 1e5) return t("map.lakh", { n: (n / 1e5).toLocaleString(NUMBER_LOCALE, { maximumFractionDigits: 1 }) });
  return n.toLocaleString(NUMBER_LOCALE);
}
