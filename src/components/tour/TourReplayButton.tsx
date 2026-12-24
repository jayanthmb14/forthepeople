/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "Take the tour": a small link in the footer that starts the tour for the
// page you are on. Renders nothing on pages without a tour, so it can sit in
// any list.
"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { requestTour } from "@/lib/tour/coordination";
import { tourKindForPath } from "@/lib/tour/route";

export default function TourReplayButton() {
  const t = useTranslations("page_tour");
  if (!tourKindForPath(usePathname())) return null;
  return (
    <li>
      <button type="button" onClick={requestTour} aria-haspopup="dialog">
        {t("replay")}
      </button>
    </li>
  );
}
