/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// What the overview's parts share: where each part reads from
// (src/lib/overview.ts) and how Census figures are said.
"use client";

import { useLocale, useTranslations } from "next-intl";
import { useFormat } from "@/i18n/client";
import { getDistrict } from "@/lib/constants/districts";
import { overviewQueries } from "@/lib/overview";

export interface Place {
  state: string;
  district: string;
}

export function useOverviewQueries({ state, district }: Place) {
  return overviewQueries({ state, district, locale: useLocale(), name: getDistrict(state, district)?.name ?? "" });
}

export const DAY = { day: "numeric", month: "short", year: "numeric" } as const;

/** "18.1 lakh", and "Census 2011" (stored in English) in the reader's language. */
export function useCensusText() {
  const t = useTranslations("page_overview.figures");
  const f = useFormat();
  return {
    short: (n: number) => (n >= 1e7 ? t("crore", { n: f.number(n / 1e7, { maximumFractionDigits: 2 }) }) : t("lakh", { n: f.number(n / 1e5, { maximumFractionDigits: 1 }) })),
    census: (name: string) => {
      const year = /^census\D*(\d{4})$/i.exec(name.trim())?.[1];
      return year ? t("census", { year }) : name;
    },
  };
}
