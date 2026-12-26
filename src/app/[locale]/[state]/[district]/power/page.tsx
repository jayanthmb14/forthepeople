/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Power cuts — is the power off in my area now, or will it be soon?
//
//   header   the answer: how many cuts are on now, and where the next one is
//   list     one row per notice: area, when, why; on now first, then coming
//            up, then past ones; a row opens the notice with its source
//   ask      the electricity company, always: it is the answer where we hold
//            no notices
//
// Data: the 30 newest notices of the electricity company (/api/data/power).
// The status is worked out against the reader's clock (src/lib/civic/
// outages.ts). Area names, reasons and sources stay as published. Words come
// from "page_power".
"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarClock, Check, CircleHelp, PlugZap, ZapOff, type LucideIcon } from "lucide-react";
import { useDistrictData } from "@/hooks/useDistrictData";
import { ModulePage, PageHeader, Section, LoadingShell, ErrorBlock, EmptyState, IconChip, Pill, useShowAll, type Tone } from "@/components/district/ui";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { ActionLink, SearchBox, SheetSmall, useNow } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { matches, usePlaceName } from "@/components/services-1/kit";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { getStateConfig } from "@/lib/constants/state-config";
import { hoursOf, kindOf, sortOutages, type Outage } from "@/lib/civic/outages";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";

/** A longer list than this also gets a search box. */
const SEARCH_FROM = 10;

/** Each state of a notice: its picture and its colour. */
const STATUS_LOOK: Record<"now" | "soon" | "over" | "unclear", { icon: LucideIcon; tone: Tone }> = {
  now: { icon: ZapOff, tone: "danger" },
  soon: { icon: CalendarClock, tone: "warn" },
  over: { icon: Check, tone: "neutral" },
  unclear: { icon: CircleHelp, tone: "neutral" },
};

const num = (c: React.ReactNode) => <strong className="ftp-num">{c}</strong>;

function PowerPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_power");
  const f = useFormat();
  const mt = useModuleText();
  const place = usePlaceName();
  const districtName = useDistrictName(state, district);
  const { missing, why } = useNotCollected("power", state, district);
  const now = useNow();
  const { data, isLoading, error } = useDistrictData<Outage[]>("power", district, state);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const day = (iso: string) => f.date(iso, { day: "numeric", month: "short" });
  const dayYear = (iso: string) => f.date(iso, { day: "numeric", month: "short", year: "numeric" });
  const clock = (iso: string) => f.time(iso, { hour: "numeric", minute: "2-digit" });
  const hours = (o: Outage) => {
    const h = hoursOf(o);
    return h === null ? null : t("hours", { count: h, n: f.number(h, { maximumFractionDigits: 1 }) });
  };
  /** "24 Mar, 9:00 am to 5:00 pm" / "From 24 Mar, 9:00 am". */
  const span = (o: Outage) => {
    const from = { day: day(o.startTime), start: clock(o.startTime) };
    if (!o.endTime) return t("span.from", from);
    return day(o.endTime) === from.day ? t("span.sameDay", { ...from, end: clock(o.endTime) }) : t("span.twoDays", { ...from, endDay: day(o.endTime), end: clock(o.endTime) });
  };

  const all = sortOutages(data?.data ?? [], now);
  const onNow = all.filter((x) => x.status === "now");
  const soon = all.filter((x) => x.status === "soon");
  const list = useShowAll(all.filter((x) => matches(query, x.o.area, x.o.reason)), 8);
  const open = all.find((x) => x.o.id === openId) ?? null;
  // The day we added the newest notice.
  const newest = all.reduce<string | null>((max, { o }) => {
    const at = o.createdAt ?? o.startTime;
    return !max || at > max ? at : max;
  }, null);
  const sc = getStateConfig(state, district);
  const company = sc?.discomPortalUrl ? { name: sc.discomName, fullName: sc.discomFullName, href: sc.discomPortalUrl } : null;

  const answer =
    all.length > 0 && now ? (
      <>
        {onNow.length > 0 ? t.rich("answer.now", { count: onNow.length, n: f.number(onNow.length), district: districtName, num }) : t("answer.noneNow", { district: districtName })}
        {soon.length > 0 && <> {t("answer.next", { count: soon.length, n: f.number(soon.length), area: soon[0].o.area, day: day(soon[0].o.startTime) })}</>}
      </>
    ) : missing ? (
      why
    ) : undefined;

  return (
    <ModulePage>
      <PageHeader
        about={missing ? null : undefined}
        title={mt.label("power")}
        description={answer}
        freshness={newest ? { asOf: newest } : undefined}
        source={all.length > 0 && company ? { label: company.name, href: company.href } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {all.length > 0 && (
        <>
          <Section title={t("list.title")}>
            {all.length > SEARCH_FROM && (
              <div style={{ marginBottom: 12 }}>
                <SearchBox id="power-search" label={t("list.searchLabel")} value={query} onChange={setQuery} />
              </div>
            )}
            {list.rows.length === 0 ? (
              <EmptyState title={t("list.noMatch", { query })} />
            ) : (
              <Rows label={t("list.title")}>
                {list.rows.map(({ o, status }) => (
                  <Row
                    key={o.id}
                    longTitle
                    media={<IconChip icon={STATUS_LOOK[now ? status : "unclear"].icon} size={36} />}
                    title={o.area}
                    titleLang={place(o.area).lang}
                    sub={[span(o), o.reason].filter(Boolean).join(" · ")}
                    aside={now ? <Pill {...STATUS_LOOK[status]}>{t(`status.${status}`)}</Pill> : undefined}
                    onOpen={() => setOpenId(o.id)}
                  />
                ))}
              </Rows>
            )}
            {list.button}
            <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />
          </Section>
          <div style={{ marginTop: 24 }}>
            <AIInsightCard module="power" district={district} />
          </div>
        </>
      )}

      {missing && all.length === 0 && (
        <NotCollected
          topic="power"
          state={state}
          district={district}
          portals={company ? [{ icon: PlugZap, title: company.fullName, titleLang: place(company.fullName).lang, sub: t("who.sub", { district: districtName }), href: company.href }] : []}
        />
      )}
      {!isLoading && all.length > 0 && company && (
        <Section title={t("who.title")}>
          <Rows label={t("who.title")}>
            <Row media={<IconChip icon={PlugZap} size={36} />} title={company.fullName} titleLang={place(company.fullName).lang} sub={t("who.sub", { district: districtName })} href={company.href} />
          </Rows>
        </Section>
      )}

      {!isLoading && <TopicNext locale={locale} state={state} district={district} topic="power" />}
      {!isLoading && (
        <PageEnd
          module="power"
          locale={locale}
          state={state}
          district={district}
          compare={all.length > 0}
          shareText={all.length > 0 ? t("share", { district: districtName, now: onNow.length, soon: soon.length }) : mt.label("power")}
        />
      )}

      <DetailSheet
        open={open !== null}
        onClose={() => setOpenId(null)}
        icon={open ? STATUS_LOOK[open.status].icon : undefined}
        title={open?.o.area ?? ""}
        titleLang={open ? place(open.o.area).lang : undefined}
        subtitle={open ? t(`status.${open.status}`) : undefined}
        footer={company ? <ActionLink href={company.href} primary newTab>{t("sheet.site", { company: company.name })}</ActionLink> : undefined}
      >
        {open && (
          <>
            <DetailList
              rows={[
                { label: t("sheet.from"), value: `${dayYear(open.o.startTime)}, ${clock(open.o.startTime)}` },
                { label: t("sheet.to"), value: open.o.endTime ? `${dayYear(open.o.endTime)}, ${clock(open.o.endTime)}` : t("sheet.noEnd") },
                { label: t("sheet.length"), value: hours(open.o) },
                { label: t("sheet.reason"), value: open.o.reason },
                { label: t("sheet.kind"), value: kindOf(open.o) ? t(`kind.${kindOf(open.o)!}`) : open.o.type },
                { label: t("sheet.source"), value: open.o.source },
                { label: t("sheet.added"), value: open.o.createdAt ? dayYear(open.o.createdAt) : null },
              ]}
            />
            <SheetSmall>{t("sheet.note")}</SheetSmall>
          </>
        )}
      </DetailSheet>
    </ModulePage>
  );
}

export default function PowerPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("power")}>
      <PowerPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
