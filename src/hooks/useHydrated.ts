/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// useHydrated — false in the page as published and while React takes it over,
// true right after. Pages are files that can be hours old, so anything that
// depends on the time ("5 hours ago", "closes today") is worked out only
// when this is true; until then a page says the plain date.
"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

export function useHydrated(): boolean {
  return useSyncExternalStore(never, () => true, () => false);
}
