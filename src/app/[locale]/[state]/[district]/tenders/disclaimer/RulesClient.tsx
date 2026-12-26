/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Tenders: legal notice in full — the clauses for all of India, then those
// for this state (from the database, English only: the official version).
// Data: /api/tenders/disclaimer/<state>.
"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Card, ModulePage, PageHeader, Section, LoadingShell, EmptyState } from "@/components/district/ui";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import Markdown from "@/components/tenders/markdown";
import { useModuleText, usePlaceText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { tenderRulesUrl } from "@/lib/page-queries";

interface Clause {
  slug: string;
  title: string;
  bodyMd: string;
}

const SUPPORT = "support@forthepeople.in";

export default function TenderDisclaimerPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state: stateSlug, district: districtSlug } = use(params);
  const t = useTranslations("page_tenders");
  const uiLocale = useLocale();
  const mt = useModuleText();
  const place = usePlaceText();
  const { data, isLoading, error } = useQuery(apiQuery<{ universal: Clause[]; stateSpecific: Clause[] }>(tenderRulesUrl(stateSlug)));

  const mail = (subject: string) =>
    function MailLink(c: React.ReactNode) {
      return <a href={`mailto:${SUPPORT}?subject=${encodeURIComponent(subject)}`} style={{ color: "var(--ftp-brand)", textDecoration: "underline" }}>{c}</a>;
    };
  const stateName = place.state(stateSlug, stateSlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));
  const groups = [
    { title: t("legalPage.general"), clauses: data?.universal ?? [] },
    { title: t("legalPage.stateSpecific", { state: stateName }), clauses: data?.stateSpecific ?? [] },
  ].filter((g) => g.clauses.length > 0);

  return (
    <ModuleErrorBoundary moduleName={mt.label("tenders")}>
      <ModulePage>
        <PageHeader
          title={t("legalPage.title")}
          description={uiLocale !== "en" ? t("disclaimer.englishOnly") : undefined}
          backHref={`/${locale}/${stateSlug}/${districtSlug}/tenders`}
          backLabel={t("backToTenders")}
        />
        {isLoading && <LoadingShell rows={4} />}
        {error && !isLoading && <p className="ftp-body" role="alert">{t.rich("legalPage.loadError", { mail: mail("Tenders disclaimer load failure"), email: SUPPORT })}</p>}
        {data && groups.length === 0 && <EmptyState title={t("legalPage.empty")} />}
        {groups.map((g) => (
          <Section key={g.title} title={g.title}>
            <Card>
            <div lang="en" style={{ display: "grid", gap: 16 }}>
              {g.clauses.map((c) => (
                <article key={c.slug}>
                  <h3 className="ftp-title">{c.title}</h3>
                  <Markdown text={c.bodyMd} />
                </article>
              ))}
            </div>
            </Card>
          </Section>
        ))}
        <p className="ftp-body" style={{ marginTop: 24, maxWidth: "72ch" }}>
          {t.rich("legalPage.grievance", { s: (c) => <strong>{c}</strong>, mail: mail("Takedown Request: Tenders disclaimer"), email: SUPPORT })}
        </p>
      </ModulePage>
    </ModuleErrorBoundary>
  );
}
