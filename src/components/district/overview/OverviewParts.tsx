/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The parts of a district's overview, each reading one line of
// src/lib/overview.ts. A part with nothing to show is not drawn.
//    KeyFigures   up to four figures, each with its icon and colour
//    Notices      an official warning, an election in the next 30 days
//    NewsCard     three headlines
//    WeatherCard  today and tomorrow
//    PricesCard   what three crops fetched at the mandi
//    AlsoHere     one line each: next exam, open tenders, since when no prices
//    Supporters   who pays for the site
// The cards for leaders, people and projects: OverviewCards.tsx.
"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ChevronRight, HardHat, IndianRupee, TriangleAlert, Users, Vote, type LucideIcon } from "lucide-react";
import { PictureCard, StatStrip, StatTile } from "@/components/district/ui";
import { WeatherGlyph } from "@/components/district/visuals";
import { useClientNow } from "@/components/district/page-kit";
import ShareButton from "@/components/district/ShareButton";
import { useCensusCompare } from "@/components/demographics/useCensusCompare";
import { newsStoryGlyph } from "@/components/graphics/category-map";
import { TopicIcon } from "@/components/layout/TopicTile";
import NewsList from "@/components/news/NewsList";
import { useMoney } from "@/components/money/useMoney";
import { useWeatherText } from "@/components/weather/useWeatherText";
import { useCropName } from "@/hooks/useCropName";
import { useFormat, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { hueClass, type Hue } from "@/lib/design/hues";
import { pickNextExam } from "@/lib/next-exam";
import { NEWS_MAX_DAYS, PRICE_MAX_DAYS } from "@/lib/overview";
import { ageInDays } from "@/lib/utils/timeAgo";
import { kindFromText, type WeatherKind } from "@/lib/weather/codes";
import { FORECAST_SOURCES, todayOf, tomorrowOf, wholeDays } from "@/lib/weather/forecast";
import { isPastFiscalYear } from "../shell/fiscal";
import SupporterLines from "./SupporterLines";
import { DAY, useCensusText, useOverviewQueries, type Place } from "./use-overview";
import s from "./overview.module.css";

// ── Key figures ────────────────────────────────────────────

function Figure({ hue, ...tile }: { hue: Hue; icon: LucideIcon; label: string; value: string; unit?: string; sub?: string }) {
  return <div className={`${hueClass(hue)} ${s.tile}`}><StatTile {...tile} /></div>;
}

export function KeyFigures(place: Place) {
  const t = useTranslations("page_overview.figures");
  const f = useFormat();
  const money = useMoney();
  const q = useOverviewQueries(place);
  const { data } = useQuery(apiQuery(q.glance));
  const { data: people } = useQuery(apiQuery(q.people));
  const now = useClientNow();
  const compare = useCensusCompare(place.state);
  const { short, census } = useCensusText();
  if (!data) return null;
  const { population, budget, projects, election } = data;
  const oldYear = budget && isPastFiscalYear(budget.fiscalYear, now || Date.parse(data.checkedAt));
  const vote = election?.type === "LOK_SABHA" ? "lokSabha" : election?.type === "STATE_ASSEMBLY" ? "assembly" : "localBody";
  const literacyNote = people?.dataset === "Census 2011" ? compare("literacy", people.literacy) : undefined;

  const tiles = [
    population && <Figure key="people" hue="teal" icon={Users} label={t("people")} value={short(population.value)} sub={population.dataset ? census(population.dataset) : t("estimate")} />,
    election && (
      <Figure key="election" hue="violet" icon={Vote} label={t(`vote.${vote}`)} value={f.date(election.date, { month: "short", year: "numeric" })} sub={election.approximate ? t("voteExpected") : undefined} />
    ),
    projects && <Figure key="projects" hue="orange" icon={HardHat} label={t("projects")} value={f.number(projects.total)} sub={t("projectsBuilding", { n: projects.active })} />,
    people?.literacy != null && (
      <Figure
        key="literacy"
        hue="blue"
        icon={BookOpen}
        label={t("literacy")}
        value={f.number(people.literacy, { maximumFractionDigits: 1 })}
        unit="%"
        sub={literacyNote ? `${census(people.dataset)}, ${literacyNote}` : t("literacyOf", { census: census(people.dataset) })}
      />
    ),
    budget && (
      <Figure
        key="budget"
        hue="amber"
        icon={IndianRupee}
        label={t("budget")}
        value={money.short(budget.allocated, 0)}
        sub={[t(oldYear ? "fyOld" : "fy", { fy: budget.fiscalYear }), budget.estimate && t("estimate")].filter(Boolean).join(". ")}
      />
    ),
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
    <ul className={s.notices}>
      {showWarning && (
        <li>
          <Link href={`${base}/alerts`} className={`ftp-card ${s.notice}`} data-tone="danger">
            <TriangleAlert size={20} aria-hidden />
            <span>
              <span className={s.small}>{t(warning.severity === "critical" ? "critical" : "high")}</span>
              <span className={s.name}>{warning.title}</span>
            </span>
          </Link>
        </li>
      )}
      {showElection && (
        <li>
          <Link href={`${base}/elections`} className={`ftp-card ${s.notice}`} data-tone="warn">
            <Vote size={20} aria-hidden />
            <span>
              <span className={s.name}>{election.label}</span>
              <span className={s.small}>
                {[t("voting", { date: f.date(election.pollingDate, DAY) }), election.resultDate && t("results", { date: f.date(election.resultDate, DAY) })].filter(Boolean).join(" ")}
              </span>
            </span>
          </Link>
        </li>
      )}
    </ul>
  );
}

// ── News, exams, tenders ───────────────────────────────────

export function NewsCard({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.news");
  const f = useFormat();
  const now = useClientNow();
  const { data, isPending, isError } = useQuery(apiQuery(useOverviewQueries(place).news));
  const stories = (data ?? []).filter((n) => !now || (ageInDays(n.publishedAt, now) ?? Infinity) <= NEWS_MAX_DAYS);
  return (
    <PictureCard topic="news" title={t("title")} href={`${base}/news`} more={t("all")}>
      {stories.length > 0 ? (
        <div className={s.bleed}>
          <NewsList
            flush
            newTabLabel={t("newTab")}
            items={stories.map((n) => ({
              id: n.id,
              headline: n.headline,
              lang: n.lang,
              pick: newsStoryGlyph(n),
              href: n.url ?? `${base}/news`,
              internal: !n.url,
              meta: [n.publisher || n.source, <time key="when" dateTime={n.publishedAt}>{f.date(n.publishedAt, { day: "numeric", month: "short" })}</time>],
            }))}
          />
        </div>
      ) : (
        !isPending && <p className="ftp-body">{t(isError ? "failed" : "none")}</p>
      )}
    </PictureCard>
  );
}

/** One line of an open topic: its picture, what, when. */
function TopicLine({ slug, href, label, value, note }: { slug: string; href: string; label: string; value: string; note?: string | null }) {
  return (
    <li>
      <Link href={href} className={`ftp-card ftp-card-link ${hueClass(slug)} ${s.line}`}>
        <TopicIcon slug={slug} size="m" />
        <span className={s.who}>
          <span className={s.small}>{label}</span>
          <span className={s.name}>{value}</span>
          {note && <span className={s.small}>{note}</span>}
        </span>
        <ChevronRight size={16} aria-hidden />
      </Link>
    </li>
  );
}

/** Prices of the last days; older ones are only a date (AlsoHere). */
function usePrices(place: Place) {
  const now = useClientNow();
  const { data } = useQuery(apiQuery(useOverviewQueries(place).prices));
  return { prices: data, priced: Boolean(data && data.crops.length > 0 && (!now || (ageInDays(data.date, now) ?? Infinity) <= PRICE_MAX_DAYS)) };
}

export function AlsoHere({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.daily");
  const mt = useModuleText();
  const f = useFormat();
  const now = useClientNow();
  const q = useOverviewQueries(place);
  const { data: exams } = useQuery(apiQuery(q.exams));
  const { data: tenders } = useQuery(apiQuery(q.tenders));
  const exam = pickNextExam(exams ?? undefined, now || undefined);
  const { prices, priced } = usePrices(place);
  const oldPrices = prices && !priced ? prices : null;
  if (!exam && !tenders && !oldPrices) return null;
  return (
    <ul className={s.lines}>
      {exam && <TopicLine slug="exams" href={`${base}/exams`} label={t(exam.kind === "exam" ? "exam" : "apply")} value={f.date(exam.date, DAY)} note={exam.exam.title} />}
      {tenders && (
        <TopicLine
          slug="tenders"
          href={`${base}/tenders`}
          label={mt.label("tenders")}
          value={t("tenders", { n: tenders.open })}
          note={[tenders.closing48h > 0 && t("closing", { n: tenders.closing48h }), tenders.checkedAt && t("checked", { date: f.date(tenders.checkedAt, DAY) })].filter(Boolean).join(" ")}
        />
      )}
      {oldPrices && <TopicLine slug="crops" href={`${base}/crops`} label={t("prices")} value={t("oldPrice", { date: f.date(oldPrices.date, DAY) })} />}
    </ul>
  );
}

// ── Weather and prices ─────────────────────────────────────

/** The words WeatherGlyph reads, for each kind of day. */
const SKY: Record<WeatherKind, string> = {
  clear: "clear", mostlyClear: "partly", partly: "partly", cloudy: "overcast", fog: "fog", haze: "haze", drizzle: "drizzle",
  rain: "rain", showers: "shower", heavyRain: "rain", thunder: "thunder", snow: "snow", unknown: "",
};

export function WeatherCard({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.daily");
  const mt = useModuleText();
  const w = useWeatherText();
  const now = useClientNow();
  const q = useOverviewQueries(place);
  const { data: forecast } = useQuery({ ...apiQuery(q.forecast), retry: false });
  const { data: reading } = useQuery(apiQuery(q.reading));

  // Until the browser knows the time, "today" is the day the forecast was made, and it is called by its date.
  const at = now || (forecast ? Date.parse(forecast.fetchedAt) : 0);
  const days = wholeDays(forecast?.primary?.days ?? []);
  const today = todayOf(days, at);
  const tomorrow = tomorrowOf(days, at);
  const first = today ?? tomorrow;
  const next = today ? tomorrow : null;
  const dayOf = (date: string) => (now ? w.dayName(date, now) : w.dateShort(date));
  const recent = reading?.temperature != null && (!now || now - Date.parse(reading.recordedAt) < 86_400_000) ? reading : null;
  if (!first && !recent) return null;
  return (
    <PictureCard topic="weather" title={mt.label("weather")} href={`${base}/weather`}>
      {first ? (
        <>
          <div className={s.sky}>
            <WeatherGlyph conditions={SKY[first.kind]} size={52} />
            <p className={s.who}>
              <span className={s.small}>{dayOf(first.date)}</span>
              <span className={s.temp}>{w.deg(first.tMax)} <span>/ {w.deg(first.tMin)}</span></span>
              <span className={s.said}>
                {[first.kind !== "unknown" && w.kindLabel(first.kind), first.rainChance !== null && t("rain", { chance: w.pct(first.rainChance) })].filter(Boolean).join(". ")}
              </span>
            </p>
          </div>
          {next && (
            <p className={s.next}>
              <WeatherGlyph conditions={SKY[next.kind]} size={20} />
              {t(next.rainChance === null ? "dayDry" : "day", { day: dayOf(next.date), max: w.deg(next.tMax), min: w.deg(next.tMin), chance: w.pct(next.rainChance) })}
            </p>
          )}
          {forecast?.primary && <p className={s.small}>{w.t("tile.source", { source: FORECAST_SOURCES[forecast.primary.source].label, time: w.when(forecast.fetchedAt) })}</p>}
        </>
      ) : recent ? (
        <div className={s.sky}>
          <WeatherGlyph conditions={recent.conditions} size={52} />
          <p className={s.said}>{w.t("tile.reading", { temp: w.degExact(recent.temperature), sky: w.kindLabel(kindFromText(recent.conditions)), time: w.when(recent.recordedAt) })}</p>
        </div>
      ) : null}
    </PictureCard>
  );
}

export function PricesCard({ base, ...place }: Place & { base: string }) {
  const t = useTranslations("page_overview.daily");
  const f = useFormat();
  const crop = useCropName();
  const { prices, priced } = usePrices(place);
  if (!prices || !priced) return null;
  return (
    <PictureCard topic="crops" title={t("prices")} href={`${base}/crops`}>
      <ul className={s.prices}>
        {prices.crops.map((c) => (
          <li key={c.name}>
            <span>{crop(c.name)}</span>
            <span className="ftp-num">{t("perKg", { price: `₹${f.number(c.perKg)}` })}</span>
          </li>
        ))}
      </ul>
      <p className={s.small}>{prices.markets.join(", ")}, {f.date(prices.date, DAY)}. {prices.source}</p>
    </PictureCard>
  );
}

// ── Supporters ─────────────────────────────────────────────

export function Supporters({ base, ...place }: Place & { base: string }) {
  const { data } = useQuery(apiQuery(useOverviewQueries(place).supporters));
  return <SupporterLines supporters={data} stateSlug={place.state} districtSlug={place.district} allHref={`${base}/contributors`} />;
}
