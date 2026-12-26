/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { API_STALE_MS } from "@/lib/api-client";
import { UrlQueryWatcher } from "@/hooks/useUrlQuery";

export default function QueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: API_STALE_MS,
            // No gcTime here. The default is 5 min in the browser and no timer
            // on the server; setting it made the server hold every rendered
            // page's data for 5 min, which ran it out of memory (Dec 2026).
            // A missing file will not appear by asking again.
            retry: (count, err) => count < 2 && !/^HTTP 4/.test(err.message),
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <UrlQueryWatcher />
      {children}
    </QueryClientProvider>
  );
}
