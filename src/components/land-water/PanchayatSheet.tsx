/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
// PanchayatSheet: everything about one village council, one tap away.
// One sentence about its money (or "spending not reported yet", never a fake
// 0%), then every figure we hold, and the two official sites. Amounts are
// whole rupees, shown in lakh / crore. Words: "page_gram-panchayat".
"use client";

import { useTranslations } from "next-intl";
import { ExternalLink, Landmark } from "lucide-react";
import type { GramPanchayat } from "@/hooks/useRealtimeData";
import { useFormat } from "@/i18n/client";
import { ToolbarButton } from "@/components/district/ui";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { namePair } from "./visuals";

export const EGRAMSWARAJ = "https://egramswaraj.gov.in";
/** The village jobs scheme since 1 July 2026 (VB-G RAM G, before it MGNREGA). */
export const JOBS_SCHEME = "https://vbgramg.dord.gov.in/vbgramg/home.aspx";
export const MERI_PANCHAYAT = "https://meripanchayat.gov.in/";

/** The API row carries a few more columns than the shared type lists. */
export type PanchayatRow = GramPanchayat & { talukId?: string | null; source?: string | null; updatedAt?: string | null };

export function PanchayatSheet({
  gp,
  locale,
  taluk,
  money,
  onClose,
}: {
  gp: PanchayatRow | null;
  locale: string;
  /** Taluk name for the row, when the district overview knows it. */
  taluk?: string | null;
  /** Rupees → "₹12.3 lakh" / "₹1.2 crore" (from the page). */
  money: (rupees: number) => string;
  onClose: () => void;
}) {
  const t = useTranslations("page_gram-panchayat");
  const f = useFormat();
  if (!gp) return null;
  const n = namePair(gp.name, gp.nameLocal, locale);
  const pct = (v: number) => f.number(v / 100, { style: "percent", maximumFractionDigits: 0 });
  const given = gp.totalFunds ?? null;
  const used = gp.fundsUtilized ?? null;
  const updated = gp.updatedAt ? f.date(gp.updatedAt, { day: "numeric", month: "long", year: "numeric" }) : null;

  return (
    <DetailSheet
      open
      icon={Landmark}
      onClose={onClose}
      title={n.primary}
      titleLang={n.primaryLang}
      subtitle={n.secondary ? <span lang={n.secondaryLang}>{n.secondary}</span> : undefined}
      footer={
        <>
          <ToolbarButton icon={ExternalLink} href={EGRAMSWARAJ} external>{t("openEgs")}</ToolbarButton>
          <ToolbarButton icon={ExternalLink} href={JOBS_SCHEME} external>{t("openNrega")}</ToolbarButton>
        </>
      }
    >
      {given !== null && given > 0 && (
        <p className="ftp-body">
          {used !== null
            ? t("fundsSentence", { given: money(given), spent: money(used), pct: pct((used / given) * 100) })
            : t("fundsNotReported", { given: money(given) })}
        </p>
      )}
      <DetailList
        rows={[
          { label: t("rowTaluk"), value: taluk ?? null },
          { label: t("rowPopulation"), value: gp.population ? f.number(gp.population) : null },
          { label: t("rowHouseholds"), value: gp.households ? f.number(gp.households) : null },
          { label: t("rowWater"), value: gp.waterCoverage == null ? null : pct(gp.waterCoverage) },
          { label: t("rowRoad"), value: gp.roadConnected == null ? null : gp.roadConnected ? t("yes") : t("no") },
          { label: t("rowMgnrega"), value: gp.mgnregaWorks == null ? null : f.number(gp.mgnregaWorks) },
          { label: t("rowUpdated"), value: updated },
          { label: t("rowSource"), value: gp.source ?? null },
        ]}
      />
    </DetailSheet>
  );
}
