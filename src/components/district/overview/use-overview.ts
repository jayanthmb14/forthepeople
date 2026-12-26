/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// What the overview's parts share: where each part reads from
// (src/lib/overview.ts) and how Census figures are said.
"use client";

import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { useWeatherText } from "@/components/weather/useWeatherText";
import { useClientNow } from "@/hooks/useClientNow";
import { useFormat } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { getDistrict } from "@/lib/constants/districts";
import { overviewQueries } from "@/lib/overview";
import type { WeatherKind } from "@/lib/weather/codes";
import { todayOf, tomorrowOf, wholeDays } from "@/lib/weather/forecast";

export interface Place {
  state: string;
  district: string;
}

export function useOverviewQueries({ state, district }: Place) {
  return overviewQueries({ state, district, locale: useLocale(), name: getDistrict(state, district)?.name ?? "" });
}

/** The words WeatherGlyph reads, for each kind of day. */
export const SKY: Record<WeatherKind, string> = {
  clear: "clear", mostlyClear: "partly", partly: "partly", cloudy: "overcast", fog: "fog", haze: "haze", drizzle: "drizzle",
  rain: "rain", showers: "shower", heavyRain: "rain", thunder: "thunder", snow: "snow", unknown: "",
};

export const DAY = { day: "numeric", month: "short", year: "numeric" } as const;

/** Today and tomorrow in the forecast; `dayOf` calls a day by its name once the browser knows the time. */
export function useForecastDays(place: Place) {
  const w = useWeatherText();
  const now = useClientNow();
  const { data: forecast } = useQuery({ ...apiQuery(useOverviewQueries(place).forecast), retry: false });
  // Until the browser knows the time, "today" is the day the forecast was made, and it is called by its date.
  const at = now || (forecast ? Date.parse(forecast.fetchedAt) : 0);
  const days = wholeDays(forecast?.primary?.days ?? []);
  return { w, now, forecast, today: todayOf(days, at), tomorrow: tomorrowOf(days, at), dayOf: (date: string) => (now ? w.dayName(date, now) : w.dateShort(date)) };
}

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
