/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
//  StaleDataNotice — a small chip beside a topic's date and source when its
//  main dataset is old, undated or not collected for this district.
// ═══════════════════════════════════════════════════════════════════════
//
//   late           "160 days old" (amber)
//   period, late   "For FY 2024-25, the newest we have" (amber)
//   unknown        "The source gives no date for this data."
//   not collected  "We have no figures for Pune itself on this topic yet.
//                   Official portal"
//
//  When we last checked is in "How we know this" at the end of the page.
//  Current data shows nothing: the header already gives its date. Drawn by
//  PageHeader (src/components/district/ui.tsx), so the title always comes
//  first and the age is said once. Facts: /api/data/freshness.
"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useFreshness } from "@/hooks/useFreshness";
import { useDistrictName } from "@/i18n/client";
import { topicHasContent } from "@/lib/freshness";
import { topicApplies } from "@/lib/constants/state-config";
import { districtRoute } from "./path";
import { periodText } from "./period";
import { modulePortal } from "./sources";

export default function StaleDataNotice() {
  const t = useTranslations("page_shell.notice");
  const tv = useTranslations("page_verify");
  const route = districtRoute(usePathname());
  const { state, district, module: topic } = route;
  const districtName = useDistrictName(state ?? "", district ?? "");
  const fresh = useFreshness(state ?? "", district ?? "");

  if (route.kind !== "module" || !topic || !state || !district) return null;
  const d = fresh.primary(topic);
  if (!d) return null;

  if (d.status === "not_collected") {
    if (topicHasContent(topic, fresh.datasets)) return null;
    if (!topicApplies(topic, state, district)) return null;
    const portal = modulePortal(topic, state, district);
    return (
      <span className="ftp-stale" role="note" data-only>
        {t("notCollected", { district: districtName })}{" "}
        {portal && (
          <a href={portal} target="_blank" rel="noopener noreferrer" className="ftp-stale-link" aria-label={tv("portalAria")}>
            {tv("portal")}
          </a>
        )}
      </span>
    );
  }

  if (d.status === "unknown") {
    return <span className="ftp-stale" role="note">{t("unknown")}</span>;
  }
  if (d.status !== "late") return null;

  const hours = d.ageHours ?? 0;
  const period = periodText(d, tv);
  return (
    <span className="ftp-stale" data-tone="late" role="note">
      <strong>
        {period
          ? t("latePeriod", { period })
          : hours < 48
            ? t("lateHours", { n: Math.round(hours) })
            : t("lateDays", { n: d.ageDays ?? 0 })}
      </strong>
    </span>
  );
}
