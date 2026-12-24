/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// ForThePeople.in — Base district data hook
// All module-specific hooks build on this
// ═══════════════════════════════════════════════════════════
"use client";

import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { apiQuery } from "@/lib/api-client";
import { moduleUrl } from "@/lib/page-queries";

export interface ApiMeta {
  module: string;
  district: string;
  updatedAt: string;
  fromCache: boolean;
  error?: string;
  lastUpdated?: string | null;
}

export interface ApiResponse<T> {
  data: T;
  meta: ApiMeta;
  /**
   * A collector's checked district snapshot, for modules that have one
   * (schools → UDISE+ totals, panchayats → MGNREGA). Pages narrow the type.
   */
  snapshot?: unknown;
}

/**
 * One district's data for a module. The address is the cache key, so every
 * part of a page that asks for the same module shares one read, and the
 * page as published already holds the answer (src/lib/page-queries.ts).
 */
export function useDistrictData<T>(
  module: string,
  district: string,
  state: string,
  options?: Partial<UseQueryOptions<ApiResponse<T>, Error>>,
) {
  const locale = useLocale();
  return useQuery<ApiResponse<T>, Error>({
    ...apiQuery<ApiResponse<T>>(moduleUrl(module, state, district, locale)),
    enabled: Boolean(district && state),
    ...options,
  });
}
