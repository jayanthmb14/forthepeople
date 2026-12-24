/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// How tenders work — the five steps of a tender as a numbered list, then
// the longer explainer in closed sections (the wording comes from the
// database through /api/tenders/how-it-works).
"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ModulePage, PageHeader, Section, LoadingShell, ErrorBlock } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import HowTenderWorks, { type ExplainerSection } from "@/components/tenders/HowTenderWorks";
import { useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { howTendersWorkUrl } from "@/lib/page-queries";

const STEPS = ["publish", "bid", "open", "award", "build"] as const;

export default function HowItWorksPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state: stateSlug, district: districtSlug } = use(params);
  const t = useTranslations("page_tenders");
  const mt = useModuleText();
  const { data, isLoading, error } = useQuery(apiQuery<{ sections: ExplainerSection[] }>(howTendersWorkUrl));

  return (
    <ModuleErrorBoundary moduleName={mt.label("tenders")}>
      <ModulePage>
        <PageHeader title={t("how.title")} description={t("how.description")} backHref={`/${locale}/${stateSlug}/${districtSlug}/tenders`} backLabel={t("backToTenders")} />

        <ol style={{ margin: 0, paddingInlineStart: 24, listStyle: "decimal", display: "grid", gap: 12, maxWidth: "72ch" }}>
          {STEPS.map((k) => (
            <li key={k} className="ftp-title">
              {t(`how.steps.${k}.title`)}
              <p className="ftp-body" style={{ fontWeight: 400 }}>{t(`how.steps.${k}.body`)}</p>
            </li>
          ))}
        </ol>

        {isLoading && <LoadingShell rows={4} />}
        {error && <ErrorBlock message={t("how.loadError")} />}
        {data && data.sections.length > 0 && (
          <Section title={t("how.more")}>
            <HowTenderWorks sections={data.sections} />
          </Section>
        )}

        <div style={{ marginTop: 24 }}>
          <PageActions locale={locale} district={districtSlug} moduleSlug="tenders" compare={false} />
        </div>
      </ModulePage>
    </ModuleErrorBoundary>
  );
}
