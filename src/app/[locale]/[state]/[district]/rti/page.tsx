/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// RTI replies: do offices here answer RTI letters, and in time?
//   one sentence (sent, answered, waiting) → one row per office, most letters
//   figures: the 30-day rule. For every district: what the law gives you
//   after you send a letter, and the two places to go.
// Data: useRTI() → stats, added up in src/lib/civic/rti.ts.
"use client";

import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { BookOpen, CircleCheck, Clock, Hourglass, Landmark, PenLine, Send } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { Card, CardGrid, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Pill, Section, useShowAll } from "@/components/district/ui";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { Ring } from "@/components/district/visuals";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { ActionLink, SheetBlock, SheetSmall } from "@/components/services-2/kit";
import { CARD_COLS, LinkCard } from "@/components/services-2/cards";
import { officeIcon } from "@/components/services-2/kind-icons";
import { Row, Rows } from "@/components/services-2/rows";
import { useSourceName } from "@/hooks/useSourceName";
import { useRTI } from "@/hooks/useRealtimeData";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { REPLY_DAYS, officeTotals, type RtiRow } from "@/lib/civic/rti";
import { getStateConfig } from "@/lib/constants/state-config";

const FIRST_SHOWN = 8;

function RTIPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_rti");
  const sourceName = useSourceName();
  const f = useFormat();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const askHref = `/${locale}/${state}/${district}/file-rti`;
  const config = getStateConfig(state, district);
  const { data, isLoading, error } = useRTI(district, state);
  const [openName, setOpenName] = useState<string | null>(null);
  const closeSheet = useCallback(() => setOpenName(null), []);

  const { year, months, rows, offices } = officeTotals((data?.data?.stats ?? []) as RtiRow[]);
  const list = useShowAll(offices, FIRST_SHOWN);
  const open = offices.find((o) => o.office === openName) ?? null;
  const openRows = rows.filter((r) => r.department === openName).sort((a, b) => (b.month ?? 0) - (a.month ?? 0));

  const days = (n: number) => t("daysValue", { days: f.number(n, { maximumFractionDigits: 0 }) });
  const month = (m: number) => f.date(Date.UTC(year ?? 2000, m - 1, 15), { month: "long", timeZone: "UTC" });
  // "2024", "January 2024" or "January to March 2024".
  const period =
    months.length === 0 || months.length === 12
      ? String(year)
      : months.length === 1
        ? t("oneMonth", { month: month(months[0]), year: String(year) })
        : t("monthRange", { from: month(months[0]), to: month(months[months.length - 1]), year: String(year) });

  const total = (k: "filed" | "answered" | "waiting") => offices.reduce((s, o) => s + o[k], 0);
  const sum = (k: "filed" | "answered" | "waiting") => f.number(total(k));
  const letters = total("filed");
  const replies = total("answered");
  const timed = offices.filter((o) => o.avgDays !== null);
  const late = timed.filter((o) => (o.avgDays ?? 0) > REPLY_DAYS).length;
  const bold = (c: React.ReactNode) => <strong>{c}</strong>;

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("rti")}
        description={
          isLoading ? undefined : offices.length === 0 ? (
            t("answerNone")
          ) : (
            <>
              {t.rich("explain", { period, district: districtName, filed: sum("filed"), disposed: sum("answered"), pending: sum("waiting"), b: bold })}{" "}
              {timed.length > 0 &&
                (late > 0 ? t.rich("explainSlow", { over: late, n: timed.length, b: bold }) : t("explainOnTime", { n: timed.length }))}
            </>
          )
        }
        freshness={offices.length > 0 && data?.meta?.lastUpdated ? { asOf: data.meta.lastUpdated } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {offices.length > 0 && (
        <Section title={t("officesTitle", { period })}>
          {letters > 0 && replies <= letters && (
            <Card style={{ marginBottom: 12 }}>
              <Ring beside size={88} pct={(replies / letters) * 100} label={t("answeredShare")} />
            </Card>
          )}
          <Rows label={t("officesTitle", { period })}>
            {list.rows.map((o) => (
              <Row
                key={o.office}
                media={<IconChip icon={officeIcon({ name: o.office })} size={36} />}
                title={o.office}
                titleLang="en"
                sub={`${t("cardAnswered", { answered: f.number(o.answered), sent: f.number(o.filed) })} · ${t("cardWaiting", { n: o.waiting, count: f.number(o.waiting) })}`}
                aside={
                  o.avgDays === null ? undefined : (
                    <Pill tone={o.avgDays > REPLY_DAYS ? "danger" : "live"}>{days(o.avgDays)}</Pill>
                  )
                }
                onOpen={() => setOpenName(o.office)}
              />
            ))}
          </Rows>
          {list.button}
        </Section>
      )}

      <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />

      <Section title={t("askTitle")}>
        <CardGrid cols={CARD_COLS}>
          <LinkCard icon={PenLine} title={t("fileRti")} sub={t("fileRtiSub")} hint={t("fileRtiHint")} href={askHref} />
          {config?.rtiPortalUrl && (
            <LinkCard icon={Landmark} title={sourceName(config.stateInformationCommission)} sub={t("commissionSub")} hint={t("openSite")} href={config.rtiPortalUrl} />
          )}
        </CardGrid>
      </Section>

      <TopicNext locale={locale} state={state} district={district} topic="rti" />
      <PageEnd module="rti" locale={locale} state={state} district={district} />

      {open && (
        <DetailSheet
          open
          onClose={closeSheet}
          icon={officeIcon({ name: open.office })}
          title={open.office}
          titleLang="en"
          subtitle={period}
          footer={<ActionLink href={askHref} primary>{t("askOffice")}</ActionLink>}
        >
          <DetailList
            rows={[
              { icon: Send, label: t("tileFiled"), value: f.number(open.filed) },
              { icon: CircleCheck, label: t("tileDisposed"), value: f.number(open.answered) },
              { icon: Hourglass, label: t("tilePending"), value: f.number(open.waiting) },
              { icon: Clock, label: t("tileDays"), value: open.avgDays === null ? null : days(open.avgDays) },
              { icon: BookOpen, label: t("source"), value: openRows.find((r) => r.source)?.source ?? null },
            ]}
          />
          {openRows.length > 1 && (
            <SheetBlock title={t("sheetMonths")}>
              <Rows>
                {openRows.map((r) => (
                  <Row
                    key={r.id}
                    title={r.month ? month(r.month) : String(r.year)}
                    sub={t("monthRow", { filed: f.number(r.filed), disposed: f.number(r.disposed), pending: f.number(r.pending) })}
                    aside={r.avgDays === null ? undefined : days(r.avgDays)}
                  />
                ))}
              </Rows>
            </SheetBlock>
          )}
          <SheetSmall>{t("sheetLimit")}</SheetSmall>
        </DetailSheet>
      )}
    </ModulePage>
  );
}

export default function RTIPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("rti")}>
      <RTIPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
