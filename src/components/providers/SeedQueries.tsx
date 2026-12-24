/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Puts the answers that came with the page into the query cache before the
// page below it is drawn, on the server and in the browser alike.
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DrawnAt } from "@/hooks/useClientNow";
import type { SeedEntry } from "@/lib/page-data";

export default function SeedQueries({ entries, drawnAt, children }: { entries: SeedEntry[]; drawnAt: number; children: React.ReactNode }) {
  const client = useQueryClient();
  // Once per mount. A newer answer already in the cache is kept.
  useState(() => {
    for (const [key, data] of entries) {
      if (client.getQueryData(key) === undefined) client.setQueryData(key, data);
    }
    return true;
  });
  return <DrawnAt value={drawnAt}>{children}</DrawnAt>;
}
