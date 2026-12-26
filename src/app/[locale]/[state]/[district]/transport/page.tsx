/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Buses & trains — which bus or train can I take, and when does it leave?
//
//   header   the answer: how many routes and trains are listed here
//   lists    buses, then trains, one row each: where it goes, how often, when
//            it leaves; a row opens the stops, the fare and the official site
//   check    the bus company and the railway's live train status, always: they
//            are the answer where we hold no routes
//
// Rows carry no date and are not a full timetable; the page says so and
// links to the live train status. Operators, bus types, places and train
// names are data and stay as published; a stored "--" is not a time
// (src/lib/civic/timetable.ts). Words come from "page_transport".
"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { Bus, TrainFront } from "lucide-react";
import { useTransport } from "@/hooks/useRealtimeData";
import type { BusRoute, TrainSchedule } from "@/hooks/useRealtimeData";
import { ModulePage, PageHeader, Section, LoadingShell, ErrorBlock, EmptyState, IconChip, useShowAll } from "@/components/district/ui";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { ActionLink, SearchBox, SheetSmall, mapsUrl } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { matches, usePlaceName } from "@/components/services-1/kit";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { getStateConfig } from "@/lib/constants/state-config";
import { amountOf, givenTime, runningDays } from "@/lib/civic/timetable";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";

const NTES = "https://enquiry.indianrail.gov.in/mntes/";

/** More rows than this also get a search box. */
const SEARCH_FROM = 10;

const num = (c: React.ReactNode) => <strong className="ftp-num">{c}</strong>;

type Open = { bus: BusRoute; train?: undefined } | { train: TrainSchedule; bus?: undefined } | null;

function TransportPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_transport");
  const f = useFormat();
  const mt = useModuleText();
  const place = usePlaceName();
  const districtName = useDistrictName(state, district);
  const { missing, why } = useNotCollected("transport", state, district);
  const { data, isLoading, error } = useTransport(district, state);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Open>(null);

  const buses = (data?.data?.buses ?? []).filter((r) => r.active);
  const trains = data?.data?.trains ?? [];
  const any = buses.length + trains.length > 0;
  const busList = useShowAll(buses.filter((r) => matches(query, r.origin, r.destination, r.via, r.routeNumber, r.operator)), 8);
  const trainList = useShowAll(trains.filter((r) => matches(query, r.trainName, r.trainNumber, r.origin, r.destination, r.stationName)), 8);

  const rupees = (n: number) => f.number(n, { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const route = (r: { origin: string; destination: string }) => t("route", { from: r.origin, to: r.destination });
  const list = (parts: Array<string | null | undefined | false>) => parts.filter(Boolean).join(" · ");
  /** "30 min" → "every 30 min" in the page language; other wordings as published. */
  const every = (text: string) => {
    const a = amountOf(text);
    return a ? t(a.unit === "min" ? "every.min" : "every.hours", { n: f.number(a.n) }) : text;
  };
  const length = (text: string) => {
    const a = amountOf(text);
    return a ? t(a.unit === "min" ? "length.min" : "length.hours", { n: f.number(a.n) }) : text;
  };
  /** "every day" / "Monday and Tuesday" (1 Jan 2024 was a Monday). */
  const days = (tr: TrainSchedule) => {
    const on = runningDays(tr.daysOfWeek);
    if (on.length === 7) return t("everyDay");
    return new Intl.ListFormat(f.intl, { style: "short", type: "unit" }).format(on.map((i) => f.date(new Date(Date.UTC(2024, 0, 1 + i, 6, 30)), { weekday: "short" })));
  };
  const leaves = (time: string | null | undefined) => (givenTime(time) ? t("leaves", { time: givenTime(time)! }) : null);
  const arrives = (time: string | null | undefined) => (givenTime(time) ? t("arrives", { time: givenTime(time)! }) : null);

  // The state transport corporation's site, only for its own routes.
  const sc = getStateConfig(state, district);
  const corporation = (sc?.stateTransportName ?? "").split("/").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const siteOf = (operator: string) => (corporation.some((n) => operator.toLowerCase().includes(n)) ? sc?.stateTransportUrl ?? null : null);

  const { bus, train } = open ?? {};

  return (
    <ModulePage>
      <PageHeader
        about={missing ? null : undefined}
        title={mt.label("transport")}
        description={
          any
            ? t.rich(buses.length === 0 ? "answer.trains" : trains.length === 0 ? "answer.buses" : "answer.both", {
                buses: buses.length,
                busesN: f.number(buses.length),
                trains: trains.length,
                trainsN: f.number(trains.length),
                district: districtName,
                num,
              })
            : missing
              ? why
              : undefined
        }
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {any && (
        <>
          {buses.length + trains.length > SEARCH_FROM && (
            <SearchBox id="transport-search" label={t("list.searchLabel")} value={query} onChange={setQuery} />
          )}
          {busList.rows.length + trainList.rows.length === 0 && <EmptyState title={t("list.noMatch", { query })} body={t("list.noMatchBody")} />}

          {busList.rows.length > 0 && (
            <Section title={t("list.buses")}>
              <Rows label={t("list.buses")}>
                {busList.rows.map((r) => (
                  <Row
                    key={r.id}
                    media={<IconChip icon={Bus} size={36} />}
                    title={route(r)}
                    titleLang={place(r.origin).lang}
                    sub={list([r.routeNumber, r.operator, r.via && t("via", { via: r.via }), r.frequency && every(r.frequency), r.fare ? rupees(r.fare) : null])}
                    aside={leaves(r.departureTime)}
                    onOpen={() => setOpen({ bus: r })}
                  />
                ))}
              </Rows>
              {busList.button}
            </Section>
          )}

          {trainList.rows.length > 0 && (
            <Section title={t("list.trains")}>
              <Rows label={t("list.trains")}>
                {trainList.rows.map((r) => (
                  <Row
                    key={r.id}
                    media={<IconChip icon={TrainFront} size={36} />}
                    title={r.trainName}
                    sub={list([r.trainNumber, route(r), days(r)])}
                    aside={leaves(r.departureTime) ?? arrives(r.arrivalTime)}
                    onOpen={() => setOpen({ train: r })}
                  />
                ))}
              </Rows>
              {trainList.button}
            </Section>
          )}

          <div style={{ marginTop: 24 }}>
            <AIInsightCard module="transport" district={district} />
          </div>
        </>
      )}

      {missing && !any && (
        <NotCollected
          topic="transport"
          state={state}
          district={district}
          rti={false}
          portals={[
            ...(sc?.stateTransportUrl ? [{ icon: Bus, title: sc.stateTransportFullName, titleLang: place(sc.stateTransportFullName).lang, sub: t("look.bus"), href: sc.stateTransportUrl }] : []),
            { icon: TrainFront, title: t("ntes"), sub: t("look.train"), href: NTES },
          ]}
        />
      )}
      {!isLoading && any && (
        <Section title={t("look.title")}>
          <Rows label={t("look.title")}>
            {sc?.stateTransportUrl && (
              <Row media={<IconChip icon={Bus} size={36} />} title={sc.stateTransportFullName} titleLang={place(sc.stateTransportFullName).lang} sub={t("look.bus")} href={sc.stateTransportUrl} />
            )}
            <Row media={<IconChip icon={TrainFront} size={36} />} title={t("ntes")} sub={t("look.train")} href={NTES} />
          </Rows>
        </Section>
      )}

      {any && <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />}
      {!isLoading && <TopicNext locale={locale} state={state} district={district} topic="transport" />}
      {!isLoading && (
        <PageEnd
          module="transport"
          locale={locale}
          state={state}
          district={district}
          compare={any}
          shareText={t("share", { district: districtName })}
        />
      )}

      <DetailSheet
        open={open !== null}
        onClose={() => setOpen(null)}
        icon={train ? TrainFront : Bus}
        title={bus ? route(bus) : train?.trainName ?? ""}
        titleLang={bus ? place(bus.origin).lang : undefined}
        subtitle={train ? route(train) : undefined}
        footer={
          bus ? (
            <>
              {siteOf(bus.operator) && <ActionLink href={siteOf(bus.operator)!} primary newTab>{t("sheet.operatorSite", { op: bus.operator })}</ActionLink>}
              <ActionLink href={mapsUrl(`${bus.origin}, ${districtName}`)} newTab>{t("sheet.map", { place: bus.origin })}</ActionLink>
            </>
          ) : train ? (
            <>
              <ActionLink href={NTES} primary newTab>{t("ntes")}</ActionLink>
              <ActionLink href={mapsUrl(`${train.stationName} railway station`)} newTab>{t("sheet.map", { place: train.stationName })}</ActionLink>
            </>
          ) : undefined
        }
      >
        {bus && (
          <DetailList
            rows={[
              { label: t("sheet.number"), value: bus.routeNumber },
              { label: t("sheet.operator"), value: bus.operator },
              { label: t("sheet.busType"), value: bus.busType },
              { label: t("sheet.stops"), value: bus.via },
              { label: t("sheet.leaves"), value: givenTime(bus.departureTime) },
              { label: t("sheet.howOften"), value: bus.frequency ? every(bus.frequency) : null },
              { label: t("sheet.journey"), value: bus.duration ? length(bus.duration) : null },
              { label: t("sheet.fare"), value: bus.fare ? rupees(bus.fare) : null },
            ]}
          />
        )}
        {train && (
          <DetailList
            rows={[
              { label: t("sheet.number"), value: train.trainNumber },
              { label: t("sheet.station"), value: train.stationName },
              { label: t("sheet.arrives"), value: givenTime(train.arrivalTime) },
              { label: t("sheet.leaves"), value: givenTime(train.departureTime) },
              { label: t("sheet.days"), value: days(train) },
            ]}
          />
        )}
        <SheetSmall>{t("sheet.checkNote")}</SheetSmall>
      </DetailSheet>
    </ModulePage>
  );
}

export default function TransportPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("transport")}>
      <TransportPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
