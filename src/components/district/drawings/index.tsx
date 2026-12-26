/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The drawings that go inside a ChartCard. The chart library is 163 KB, more
// than the rest of a page, and a chart is empty until it has run. So it loads
// after the page works, into a box of the right height: nothing moves.
// Only the files behind these two imports may use "recharts" on a public page
// (tests/drawings.test.ts).
"use client";

import dynamic from "next/dynamic";

export const HEIGHT = 240;

const Waiting = () => <div aria-hidden style={{ height: HEIGHT }} />;

/** One or more lines over time. */
export const TimeLines = dynamic(() => import("./TimeLines"), { ssr: false, loading: Waiting });

/** Two bars side by side for each month or year. */
export const PairBars = dynamic(() => import("./PairBars"), { ssr: false, loading: Waiting });
