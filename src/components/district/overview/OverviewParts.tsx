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
import NewsList from "@/components/news/NewsList";
import { useMoney } from "@/components/money/useMoney";
import { useWeatherText } from "@/components/weather/useWeatherText";
import { isFoundingBuilder, placeSupporters } from "@/components/support/placement";
import { publicName } from "@/components/support/public-name";
import { useDistrictName, useFormat, useModuleText, usePlaceText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { getDistrict } from "@/lib/constants/districts";
import { getPartyColor } from "@/lib/constants/party-colors";
import { TIER_CONFIG } from "@/lib/constants/razorpay-plans";
import { pickNextExam } from "@/lib/next-exam";
import { NEWS_MAX_DAYS, PRICE_MAX_DAYS, overviewQueries, type OverviewSponsor } from "@/lib/overview";
import { normalizeSocialLink } from "@/lib/social-link";
import { ageInDays } from "@/lib/utils/timeAgo";
import { kindFromText } from "@/lib/weather/codes";
import { FORECAST_SOURCES, todayOf, tomorrowOf, wholeDays, type ForecastDay } from "@/lib/weather/forecast";
import { isPastFiscalYear } from "../shell/fiscal";
import s from "./overview.module.css";

interface Place {
  state: string;
  district: string;
}

function useOverviewQueries({ state, district }: Place) {
  return overviewQueries({ state, district, locale: useLocale(), name: getDistrict(state, district)?.name ?? "" });
}

const DAY = { day: "numeric", month: "short", year: "numeric" } as const;

// ── Key figures ────────────────────────────────────────────

export function KeyFigures(place: Place) {
  const t = useTranslations("page_overview.figures");
  const f = useFormat();
  const money = useMoney();
  const q = useOverviewQueries(place);
  const { data } = useQuery(apiQuery(q.glance));
  const { data: literacy } = useQuery(apiQuery(q.literacy));
  const now = useClientNow();
  if (!data) return null;

  // "Census 2011" is stored in English.
  const census = (name: string) => {
    const year = /^census\D*(\d{4})$/i.exec(name.trim())?.[1];
    return year ? t("census", { year }) : name;
  };
  const { population, budget, projects, election } = data;
  const people = population && (population.value >= 1e7
    ? t("crore", { n: f.number(population.value / 1e7, { maximumFractionDigits: 2 }) })
    : t("lakh", { n: f.number(population.value / 1e5, { maximumFractionDigits: 1 }) }));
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
    literacy && <StatTile key="literacy" label={t("literacy")} value={f.number(literacy.pct, { maximumFractionDigits: 1 })} unit="%" sub={t("literacyOf", { census: census(literacy.dataset) })} />,
  ].filter(Boolean);
  return tiles.length > 0 ? <StatStrip>{tiles.slice(0, 4)}</StatStrip> : null;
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
    <Section title={t("title")} action={<Link href={`${base}/news`} className={s.link}>{t("all")}</Link>}>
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
            ? t("perKg", { list: prices.crops.map((c) => `${c.name} ₹${f.number(c.perKg)}`).join(", ") })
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
    <Section title={t("title")} action={<Link href={`${base}/leadership`} className={s.link}>{t("all")}</Link>}>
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
                    {p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className={s.link}>{p.phone}</a>}
                    {p.email && <a href={`mailto:${p.email}`} className={s.link}>{p.email}</a>}
                  </span>
                )}
              </span>
              {p.party && (
                <span className={s.note} lang="en">
                  <span aria-hidden className={s.dot} style={{ background: getPartyColor(p.party).border }} />
                  {p.party}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className={`${s.note} ${s.after}`}>{notes.join(" ")}</p>
      <Link href={`${base}/citizen-corner`} className={s.link}>{mt.label("citizen-corner")}</Link>
    </Section>
  );
}

// ── Supporters ─────────────────────────────────────────────

const NAMES = 5;

export function Supporters({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_support");
  const f = useFormat();
  const locale = useLocale();
  const placeText = usePlaceText();
  const district = useDistrictName(place.state, place.district);
  const state = placeText.state(place.state);
  const { data } = useQuery(apiQuery(useOverviewQueries(place).supporters));
  const rows = placeSupporters(data ?? []);
  const all = `${base}/contributors`;

  const name = (p: OverviewSponsor) => {
    const shown = publicName(p.name);
    const href = shown ? normalizeSocialLink(p.socialLink) : null;
    return (
      <>
        {href ? <a href={href} target="_blank" rel="nofollow sponsored ugc noopener noreferrer" aria-label={t("wallProfile", { name: p.name })}>{shown}</a> : (shown ?? t("supporter"))}
        {isFoundingBuilder(p) && ` (${t("banner_founder")})`}
      </>
    );
  };
  const line = (key: "india" | "state" | "district", label: string) => {
    const { named, anonymous } = rows[key];
    if (named.length + anonymous === 0) return null;
    return (
      <p key={key} className={s.note}>
        {label}:{" "}
        {named.slice(0, NAMES).map((p, i) => <span key={p.id}>{i > 0 && ", "}{name(p)}</span>)}
        {named.length > NAMES && `, ${t("banner_more", { n: f.number(named.length - NAMES) })}`}
        {anonymous > 0 && ` ${t(named.length > 0 ? "banner_anonAnd" : "banner_anon", { n: anonymous })}`}
      </p>
    );
  };
  const lines = [line("india", t("banner_india")), line("state", state), line("district", district)];
  const some = lines.some(Boolean);
  return (
    <section className={s.supporters} aria-labelledby="overview-supporters">
      <h2 id="overview-supporters">{t("banner_title")}</h2>
      {lines}
      {data && !some && <p className={s.note}>{t("banner_none", { district })}</p>}
      <p className={s.links}>
        {some && <Link href={all} className={s.link}>{t("banner_seeAll")}</Link>}
        <Link href={`/${locale}/support?tier=district&state=${place.state}&district=${place.district}`} className={s.link}>
          {t("banner_cta", { district, amount: `₹${f.number(TIER_CONFIG.district.amount)}` })}
        </Link>
      </p>
    </section>
  );
}
