/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Helplines & your rights: whom do I call, and what are my rights?
//   title and "call 112" → the numbers, grouped by need; a row calls the
//   number → the rights as rows; one opens in a sheet with 3 steps, the law
//   and the links → this month's tips, only when there are any → news.
//
// Tips come from /api/ai/citizen-tips (written by AI, and marked so); they
// are shown as written.
"use client";

import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import { KINDS, RightSheet, getHelplines, getRights, type Right } from "@/components/district/civic/CitizenParts";
import { PhoneRow, Row, Rows } from "@/components/services-2/rows";
import PageEnd from "@/components/services-1/PageEnd";
import { useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { citizenTipsUrl } from "@/lib/page-queries";

interface CitizenTip {
  category: string;
  title: string;
  description: string;
}

/** Tips shown before "Show all". */
const TIPS_SHOWN = 5;

export default function CitizenCornerPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_citizen-corner");
  const mt = useModuleText();
  const f = useFormat();
  const { data: tipsData } = useQuery(
    apiQuery<{ tips?: CitizenTip[]; month?: number | null; year?: number | null }>(citizenTipsUrl(state, district)),
  );
  const [right, setRight] = useState<Right | null>(null);
  const closeRight = useCallback(() => setRight(null), []);

  const helplines = getHelplines(state);
  const rights = getRights(state, district);
  const tips = useShowAll(tipsData?.tips ?? [], TIPS_SHOWN);
  // Mid-month date so the IST month is right in every time zone.
  const period =
    tipsData?.month && tipsData.year ? f.date(Date.UTC(tipsData.year, tipsData.month - 1, 15), { month: "long", year: "numeric" }) : null;

  return (
    <ModulePage>
      <PageHeader title={mt.label("citizen-corner")} description={t.rich("answer", { b: (c) => <strong>{c}</strong> })} />

      {KINDS.map((kind) => (
        <Section key={kind} title={t(`kinds.${kind}`)}>
          <Rows label={t(`kinds.${kind}`)}>
            {helplines
              .filter((h) => h.kind === kind)
              .map((h) => {
                const name = t(`helplines.${h.key}.name`);
                return <PhoneRow key={h.key} name={name} sub={t(`helplines.${h.key}.when`)} number={h.number} ariaLabel={t("callAria", { name, number: h.number })} />;
              })}
          </Rows>
          {kind !== "care" && (
            <p className="ftp-body ftp-prose" style={{ marginTop: 12, color: "var(--ftp-text-2)" }}>{t(kind === "emergency" ? "sayEmergency" : "sayOther")}</p>
          )}
        </Section>
      ))}

      <Section title={t("rightsTitle")}>
        <Rows label={t("rightsTitle")}>
          {rights.map((r) => (
            <Row key={r.id} title={t(`rights.${r.id}.title`)} sub={t(`rights.${r.id}.desc`, { body: r.body ?? "" })} onOpen={() => setRight(r)} />
          ))}
        </Rows>
      </Section>

      {tips.rows.length > 0 && (
        <Section title={t("tipsTitle")}>
          <p className="ftp-body" style={{ marginBottom: 12, color: "var(--ftp-text-2)" }}>
            {period && <>{t("tipsFor", { period })}. </>}
            {t("tipsNote")}
          </p>
          <Rows label={t("tipsTitle")}>
            {tips.rows.map((tip) => (
              <Row key={tip.title} title={tip.title} titleLang="en" sub={tip.description} subLang="en" />
            ))}
          </Rows>
          {tips.button}
        </Section>
      )}

      <PageEnd module="citizen-corner" locale={locale} state={state} district={district} />

      <RightSheet r={right} onClose={closeRight} base={`/${locale}/${state}/${district}`} />
    </ModulePage>
  );
}
