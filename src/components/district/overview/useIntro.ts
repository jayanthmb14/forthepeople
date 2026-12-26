/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "Mandya is a district in Karnataka with 7 taluks." in the reader's
// language, for a district's page whether it is open or not.
"use client";

import { useTranslations } from "next-intl";
import { useDistrictName, useFormat, usePlaceText } from "@/i18n/client";
import { getStateConfig } from "@/lib/constants/state-config";

export function useIntro(stateSlug: string, districtSlug: string, unitCount: number | null) {
  const t = useTranslations("page_overview.intro");
  const many = useTranslations("subUnits");
  const one = useTranslations("subUnitOne");
  const f = useFormat();
  const name = useDistrictName(stateSlug, districtSlug);
  const state = usePlaceText().state(stateSlug);
  const config = getStateConfig(stateSlug, districtSlug);
  const manyEn = config?.subDistrictUnitPlural ?? "Taluks";
  const oneEn = config?.subDistrictUnit ?? "Taluk";
  /** "Taluks", "Mandals" … */
  const units = many.has(manyEn) ? many(manyEn) : manyEn;
  const unit = one.has(oneEn) ? one(oneEn) : oneEn;
  const sentence = unitCount
    ? t("units", { name, state, n: f.number(unitCount), units: (unitCount === 1 ? unit : units).toLocaleLowerCase() })
    : t("place", { name, state });
  /** "7 taluks", or null when we have no checked count. */
  const count = unitCount ? `${f.number(unitCount)} ${(unitCount === 1 ? unit : units).toLocaleLowerCase()}` : null;
  return { name, state, units, unit, count, sentence };
}
