/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Police and safety (design v7): "How do I reach the police, and what do I
// do when something happens?"
//
//    PageHeader (how many stations, how many can be called; 112 as the one
//    button) → the stations as cards: the number calls, the name opens the
//    sheet → how to report a crime, and the helplines → recorded crime,
//    traffic fines and police posts, only where we hold figures → AI insight
//    → news → Share / Compare.
//
//  Honesty: which crime figures count as facts is decided in
//  src/lib/civic/crime-rows.ts (NCRB rows only; estimates never). Other rows
//  are listed closed, each with its source. The data API already drops rows
//  taken from news articles. Words: src/dictionaries/<locale>/page_police.json.
"use client";

import { use, useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Baby, BookUser, HeartHandshake, Laptop, Mail, MapPin, Phone } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleNews from "@/components/district/ModuleNews";
import { usePolice, type PoliceStation } from "@/hooks/useRealtimeData";
import { Card, CardGrid, EmptyState, ErrorBlock, LoadingShell, ModulePage, PageHeader, PrimaryButton, Section, ToolbarButton, useShowAll } from "@/components/district/ui";
import { HowItWorks } from "@/components/district/visuals";
import { DetailSheet, DetailList } from "@/components/district/DetailSheet";
import { mapsHref, telHref } from "@/components/accountability/AccountabilityKit";
import PoliceStaffing from "@/components/accountability/PoliceStaffing";
import { SearchBox } from "@/components/district/calm-parts";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import { LinkCard, PhoneCard } from "@/components/services-2/cards";
import { Row, RowFold } from "@/components/services-2/rows";
import { GlyphBarList } from "@/components/graphics/GlyphBarList";
import { CategoryGlyph } from "@/components/graphics/CategoryGlyph";
import { crimeGlyph } from "@/components/graphics/category-map";
import { crimeSummary, isEstimate } from "@/lib/civic/crime-rows";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { hasWomensLine } from "@/lib/civic/womens-line";
import { scriptLang } from "@/lib/utils/script-lang";
import { StationCard } from "./_parts/StationCard";
import { stationIcon } from "./_parts/station-icon";

/** Stations as stored: the API also sends the map point when we have it. */
type Station = PoliceStation & { lat?: number | null; lng?: number | null };

/** A station list or a yearly crime report older than this counts as old. */
const MAX_AGE_DAYS = 400;
/** Search appears when the list is longer than this. */
const SEARCH_FROM = 12;
const NCRB = { label: "NCRB", href: "https://ncrb.gov.in" };

/**
 * National helplines (fixed numbers, not district data). Women: 181 is the
 * national Women Helpline (MWCD), except in West Bengal; 1091 is only a police line in some states.
 * Checked 27 Sep 2026 — docs/DATA-FIXES-2026-09.md.
 */
const HELPLINES = [
  { key: "helpCyber", number: "1930", icon: Laptop },
  { key: "helpWomen", number: "181", icon: HeartHandshake },
  { key: "helpChild", number: "1098", icon: Baby },
] as const;

/**
 * NCRB / police names of crime types we can translate (lower case → key in
 * page_police.crimeTypes). Any other name is shown as published, in English.
 */
const CRIME_TYPE_KEY: Record<string, string> = {
  "ipc crimes total": "total",
  "total ipc crimes": "total",
  "ipc crimes": "total",
  "ipc crime": "total",
  "crimes against women": "women",
  "cyber crimes": "cyber",
  "cyber crime": "cyber",
  "property crimes": "property",
  "property crime": "property",
  theft: "theft",
  "theft & burglary": "theftBurglary",
  "theft and burglary": "theftBurglary",
  burglary: "burglary",
  "cheating & fraud": "cheating",
  "cheating and fraud": "cheating",
  robbery: "robbery",
  murder: "murder",
  "kidnapping & abduction": "kidnapping",
  "kidnapping and abduction": "kidnapping",
  "traffic violations": "traffic",
};

function PolicePageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_police");
  const f = useFormat();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const { data, isLoading, error } = usePolice(district, state);
  const [open, setOpen] = useState<Station | null>(null);
  // Stable, so the sheet's focus handling does not re-run on every render.
  const closeSheet = useCallback(() => setOpen(null), []);
  const [query, setQuery] = useState("");

  const num = (n: number) => f.number(n);
  const rupees = (n: number) => `₹${f.number(n, { maximumFractionDigits: 0 })}`;
  const pct = (share: number) => f.number(share, { style: "percent", maximumFractionDigits: 0 });
  /** A crime type in the reader's language when we know it; `lang` says when it stayed English. */
  const crimeName = (raw: string): { text: string; lang?: string } => {
    const key = CRIME_TYPE_KEY[raw.trim().toLowerCase()];
    return key ? { text: t(`crimeTypes.${key}`) } : { text: raw, lang: "en" };
  };
  const change = (then: number, now: number) =>
    now === then ? t("trendSame") : now > then ? t("trendUp", { pct: pct((now - then) / then) }) : t("trendDown", { pct: pct((then - now) / then) });

  const stations = useMemo(() => (data?.data?.stations ?? []) as Station[], [data]);
  const crime = useMemo(() => crimeSummary(data?.data?.crime ?? []), [data]);
  // Newest month first; estimates are never shown as facts.
  const traffic = (data?.data?.traffic ?? []).filter((tr) => !isEstimate(tr.source)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const estimates = crime.rest.filter((c) => isEstimate(c.source)).length;
  const lastUpdated = data?.meta?.lastUpdated ?? null;

  const withPhone = stations.filter((s) => telHref(s.phone)).length;
  const q = query.trim().toLowerCase();
  const matches = q ? stations.filter((s) => [s.name, s.nameLocal, s.address, s.sho].some((v) => v?.toLowerCase().includes(q))) : stations;
  const stationList = useShowAll(matches);
  const typeList = useShowAll(crime.types);
  const trafficList = useShowAll(traffic, 6);

  const { year, prevYear, total, prevTotal } = crime;
  const crimeLine =
    year === null || total === null
      ? null
      : prevTotal === null || prevTotal === 0
        ? t("crimeOne", { count: num(total), year: String(year) })
        : t("crimeCompared", { count: num(total), year: String(year), prev: String(prevYear), prevCount: num(prevTotal), change: change(prevTotal, total) });
  const answer = isLoading || error
    ? undefined
    : stations.length > 0 ? t(withPhone === stations.length ? "answerAllPhones" : withPhone > 0 ? "answerPhones" : "answerStations", { n: stations.length, district: districtName, phones: withPhone }) : t("emptyTitle", { district: districtName });

  const mapsOf = (s: Station) => mapsHref({ lat: s.lat, lng: s.lng, query: [s.name, s.address ?? districtName].join(", ") });
  const openTel = open ? telHref(open.phone) : null;

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("police")}
        description={answer}
        freshness={lastUpdated ? { asOf: lastUpdated, maxAgeDays: MAX_AGE_DAYS } : stations.length > 0 ? { asOf: null, maxAgeDays: MAX_AGE_DAYS } : undefined}
        actions={<PrimaryButton danger icon={Phone} href="tel:112">{t("call112")}</PrimaryButton>}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {stations.length > 0 && (
        <Section title={t("stationsTitle")}>
          {stations.length > SEARCH_FROM && <SearchBox value={query} onChange={setQuery} label={t("searchLabel")} placeholder={t("searchPlaceholder")} />}
          {matches.length === 0 ? (
            <EmptyState title={t("noMatch", { q: query.trim() })} />
          ) : (
            <ul className="ftp-grid" aria-label={t("stationsTitle")} style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {stationList.rows.map((s) => (
                <StationCard key={s.id} name={s.name} address={s.address} phone={s.phone} maps={mapsOf(s)} onOpen={() => setOpen(s)} />
              ))}
            </ul>
          )}
          {stationList.button}
        </Section>
      )}

      <Section title={t("howTitle")}>
        <HowItWorks
          steps={[
            { title: t("how1"), body: t("how1Body") },
            { title: t("how2"), body: t("how2Body") },
            { title: t("how3"), body: t("how3Body") },
            { title: t("how4"), body: t("how4Body") },
          ]}
        />
        <p className="ftp-source" style={{ marginTop: 8 }}>{t("sourceLabel", { source: t("howSource") })}</p>
      </Section>

      <Section title={t("helplinesTitle")}>
        <CardGrid cols="repeat(auto-fill, minmax(min(220px, 100%), 1fr))">
          {HELPLINES.filter((h) => h.key !== "helpWomen" || hasWomensLine(state)).map((h) => (
            <PhoneCard key={h.number} icon={h.icon} name={t(h.key)} number={h.number} hint={t("tapToCall")} ariaLabel={t("helpCallAria", { name: t(h.key), number: h.number })} />
          ))}
          <LinkCard icon={BookUser} title={t("helpMore")} hint={t("helpSee")} href={`/${locale}/${state}/${district}/citizen-corner`} />
        </CardGrid>
      </Section>

      {(crimeLine || crime.types.length > 0 || crime.rest.length > 0) && (
        <Section title={year !== null ? t("crimeTitle", { year: String(year) }) : t("allFiguresTitle")}>
          {crimeLine && <p className="ftp-body ftp-prose" style={{ marginBottom: 12 }}>{crimeLine}</p>}
          {crime.types.length > 0 && (
            <>
              <Card>
                <GlyphBarList
                  outOf={Math.max(...crime.types.map((x) => x.row.count))}
                  rows={typeList.rows.map(({ row, before }) => {
                    const name = crimeName(row.category);
                    return {
                      key: row.id,
                      label: name.text,
                      labelLang: name.lang,
                      sub: before ? `${t("yearValue", { year: String(prevYear), value: num(before) })} · ${change(before, row.count)}` : undefined,
                      value: row.count,
                      display: num(row.count),
                      pick: crimeGlyph(row.category),
                    };
                  })}
                />
              </Card>
              {typeList.button}
            </>
          )}
          {year !== null && (
            <p style={{ marginTop: 8 }}>
              <a className="ftp-source" href={NCRB.href} target="_blank" rel="noopener noreferrer">{t("sourceLabel", { source: NCRB.label })}</a>
            </p>
          )}
          {crime.rest.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <RowFold title={t("otherFigures", { n: crime.rest.length })} note={estimates > 0 ? t("estimatesHidden", { n: estimates }) : undefined}>
                {crime.rest.map((c) => {
                  const name = crimeName(c.category);
                  return <Row key={c.id} media={<CategoryGlyph pick={crimeGlyph(c.category)} size={36} chip />} title={`${name.text}, ${c.year}`} titleLang={name.lang} sub={[isEstimate(c.source) ? t("estimateTag") : null, t("sourceLabel", { source: c.source })].filter(Boolean).join(" · ")} aside={num(c.count)} />;
                })}
              </RowFold>
            </div>
          )}
        </Section>
      )}

      {traffic.length > 0 && (
        <Section title={t("trafficTitle")}>
          <Card>
            <GlyphBarList
              ariaLabel={t("trafficTitle")}
              outOf={Math.max(...traffic.map((tr) => tr.amount))}
              rows={trafficList.rows.map((tr) => ({
                key: tr.id,
                label: f.date(tr.date, { month: "long", year: "numeric" }),
                sub: [tr.monthlyTarget ? t("trafficTarget", { amount: rupees(tr.monthlyTarget) }) : null, tr.source ? t("sourceLabel", { source: tr.source }) : null].filter(Boolean).join(" · "),
                value: tr.amount,
                display: rupees(tr.amount),
              }))}
            />
          </Card>
          {trafficList.button}
        </Section>
      )}

      {/* The figures' question when there are figures, else the one everyone has. */}
      <TopicWhy locale={locale} state={state} district={district} why={crimeLine ? { q: t("why.crimeQ"), a: t("why.crimeA") } : { q: t("why.q"), a: t("why.a") }} />

      <PoliceStaffing district={district} state={state} />

      <TopicNext locale={locale} state={state} district={district} topic="police" />

      <ModuleNews district={district} state={state} locale={locale} module="police" />

      <AIInsightCard module="police" district={district} />

      <PageActions locale={locale} district={district} moduleSlug="police" shareText={answer} />

      {/* Everything about one station, without leaving the page. */}
      <DetailSheet
        open={open !== null}
        onClose={closeSheet}
        title={open?.name ?? ""}
        titleLang="en"
        icon={open ? stationIcon(open.name) : undefined}
        subtitle={open?.nameLocal && open.nameLocal !== open.name ? <span lang={scriptLang(open.nameLocal)}>{open.nameLocal}</span> : undefined}
        footer={
          open ? (
            <>
              {openTel && <PrimaryButton icon={Phone} href={openTel}>{t("call")}</PrimaryButton>}
              <ToolbarButton icon={MapPin} href={mapsOf(open)} external>
                {t("directions")}
              </ToolbarButton>
              {open.email && <ToolbarButton icon={Mail} href={`mailto:${open.email}`}>{t("email")}</ToolbarButton>}
            </>
          ) : null
        }
      >
        {open && (
          <>
            <DetailList
              rows={[
                { label: t("rowPhone"), value: open.phone || t("noPhone") },
                { label: t("rowSho"), value: open.sho, lang: "en" },
                { label: t("rowEmail"), value: open.email },
                { label: t("rowAddress"), value: open.address, lang: "en" },
              ]}
            />
            <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{t("sheetNote")}</p>
          </>
        )}
      </DetailSheet>
    </ModulePage>
  );
}

export default function PolicePage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("police")}>
      <PolicePageInner params={params} />
    </ModuleErrorBoundary>
  );
}
