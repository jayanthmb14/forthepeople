/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// How to bid — the digital signature, the bid security and the papers a
// first-time bidder needs, then the open tenders kept for small firms and
// startups, when there are any.
"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ModulePage, PageHeader, Section } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import TenderRows from "@/components/tenders/TenderRows";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { tenderList } from "@/lib/page-queries";

const PARTS = [
  { key: "dsc", lines: ["l1", "l2", "l3", "l4"] },
  { key: "emd", lines: ["l1", "l2", "l3", "l4", "l5"] },
  { key: "checklist", lines: ["l1", "l2", "l3", "l4", "l5"] },
] as const;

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
        {PARTS.map((p) => (
          <Section key={p.key} title={t(`apply.${p.key}.title`)}>
            <ul className="ftp-body" style={{ margin: 0, paddingInlineStart: 20, listStyle: "disc", display: "grid", gap: 6, maxWidth: "72ch" }}>
              {p.lines.map((l) => (
                <li key={l}>{t(`apply.${p.key}.${l}`)}</li>
              ))}
            </ul>
          </Section>
        ))}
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
