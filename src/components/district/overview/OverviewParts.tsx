/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The parts of a district's overview, each reading one line of
// src/lib/overview.ts. A part with nothing to show is not drawn.
//    KeyFigures   up to four figures, no figure twice
//    Notices      an official warning, an election in the next 30 days
//    WhatIsNew    three headlines
//    DailyFacts   weather, crop prices, exam date, tenders: one row each
//    WhoToContact five people
//    Supporters   who pays for the site, in small text
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { TriangleAlert, Vote } from "lucide-react";
import { Section, StatStrip, StatTile } from "@/components/district/ui";
import { useClientNow } from "@/components/district/page-kit";
import ShareButton from "@/components/district/ShareButton";
import { useCensusCompare } from "@/components/demographics/useCensusCompare";
import NewsList from "@/components/news/NewsList";
import { useMoney } from "@/components/money/useMoney";
import { useWeatherText } from "@/components/weather/useWeatherText";
import { useCropName } from "@/hooks/useCropName";
import { useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { getDistrict } from "@/lib/constants/districts";
import { getPartyColor, partyName } from "@/lib/constants/party-colors";
import { pickNextExam } from "@/lib/next-exam";
import { NEWS_MAX_DAYS, PRICE_MAX_DAYS, overviewQueries } from "@/lib/overview";
import { ageInDays } from "@/lib/utils/timeAgo";
import { kindFromText } from "@/lib/weather/codes";
import { FORECAST_SOURCES, todayOf, tomorrowOf, wholeDays, type ForecastDay } from "@/lib/weather/forecast";
import { isPastFiscalYear } from "../shell/fiscal";
import SupporterLines from "./SupporterLines";
import s from "./overview.module.css";

interface Place {
  state: string;
  district: string;
}

function useOverviewQueries({ state, district }: Place) {
  return overviewQueries({ state, district, locale: useLocale(), name: getDistrict(state, district)?.name ?? "" });
}

const DAY = { day: "numeric", month: "short", year: "numeric" } as const;

/** "18.1 lakh", and "Census 2011" (stored in English) in the reader's language. */
function useCensusText() {
  const t = useTranslations("page_overview.figures");
  const f = useFormat();
  return {
    short: (n: number) => (n >= 1e7 ? t("crore", { n: f.number(n / 1e7, { maximumFractionDigits: 2 }) }) : t("lakh", { n: f.number(n / 1e5, { maximumFractionDigits: 1 }) })),
    census: (name: string) => {
      const year = /^census\D*(\d{4})$/i.exec(name.trim())?.[1];
      return year ? t("census", { year }) : name;
    },
  };
}

// ── Key figures ────────────────────────────────────────────

export function KeyFigures(place: Place) {
  const t = useTranslations("page_overview.figures");
  const f = useFormat();
  const money = useMoney();
  const q = useOverviewQueries(place);
  const { data } = useQuery(apiQuery(q.glance));
  const { data: literacy } = useQuery(apiQuery(q.literacy));
  const now = useClientNow();
  const compare = useCensusCompare(place.state);
  const { short, census } = useCensusText();
  if (!data) return null;
  const { population, budget, projects, election } = data;
  const literacyNote = literacy?.dataset === "Census 2011" ? compare("literacy", literacy.pct) : undefined;
  const people = population && short(population.value);
  const oldYear = budget && isPastFiscalYear(budget.fiscalYear, now || Date.parse(data.checkedAt));
  const vote = election?.type === "LOK_SABHA" ? "lokSabha" : election?.type === "STATE_ASSEMBLY" ? "assembly" : "localBody";
  const voteDate = election && f.date(election.date, { month: "short", year: "numeric" });

  const tiles = [
    population && <StatTile key="people" label={t("people")} value={people ?? ""} sub={population.dataset ? census(population.dataset) : t("estimate")} />,
    budget && (
      <StatTile
        key="budget"
        label={t("budget")}
        value={money.short(budget.allocated, 0)}
        sub={[t(oldYear ? "fyOld" : "fy", { fy: budget.fiscalYear }), budget.estimate && t("estimate")].filter(Boolean).join(". ")}
      />
    ),
    projects && <StatTile key="projects" label={t("projects")} value={f.number(projects.total)} sub={t("projectsBuilding", { n: projects.active })} />,
    election && (
      <StatTile key="election" label={t(`vote.${vote}`)} value={voteDate ?? ""} sub={election.approximate ? t("voteExpected") : undefined} />
    ),
    literacy && <StatTile key="literacy" label={t("literacy")} value={f.number(literacy.pct, { maximumFractionDigits: 1 })} unit="%" sub={literacyNote ? `${census(literacy.dataset)}, ${literacyNote}` : t("literacyOf", { census: census(literacy.dataset) })} />,
  ].filter(Boolean);
  return tiles.length > 0 ? <StatStrip>{tiles.slice(0, 4)}</StatStrip> : null;
}

/** Share for the whole district: what it is, and how many people the Census counted there. */
export function ShareDistrict({ sentence, ...place }: Place & { sentence: string }) {
  const t = useTranslations("page_overview.figures");
  const { short, census } = useCensusText();
  const { data } = useQuery(apiQuery(useOverviewQueries(place).glance));
  const people = data?.population;
  return <ShareButton text={people?.dataset ? `${sentence} ${t("people")}: ${short(people.value)} (${census(people.dataset)}).` : sentence} />;
}

// ── Notices ────────────────────────────────────────────────

/** An official warning and an election soon: the two things that cannot wait. */
export function Notices({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.notices");
  const f = useFormat();
  const q = useOverviewQueries(place);
  const { data: warning } = useQuery(apiQuery(q.warning));
  const { data: election } = useQuery(apiQuery(q.election));
  const now = useClientNow();
  const over = (iso: string | null | undefined) => Boolean(now && iso && Date.parse(iso) < now);
  const showWarning = warning && !over(warning.endDate);
  const showElection = election && !over(election.resultDate ?? election.pollingDate);
  if (!showWarning && !showElection) return null;
  return (
    <ul className={`${s.rows} ${s.warning}`} style={{ marginTop: 24 }}>
      {showWarning && (
        <li>
          <Link href={`${base}/alerts`} className={s.row}>
            <TriangleAlert size={20} aria-hidden />
            <span>
              <span className={s.label} style={{ display: "block" }}>{t(warning.severity === "critical" ? "critical" : "high")}</span>
              <span className={s.value}>{warning.title}</span>
            </span>
          </Link>
        </li>
      )}
      {showElection && (
        <li>
          <Link href={`${base}/elections`} className={s.row}>
            <Vote size={20} aria-hidden style={{ color: "var(--ftp-text-2)" }} />
            <span>
              <span className={s.value} style={{ display: "block" }}>{election.label}</span>
              <span className={s.note}>
                {[t("voting", { date: f.date(election.pollingDate, DAY) }), election.resultDate && t("results", { date: f.date(election.resultDate, DAY) })].filter(Boolean).join(" ")}
              </span>
            </span>
          </Link>
        </li>
      )}
    </ul>
  );
}

// ── What is new ────────────────────────────────────────────

export function WhatIsNew({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.news");
  const f = useFormat();
  const now = useClientNow();
  const { data, isPending, isError } = useQuery(apiQuery(useOverviewQueries(place).news));
  const stories = (data ?? []).filter((n) => !now || (ageInDays(n.publishedAt, now) ?? Infinity) <= NEWS_MAX_DAYS);
  return (
    <Section title={t("title")} action={<Link href={`${base}/news`} className="ftp-link">{t("all")}</Link>}>
      {stories.length > 0 ? (
        <NewsList
          newTabLabel={t("newTab")}
          items={stories.map((n) => ({
            id: n.id,
            headline: n.headline,
            lang: n.lang,
            href: n.url ?? `${base}/news`,
            internal: !n.url,
            meta: [n.publisher || n.source, <time key="when" dateTime={n.publishedAt}>{f.date(n.publishedAt, { day: "numeric", month: "short" })}</time>],
          }))}
        />
      ) : (
        !isPending && <p className="ftp-body">{t(isError ? "failed" : "none")}</p>
      )}
    </Section>
  );
}

// ── Weather and prices ─────────────────────────────────────

function FactRow({ href, label, value, note, lang }: { href: string; label: string; value: string; note?: string | null; lang?: string }) {
  return (
    <li>
      <Link href={href} className={s.row}>
        <span className={s.label}>{label}</span>
        <span className={s.value} lang={lang}>{value}</span>
        {note && <span className={s.note}>{note}</span>}
      </Link>
    </li>
  );
}

export function DailyFacts({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.daily");
  const f = useFormat();
  const crop = useCropName();
  const mt = useModuleText();
  const w = useWeatherText();
  const now = useClientNow();
  const q = useOverviewQueries(place);
  const { data: forecast } = useQuery({ ...apiQuery(q.forecast), retry: false });
  const { data: reading } = useQuery(apiQuery(q.reading));
  const { data: prices } = useQuery(apiQuery(q.prices));
  const { data: exams } = useQuery(apiQuery(q.exams));
  const { data: tenders } = useQuery(apiQuery(q.tenders));

  // Until the browser knows the time, "today" is the day the forecast was made, and it is called by its date.
  const at = now || (forecast ? Date.parse(forecast.fetchedAt) : 0);
  const days = wholeDays(forecast?.primary?.days ?? []);
  const say = (d: ForecastDay | null) =>
    d &&
    t(d.rainChance === null ? "dayDry" : "day", {
      day: now ? w.dayName(d.date, now) : w.dateShort(d.date),
      max: w.deg(d.tMax),
      min: w.deg(d.tMin),
      chance: w.pct(d.rainChance),
    });
  const today = say(todayOf(days, at));
  const tomorrow = say(tomorrowOf(days, at));
  const recent = reading?.temperature != null && (!now || now - Date.parse(reading.recordedAt) < 86_400_000) ? reading : null;
  const exam = pickNextExam(exams ?? undefined, now || undefined);
  const priced = prices && prices.crops.length > 0 && (!now || (ageInDays(prices.date, now) ?? Infinity) <= PRICE_MAX_DAYS);

  const rows = [
    today || tomorrow ? (
      <FactRow
        key="weather"
        href={`${base}/weather`}
        label={mt.label("weather")}
        value={today ?? tomorrow ?? ""}
        note={[today && tomorrow, forecast?.primary && w.t("tile.source", { source: FORECAST_SOURCES[forecast.primary.source].label, time: w.when(forecast.fetchedAt) })].filter(Boolean).join(". ")}
      />
    ) : recent ? (
      <FactRow key="weather" href={`${base}/weather`} label={mt.label("weather")} value={w.t("tile.reading", { temp: w.degExact(recent.temperature), sky: w.kindLabel(kindFromText(recent.conditions)), time: w.when(recent.recordedAt) })} />
    ) : null,
    prices && (
      <FactRow
        key="prices"
        href={`${base}/crops`}
        label={t("prices")}
        value={
          priced
            ? t("perKg", { list: prices.crops.map((c) => `${crop(c.name)} ₹${f.number(c.perKg)}`).join(", ") })
            : t("oldPrice", { date: f.date(prices.date, DAY) })
        }
        note={priced ? `${prices.markets.join(", ")}, ${f.date(prices.date, DAY)}. ${prices.source}` : null}
      />
    ),
    exam && <FactRow key="exam" href={`${base}/exams`} label={t(exam.kind === "exam" ? "exam" : "apply")} value={f.date(exam.date, DAY)} note={exam.exam.title} />,
    tenders && (
      <FactRow
        key="tenders"
        href={`${base}/tenders`}
        label={mt.label("tenders")}
        value={t("tenders", { n: tenders.open })}
        note={[tenders.closing48h > 0 && t("closing", { n: tenders.closing48h }), tenders.checkedAt && t("checked", { date: f.date(tenders.checkedAt, DAY) })].filter(Boolean).join(" ")}
      />
    ),
  ].filter(Boolean);
  if (rows.length === 0) return null;
  return (
    <Section title={t("title")}>
      <ul className={s.rows}>{rows}</ul>
    </Section>
  );
}

// ── Who to contact ─────────────────────────────────────────

export function WhoToContact({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.contact");
  const mt = useModuleText();
  const f = useFormat();
  const { data } = useQuery(apiQuery(useOverviewQueries(place).contacts));
  if (!data || (data.people.length === 0 && data.mps === 0)) return null;
  const hasHead = data.people.some((p) => p.post === "collector" || p.post === "dc" || p.post === "dm");
  const notes = [
    !hasHead && t("noHead"),
    data.mps > 1 && t("mps", { n: data.mps }),
    data.checkedAt && t("checked", { date: f.date(data.checkedAt, DAY) }),
  ].filter(Boolean);
  return (
    <Section title={t("title")} action={<Link href={`${base}/leadership`} className="ftp-link">{t("all")}</Link>}>
      {data.people.length > 0 && (
        <ul className={s.rows}>
          {data.people.map((p) => (
            <li key={p.id} className={`${s.row} ${s.person}`}>
              <span className={s.label}>{t(`post.${p.post}`)}</span>
              <span>
                <span className={s.value} lang="en">{p.name}</span>
                {p.area && <span className={s.note} lang="en" style={{ display: "block" }}>{p.area}</span>}
                {(p.phone || p.email) && (
                  <span className={s.contact}>
                    {p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="ftp-link">{p.phone}</a>}
                    {p.email && <a href={`mailto:${p.email}`} className="ftp-link">{p.email}</a>}
                  </span>
                )}
              </span>
              {p.party && (
                <span className={s.note} lang="en">
                  <span aria-hidden className={s.dot} style={{ background: getPartyColor(partyName(p.party)).border }} />
                  {partyName(p.party)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className={`${s.note} ${s.after}`}>{notes.join(" ")}</p>
      <Link href={`${base}/citizen-corner`} className="ftp-link">{mt.label("citizen-corner")}</Link>
    </Section>
  );
}

// ── Supporters ─────────────────────────────────────────────

export function Supporters({ base, ...place }: Place & { base: string }) {
  const { data } = useQuery(apiQuery(useOverviewQueries(place).supporters));
  return <SupporterLines supporters={data} stateSlug={place.state} districtSlug={place.district} allHref={`${base}/contributors`} />;
}
