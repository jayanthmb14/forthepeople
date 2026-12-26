/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A link can open one entry of a list: "…/leadership#leader-<id>" calls
// `open` with that id once the page is up, and again when the address
// changes. The page decides what "open" is (its sheet).
"use client";

import { useEffect } from "react";

/** The address of one entry: "#leader-<id>". */
export const entryHash = (kind: string, id: string) => `#${kind}-${encodeURIComponent(id)}`;

/** `open` must keep its identity (a state setter does). */
export function useLinkedEntry(kind: string, open: (id: string) => void) {
  useEffect(() => {
    const read = () => {
      const start = `#${kind}-`;
      if (window.location.hash.startsWith(start)) open(decodeURIComponent(window.location.hash.slice(start.length)));
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [kind, open]);
}
