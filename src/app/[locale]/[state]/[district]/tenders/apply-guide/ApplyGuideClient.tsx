/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// How to bid — three cards for a first-time bidder: the digital signature,
// the bid security and the papers, each line with its icon; then the open tenders kept for small firms and
// startups, when there are any.
"use client";

import { use } from "react";
import { Award, BadgeCheck, Banknote, Building2, ChartColumn, Clock, FileSpreadsheet, FileText, FolderCheck, IdCard, IndianRupee, Landmark, Lock, Monitor, ShieldCheck, Signature, type LucideIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ModulePage, PageHeader, Section } from "@/components/district/ui";
import { ChartCard } from "@/components/district/visuals";
import { PageActions } from "@/components/district/page-kit";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import TenderRows from "@/components/tenders/TenderRows";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { tenderList } from "@/lib/page-queries";

const PARTS: { key: string; icon: LucideIcon; lines: [string, LucideIcon][] }[] = [
  { key: "dsc", icon: Signature, lines: [["l1", ShieldCheck], ["l2", IndianRupee], ["l3", Clock], ["l4", Building2]] },
  { key: "emd", icon: Banknote, lines: [["l1", FileText], ["l2", Lock], ["l3", Landmark], ["l4", Monitor]] },
  { key: "checklist", icon: FolderCheck, lines: [["l1", IdCard], ["l2", ChartColumn], ["l3", Award], ["l4", BadgeCheck], ["l5", FileSpreadsheet]] },
];

export default function ApplyGuidePage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state: stateSlug, district: districtSlug } = use(params);
  const t = useTranslations("page_tenders");
  const mt = useModuleText();
  const districtName = useDistrictName(stateSlug, districtSlug);
  const base = `/${locale}/${stateSlug}/${districtSlug}/tenders`;
  const { data } = useQuery({ ...apiQuery(tenderList(districtSlug)), staleTime: 0 }); // which bids are open changes by the minute
  const kept = (data?.tenders ?? []).filter((x) => x.mseReserved || x.startupExempt);

  return (
    <ModuleErrorBoundary moduleName={mt.label("tenders")}>
      <ModulePage>
        <PageHeader title={t("apply.title")} description={t("apply.description")} backHref={base} backLabel={t("backToTenders")} />
        <div className="ftp-grid" style={{ "--ftp-grid-min": "300px" } as React.CSSProperties}>
          {PARTS.map((p) => (
            <ChartCard key={p.key} icon={p.icon} title={t(`apply.${p.key}.title`)}>
              <ul className="ftp-body" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
                {p.lines.map(([l, Icon]) => (
                  <li key={l} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <Icon size={18} aria-hidden style={{ flexShrink: 0, marginTop: 2, color: "var(--hue)" }} />
                    <span>{t(`apply.${p.key}.${l}`)}</span>
                  </li>
                ))}
              </ul>
            </ChartCard>
          ))}
        </div>
        {kept.length > 0 && (
          <Section title={t("apply.kept", { district: districtName })}>
            <TenderRows tenders={kept} base={base} label={t("apply.kept", { district: districtName })} />
          </Section>
        )}
        <p className="ftp-body" style={{ marginTop: 24, maxWidth: "72ch", color: "var(--ftp-text-2)" }}>{t("apply.notLegalAdvice")}</p>
        <div style={{ marginTop: 24 }}>
          <PageActions locale={locale} district={districtSlug} moduleSlug="tenders" compare={false} />
        </div>
      </ModulePage>
    </ModuleErrorBoundary>
  );
}
