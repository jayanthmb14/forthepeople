/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// useVerification — the double-check status of each dataset for a district,
// from GET /api/data/verification (v5.1). Feature-detected: while the API or
// its table does not exist (404 / 500 / network error / an unknown body) it
// returns null, and the verification panel keeps its old behaviour. One
// request per district, cached ten minutes, never retried.
"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { normaliseVerification, type VerificationMap } from "./verification";
import { apiQuery } from "@/lib/api-client";
import { moduleUrl } from "@/lib/page-queries";

export function useVerification(stateSlug: string, districtSlug: string): VerificationMap | null {
  const { data } = useQuery({
    ...apiQuery<unknown>(moduleUrl("verification", stateSlug, districtSlug)),
    retry: false,
    enabled: Boolean(districtSlug),
  });
  return useMemo(() => (data === undefined ? null : normaliseVerification(data)), [data]);
}
