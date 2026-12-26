/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The clock a page counts ages with. A page is a file: it is drawn when it
// is published and opened hours later. Until the page has opened, "now" is
// the moment it was drawn (carried in the page, so the browser draws the same
// words); right after, it is the reader's own clock. Day-sized ages need no
// ticking. 0 = no clock yet: say the date, not an age.
"use client";

import { createContext, useContext, useSyncExternalStore } from "react";

/** When the page was drawn, in ms. Set by PageData. */
export const DrawnAt = createContext(0);

let clientNow = 0;
const noSubscribe = () => () => {};
const clientSnapshot = () => {
  if (!clientNow) clientNow = Date.now();
  return clientNow;
};

export function useClientNow(): number {
  const drawnAt = useContext(DrawnAt);
  return useSyncExternalStore(noSubscribe, clientSnapshot, () => drawnAt);
}
