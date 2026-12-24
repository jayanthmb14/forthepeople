/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Client hook for /api/data/forecast (the weather page and the overview's
// TodayWeatherTile share it, so the forecast is fetched once per visit).
"use client";

import { useQuery } from "@tanstack/react-query";
import type { ForecastPayload } from "./forecast";
import { apiQuery } from "@/lib/api-client";
import { moduleUrl } from "@/lib/page-queries";

export type ForecastResponse = ForecastPayload & { fromCache?: boolean };

export function useForecast(state: string, district: string) {
  return useQuery<ForecastResponse, Error>({
    ...apiQuery<ForecastResponse>(moduleUrl("forecast", state, district)),
    enabled: Boolean(state && district),
    // No file = no verified point for this district: not a passing fault.
    retry: (count, err) => count < 1 && !/^HTTP 4/.test(err.message),
  });
}
