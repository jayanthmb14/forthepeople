/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Puts the answers that came with the page into the query cache before the
// page below it is drawn, on the server and in the browser alike.
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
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
  // While developing: name the answers that make the file heavier and that no part of the page reads.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const id = setTimeout(() => {
      const unread = entries.filter(([key]) => client.getQueryCache().find({ queryKey: key })?.getObserversCount() === 0);
      if (unread.length) console.info("[page-data] not read by this page:", unread.map(([key]) => key.slice(1).join(" ")).join(", "));
    }, 2000);
    return () => clearTimeout(id);
  }, [client, entries]);
  return <DrawnAt value={drawnAt}>{children}</DrawnAt>;
}
