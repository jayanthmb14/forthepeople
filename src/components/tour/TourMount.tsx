/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Starts the site tour when the footer's "Take the tour" link asks for it.
// It never opens by itself. Mounted once in src/app/[locale]/layout.tsx; the
// tour (TourLayer) loads only then. A tour ends when the address changes.
"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { TOUR_START_EVENT } from "@/lib/tour/coordination";
import { tourKindForPath } from "@/lib/tour/route";

const TourLayer = dynamic(() => import("./TourLayer"), { ssr: false });

export default function TourMount() {
  const pathname = usePathname() ?? "";
  const [startedOn, setStartedOn] = useState<string | null>(null);

  useEffect(() => {
    const onStart = () => setStartedOn(window.location.pathname);
    window.addEventListener(TOUR_START_EVENT, onStart);
    return () => window.removeEventListener(TOUR_START_EVENT, onStart);
  }, []);
  const end = useCallback(() => setStartedOn(null), []);

  // Left the page in the middle of a tour: coming back must not start it again.
  if (startedOn !== null && startedOn !== pathname) setStartedOn(null);

  const kind = startedOn === pathname ? tourKindForPath(pathname) : null;
  return kind && <TourLayer kind={kind} onEnd={end} />;
}
