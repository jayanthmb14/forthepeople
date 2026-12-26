/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Marks on tenders — tenders whose published facts differ from what a
// public rule expects, grouped by rule. Only facts, never accusations.
// Data: /api/tenders/<district>/transparency.
"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { IconChip, ModulePage, PageHeader, Section, LoadingShell, ErrorBlock } from "@/components/district/ui";
import { LevelTitle } from "@/components/district/pictures";
import { PageActions } from "@/components/district/page-kit";
import { Row, Rows } from "@/components/services-2/rows";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { flagIcon, purchaseIcon } from "@/components/tenders/icons";
import { useMoney } from "@/components/money/useMoney";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { tendersUrl } from "@/lib/page-queries";

interface MarkedTender {
  tenderId: string;
  title: string;
  factualStatement: string;
  authority: string;
  value: string | null;
}
interface TransparencyResponse {
  flagGroups: Record<string, MarkedTender[]>;
  totalTenders: number;
  /** False until the check has run: then no tender is marked either way. */
  flagsChecked?: boolean;
}

export default function TransparencyPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state: stateSlug, district: districtSlug } = use(params);
  const t = useTranslations("page_tenders");
  const mt = useModuleText();
  const m = useMoney();
  const districtName = useDistrictName(stateSlug, districtSlug);
  const { data, isLoading, error } = useQuery(apiQuery<TransparencyResponse>(tendersUrl(districtSlug, "transparency")));

  const base = `/${locale}/${stateSlug}/${districtSlug}/tenders`;
  const groups = Object.entries(data?.flagGroups ?? {}).sort((a, b) => b[1].length - a[1].length);
  const marked = new Set(groups.flatMap(([, rows]) => rows.map((r) => r.tenderId))).size;

  // "None marked" only after the check has run.
  const noneMarked = data && (data.flagsChecked === false && data.totalTenders > 0 ? t("transparency.unchecked") : t("transparency.none", { district: districtName }));

  return (
    <ModuleErrorBoundary moduleName={mt.label("tenders")}>
      <ModulePage>
        <PageHeader
          title={t("transparency.title")}
          description={marked > 0 ? t("transparency.answer", { n: marked, total: data?.totalTenders ?? 0, district: districtName }) : noneMarked}
          backHref={base}
          backLabel={t("backToTenders")}
        />
        {isLoading && <LoadingShell rows={3} />}
        {error && <ErrorBlock message={t("transparency.loadError")} />}
        {groups.map(([type, rows]) => {
          const name = t.has(`flagTitle.${type}`) ? t(`flagTitle.${type}`) : type;
          return (
            <Section key={type} title={<LevelTitle icon={flagIcon(type)}>{name}</LevelTitle>}>
              {t.has(`method.${type}`) && <p className="ftp-body" style={{ marginBottom: 12, maxWidth: "72ch" }}>{t(`method.${type}`)}</p>}
              <Rows label={name}>
                {rows.map((r) => (
                  <Row
                    key={r.tenderId}
                    media={<IconChip icon={purchaseIcon(r.title)} size={36} />}
                    href={`${base}/${r.tenderId}`}
                    title={r.title}
                    titleLang="en"
                    sub={`${r.authority} · ${r.factualStatement}`}
                    subLang="en"
                    aside={Number(r.value) > 0 ? m.short(r.value) : undefined}
                  />
                ))}
              </Rows>
            </Section>
          );
        })}
        <p className="ftp-body" style={{ marginTop: 24, maxWidth: "72ch", color: "var(--ftp-text-2)" }}>{t("detail.flagsIntro")}</p>
        <div style={{ marginTop: 24 }}>
          <PageActions locale={locale} district={districtSlug} moduleSlug="tenders" compare={false} />
        </div>
      </ModulePage>
    </ModuleErrorBoundary>
  );
}
