/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
//  StaleDataNotice — one calm line under a topic's title when its main
//  dataset is old, undated or not collected for this district.
// ═══════════════════════════════════════════════════════════════════════
//
//   late           "This data is 160 days old. We last checked on 23 Dec 2026."
//   period, late   "This data is for FY 2024-25, the newest we have. We last
//                   checked on 23 Dec 2026."
//   unknown        "The source does not say how old this data is."
//   not collected  "We do not collect this data for Pune yet. Official
//                   portal" (only when the topic has nothing at all to show)
//
//  Current data shows nothing: the header already gives its date. Drawn by
//  PageHeader (src/components/district/ui.tsx), so the title always comes
//  first and the age is said once. Facts: /api/data/freshness.
"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import { useFreshness } from "@/hooks/useFreshness";
import { useDistrictName, useFormat } from "@/i18n/client";
import { topicHasContent } from "@/lib/freshness";
import { getStateConfig } from "@/lib/constants/state-config";
import { districtRoute } from "./path";
import { periodText } from "./period";
import { modulePortal } from "./sources";

export default function StaleDataNotice() {
  const t = useTranslations("page_shell.notice");
  const tv = useTranslations("page_verify");
  const f = useFormat();
  const route = districtRoute(usePathname());
  const { state, district, module: topic } = route;
  const districtName = useDistrictName(state ?? "", district ?? "");
  const fresh = useFreshness(state ?? "", district ?? "");

  if (route.kind !== "module" || !topic || !state || !district) return null;
  const d = fresh.primary(topic);
  if (!d) return null;

  if (d.status === "not_collected") {
    if (topicHasContent(topic, fresh.datasets)) return null;
    // A fully urban district has no village councils: nothing to collect.
    if (topic === "gram-panchayat" && getStateConfig(state, district)?.gramPanchayatApplicable === false) return null;
    const portal = modulePortal(topic, state, district);
    return (
      <p className="ftp-stale" role="note">
        <span>
          {t("notCollected", { district: districtName })}{" "}
          {portal && (
            <a href={portal} target="_blank" rel="noopener noreferrer" className="ftp-stale-link" aria-label={tv("portalAria")}>
              {tv("portal")}
              <ExternalLink size={14} aria-hidden />
            </a>
          )}
        </span>
      </p>
    );
  }

  const how = <a href="#verify" className="ftp-stale-link">{t("howWeCheck")}</a>;
  if (d.status === "unknown") {
    return (
      <p className="ftp-stale" role="note">
        <span>
          {t("unknown")} {how}
        </span>
      </p>
    );
  }
  if (d.status !== "late") return null;

  const hours = d.ageHours ?? 0;
  const period = periodText(d, tv);
  const age = period
    ? t("latePeriod", { period })
    : hours < 48
      ? t("lateHours", { n: Math.round(hours) })
      : t("lateDays", { n: d.ageDays ?? 0 });
  return (
    <p className="ftp-stale" data-tone="late" role="note">
      <span>
        <strong>{age}</strong>{" "}
        {d.lastChecked && `${t("lastChecked", { date: f.date(d.lastChecked, { day: "numeric", month: "short", year: "numeric" }) })} `}
        {how}
      </span>
    </p>
  );
}
