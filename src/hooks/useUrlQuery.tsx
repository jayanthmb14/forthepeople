/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The part of the address after "?", without losing the page. Next's own
// useSearchParams() leaves the whole page out of a published file (the file
// cannot know the address it will be opened with). useUrlQuery() is empty in
// the file and has the real values right after the page has opened.
"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function Announce() {
  const params = useSearchParams();
  useEffect(() => listeners.forEach((fn) => fn()), [params]);
  return null;
}

/** Tells useUrlQuery() when a link changes only the part after "?". Mounted once (QueryProvider). */
export function UrlQueryWatcher() {
  return (
    <Suspense fallback={null}>
      <Announce />
    </Suspense>
  );
}

export function useUrlQuery(): URLSearchParams {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  return useMemo(() => new URLSearchParams(search), [search]);
}
