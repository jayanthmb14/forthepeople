// Weather & rain (design v6): "What will the weather be, and are we
// getting enough rain?"
//
//    PageHeader (the answer: today and tomorrow) → the latest reading, four
//    figures at most → the next 7 days, one row per day, a tap opens the
//    day → rain this year against normal, one chart → the stored readings,
//    closed → AI insight → news → Share / CSV.
//
//  Honesty rules on this page:
//   • ONE latest reading (chooseCurrent, src/lib/weather/forecast.ts): our
//     stored reading when it is at most 3 hours old; otherwise the forecast
//     service's current value, labelled with its source and time; otherwise
//     our old reading with "N days old" and the header's stale notice.
//     An old stored reading is never shown as today's weather.
//   • The forecast (GET /api/data/forecast) is Open-Meteo, checked against
//     OpenWeather's forecast when the key is set: each day says whether the
//     two agree within 3°. Source, licence and fetch time are said once,
//     under the week, and in the day's sheet. No forecast: one plain line.
//   • Stored OpenWeather readings use metric units: wind is metres per
//     second there, so it is shown ×3.6 as km/h, and rain is the last
//     hour's rain, so it is labelled that way.
//   • Rain adds up only the months the source has published for the latest
//     year, and names them; it says "this year" only when that year is the
//     current one. The chart needs at least two months. A missing figure is
//     left out, never shown as a dash or a zero.
//
//  Every word is in page_weather (en / kn / hi). Month and day names come
//  from Intl in the reader's language. Condition words from the feed are
//  shown as published in English; other languages get the matching plain
//  word (cond.*) when one is known. The CSV keeps English column names.
"use client";

import { use, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import AIInsightCard from "@/components/common/AIInsightCard";
import NoDataCard from "@/components/common/NoDataCard";
import ModuleNews from "@/components/district/ModuleNews";
import { useWeather, useRainfall } from "@/hooks/useRealtimeData";
import type { WeatherReading } from "@/hooks/useRealtimeData";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { LoadingShell, ModulePage, PageHeader, Section, StatStrip, StatTile } from "@/components/district/ui";
import { ChartCard, CHART_AXIS, CHART_MUTED, chartTooltipStyle } from "@/components/district/visuals";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { PageActions, ReadingAge, useClientNow } from "@/components/district/page-kit";
import { Row, RowFold, Rows } from "@/components/services-2/rows";
import { downloadCSV, todayISO } from "@/lib/csv";
import { kindFromText } from "@/lib/weather/codes";
import { AGREE_TOLERANCE_C, FORECAST_SOURCES, STORED_FRESH_HOURS, aboutSameTime, chooseCurrent, todayOf, tomorrowOf, upcomingDays, wholeDays, type ForecastDay } from "@/lib/weather/forecast";
import { useForecast } from "@/lib/weather/use-forecast";
import { ForecastDaySheet, SourceLine } from "@/components/weather/ForecastDaySheet";
import { useWeatherText } from "@/components/weather/useWeatherText";

/** How many stored readings the closed list holds. */
const LIST_POINTS = 24;

// English month names for the CSV file only (spreadsheets read it).
const MONTHS_LONG_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const SOURCE_LINKS: Record<string, string> = {
  openweathermap: "https://openweathermap.org",
  imd: "https://mausam.imd.gov.in",
};
const IMD = { label: "IMD", href: SOURCE_LINKS.imd };

const bold = (c: React.ReactNode) => <strong>{c}</strong>;

/** The one reading the page calls the latest. */
interface NowView {
  /** stored = our fresh reading · live = forecast service · storedOld = our old reading. */
  origin: "stored" | "live" | "storedOld";
  time: string;
  temp: number | null;
  feels: number | null;
  humidity: number | null;
  windKmh: number | null;
  windDir: string | null;
  sky: string | null;
  source: { label: string; href?: string };
}

/** A source name → { label, href } when we know its website. */
function sourceOf(name: string | null | undefined): { label: string; href?: string } | undefined {
  if (!name) return undefined;
  const key = name.toLowerCase().replace(/[^a-z]/g, "");
  const href = SOURCE_LINKS[key] ?? (key.startsWith("imd") ? SOURCE_LINKS.imd : undefined);
  return { label: name, href };
}

/** OpenWeatherMap readings (metric units): wind in m/s, rain = last hour. */
const isOWM = (source: string | null | undefined) => /openweather/i.test(source ?? "");

/** Wind in km/h: OpenWeatherMap sends m/s; other sources are stored as km/h. */
function windKmh(r: WeatherReading): number | null {
  if (r.windSpeed === null || r.windSpeed === undefined) return null;
  return isOWM(r.source) ? r.windSpeed * 3.6 : r.windSpeed;
}

/** Condition text from the feed → one of the cond.* message keys, or null. */
function conditionKey(conditions?: string | null): string | null {
  const c = (conditions ?? "").toLowerCase();
  if (!c) return null;
  if (/thunder|storm/.test(c)) return "storm";
  if (/drizzle/.test(c)) return "drizzle";
  if (/rain|shower/.test(c)) return "rain";
  if (/snow/.test(c)) return "snow";
  if (/mist|fog/.test(c)) return "fog";
  if (/haze|smoke|dust/.test(c)) return "haze";
  if (/overcast|broken/.test(c)) return "overcast";
  if (/scattered|few|partly/.test(c)) return "partlyCloudy";
  if (/cloud/.test(c)) return "cloudy";
  if (/clear|sun/.test(c)) return "clear";
  return null;
}

/** Night by the clock (India time): "clear night", not "sunny". */
function isNight(iso: string): boolean {
  const hour = new Date(new Date(iso).getTime() + 330 * 60_000).getUTCHours();
  return hour < 6 || hour >= 19;
}

/**
 * The feed is polled every few minutes but the observation changes less
 * often, so consecutive rows often repeat. Keep only the newest row of
 * each run of identical readings (input is newest first).
 */
function distinctReadings<T extends { temperature?: number | null; humidity?: number | null; conditions?: string | null; rainfall?: number | null }>(rows: T[]): T[] {
  const out: T[] = [];
  let prevKey: string | null = null;
  for (const r of rows) {
    const key = `${r.temperature}|${r.humidity}|${r.conditions}|${r.rainfall}`;
    if (key !== prevKey) out.push(r);
    prevKey = key;
  }
  return out;
}

type Opened = { kind: "reading"; id: string } | { kind: "day"; date: string } | null;

function WeatherPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_weather");
  const f = useFormat();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const now = useClientNow();
  const { data: weatherData, isLoading: wLoading } = useWeather(district, state);
  const { data: rainfallData, isLoading: rLoading } = useRainfall(district, state);
  const { data: forecast, isLoading: fLoading } = useForecast(state, district);
  const w = useWeatherText();
  const [opened, setOpened] = useState<Opened>(null);

  // ── Formatters (all in the reader's language) ──
  const num = (v: number, digits = 1) => f.number(v, { maximumFractionDigits: digits });
  const deg = (v: number) => `${num(v)}°C`;
  const mm = (v: number) => t("mm", { v: f.number(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
  const signedMm = (v: number) => t("mm", { v: f.number(v, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" }) });
  const pct = (share: number) => f.number(share, { style: "percent", maximumFractionDigits: 0 });
  /** "12 Sep, 02:30 pm" in IST. */
  const when = (iso: string) => f.date(iso, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  /** A month of a year, e.g. { month: "short", year: "2-digit" } → "Jan 25". */
  const monthOf = (year: number, month: number, opts: Intl.DateTimeFormatOptions) => f.date(Date.UTC(year, month - 1, 15), opts);
  /** The feed's condition words, or the plain word in the reader's language. */
  const condText = (c?: string | null): string | null => {
    if (!c) return null;
    if (f.locale === "en") return c;
    const key = conditionKey(c);
    return key ? t(`cond.${key}`) : c;
  };

  const readings = useMemo(() => weatherData?.data ?? [], [weatherData]);
  const latest = readings[0];

  // ── Forecast (Open-Meteo, checked against OpenWeather when configured) ──
  const primary = forecast?.primary ?? null;
  const live = primary?.current ?? null;
  const whole = useMemo(() => (primary ? wholeDays(primary.days) : []), [primary]);
  const days = useMemo(() => (now > 0 ? upcomingDays(whole, now, 7) : []), [whole, now]);
  const today = now > 0 ? todayOf(whole, now) : null;
  const tomorrow = now > 0 ? tomorrowOf(whole, now) : null;
  const checkFor = (date: string) => forecast?.checks.find((c) => c.date === date) ?? null;
  const checkDayFor = (date: string) => (forecast?.check ? wholeDays(forecast.check.days) : []).find((d) => d.date === date) ?? null;
  const checkSource = forecast?.check?.source ?? null;

  // ── Which "right now": our stored reading when fresh, else the
  //    live value from the forecast service, else our old reading (grey). ──
  const choice = now > 0 ? chooseCurrent(latest?.recordedAt, live, now) : "none";
  // While the forecast is still loading, don't flash our old reading (and
  // the stale notice) for a second before the live value replaces it.
  const waitingForLive = fLoading && choice === "storedOld";
  let nowView: NowView | null = null;
  if (choice === "live" && live && primary) {
    const src = FORECAST_SOURCES[primary.source];
    nowView = {
      origin: "live",
      time: live.time,
      temp: live.temperature,
      feels: live.feelsLike,
      humidity: live.humidity,
      windKmh: live.windKmh,
      windDir: live.windDir,
      sky: w.kindLabel(live.kind, live.isDay === false),
      source: { label: src.label, href: src.url },
    };
  } else if ((choice === "stored" || (choice === "storedOld" && !waitingForLive)) && latest) {
    nowView = {
      origin: choice,
      time: latest.recordedAt,
      temp: latest.temperature ?? null,
      feels: latest.feelsLike ?? null,
      humidity: latest.humidity ?? null,
      windKmh: windKmh(latest),
      windDir: latest.windDir ?? null,
      sky: latest.conditions ? w.kindLabel(kindFromText(latest.conditions), isNight(latest.recordedAt)) : null,
      source: sourceOf(latest.source) ?? { label: latest.source },
    };
  }

  // Rainfall rows, newest month first (the API sorts months ascending inside each year).
  const rainfallRows = useMemo(() => [...(rainfallData?.data ?? [])].sort((a, b) => b.year - a.year || b.month - a.month), [rainfallData]);
  const latestRain = rainfallRows[0];

  // Monthly rainfall chart data: the last 24 months, oldest → newest.
  const chartData = rainfallRows
    .slice(0, 24)
    .map((r) => ({
      label: monthOf(r.year, r.month, { month: "short", year: "2-digit" }),
      longLabel: monthOf(r.year, r.month, { month: "long", year: "numeric" }),
      actual: r.rainfall,
      normal: r.normal,
      departure: r.departure,
    }))
    .reverse();
  const belowNormal = chartData.filter((d) => d.actual < d.normal).length;
  const latestMonthLabel = latestRain ? monthOf(latestRain.year, latestRain.month, { month: "long", year: "numeric" }) : undefined;

  // Rain this year so far: the months published for the latest year.
  const yearRows = latestRain ? rainfallRows.filter((r) => r.year === latestRain.year).sort((a, b) => a.month - b.month) : [];
  const yearActual = yearRows.reduce((s, r) => s + r.rainfall, 0);
  const yearNormal = yearRows.reduce((s, r) => s + r.normal, 0);
  const showYear = yearRows.length > 0 && yearNormal > 0;
  const yearShare = showYear ? yearActual / yearNormal : 0;
  const yearPeriod =
    !latestRain || yearRows.length === 0
      ? ""
      : yearRows.length === 1
        ? monthOf(latestRain.year, yearRows[0].month, { month: "long", year: "numeric" })
        : t("rain.periodRange", {
            from: monthOf(latestRain.year, yearRows[0].month, { month: "short" }),
            to: monthOf(latestRain.year, yearRows[yearRows.length - 1].month, { month: "short" }),
            year: String(latestRain.year),
          });
  // "This year" only when the newest monthly figures really are this year's.
  const rainIsThisYear = Boolean(latestRain && now > 0 && latestRain.year === new Date(now).getUTCFullYear());

  // The stored readings, newest first, without repeats. The collector stopped
  // for months once, so every row carries its own date.
  const listRows = useMemo(() => distinctReadings(readings).slice(0, LIST_POINTS), [readings]);
  const listTemps = listRows.filter((r) => typeof r.temperature === "number");
  const coolest = listTemps.length > 1 ? listTemps.reduce((a, b) => ((b.temperature as number) < (a.temperature as number) ? b : a)) : null;
  const warmest = listTemps.length > 1 ? listTemps.reduce((a, b) => ((b.temperature as number) > (a.temperature as number) ? b : a)) : null;

  function handleDownload() {
    downloadCSV(
      rainfallRows.slice(0, 60).map((r) => ({
        Month: MONTHS_LONG_EN[r.month - 1],
        Year: r.year,
        "Actual Rainfall (mm)": r.rainfall,
        "Normal Rainfall (mm)": r.normal,
        "Departure (mm)": r.departure,
        Source: r.source,
      })),
      `forthepeople_${district}_rainfall_${todayISO()}.csv`,
    );
  }

  const rainLabel = (r: WeatherReading) => (isOWM(r.source) ? t("tiles.rainHour") : t("tiles.rain"));

  // Our fresh reading against the forecast service's value for about the same
  // time (Sept 2026 audit: an afternoon reading and a night value are not
  // compared at all).
  const second =
    nowView?.origin === "stored" && nowView.temp !== null && latest && live && primary && aboutSameTime(latest.recordedAt, live.time)
      ? { agree: Math.abs(live.temperature - nowView.temp) <= AGREE_TOLERANCE_C, temp: live.temperature, time: live.time, source: FORECAST_SOURCES[primary.source].label }
      : null;

  // The answer: today, tomorrow; the latest reading when there is no forecast.
  const daySentence = (d: ForecastDay | null, which: "today" | "tomorrow") =>
    d && d.tMax !== null && d.tMin !== null
      ? t(d.rainChance !== null ? `answer.${which}` : `answer.${which}NoChance`, { district: districtName, max: w.deg(d.tMax), min: w.deg(d.tMin), chance: w.pct(d.rainChance) })
      : null;
  const forecastAnswer = [daySentence(today, "today"), daySentence(tomorrow, "tomorrow")].filter(Boolean).join(" ");
  const answer =
    forecastAnswer ||
    (nowView && nowView.temp !== null
      ? t(nowView.sky ? "answer.reading" : "answer.readingNoSky", { district: districtName, when: when(nowView.time), temp: deg(nowView.temp), sky: nowView.sky ?? "" })
      : undefined);

  // What the sheet shows.
  const openReading = opened?.kind === "reading" ? readings.find((r) => r.id === opened.id) ?? null : null;
  const openDay = opened?.kind === "day" ? whole.find((d) => d.date === opened.date) ?? null : null;
  const windText = (r: WeatherReading) => {
    const v = windKmh(r);
    return v === null ? null : `${w.kmh(v)}${r.windDir ? ` · ${w.dir(r.windDir)}` : ""}`;
  };

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("weather")}
        description={answer}
        // The source of the reading shown; none until it loads (never IMD, which we do not read: Sept 2026 audit).
        source={nowView ? nowView.source : undefined}
        freshness={nowView ? { asOf: nowView.time, thresholdHours: STORED_FRESH_HOURS, maxAgeDays: 1 } : undefined}
      />

      {(fLoading || wLoading || rLoading) && !latest && !primary && rainfallRows.length === 0 && <LoadingShell rows={4} />}
      {!wLoading && !rLoading && !fLoading && !latest && !primary && rainfallRows.length === 0 && <NoDataCard module="weather" district={district} state={state} />}

      {nowView && nowView.temp !== null && (
        <Section title={nowView.origin === "storedOld" ? t("now.old") : t("now.title")}>
          <StatStrip>
            <StatTile label={t("sheet.temp")} value={deg(nowView.temp)} sub={nowView.sky ?? undefined} />
            {nowView.feels !== null && <StatTile label={t("tiles.feels")} value={deg(nowView.feels)} />}
            {nowView.humidity !== null && <StatTile label={t("tiles.humidity")} value={w.pct(nowView.humidity)} />}
            {nowView.windKmh !== null && <StatTile label={t("tiles.wind")} value={w.kmh(nowView.windKmh)} sub={nowView.windDir ? t("now.from", { dir: w.dir(nowView.windDir) }) : undefined} />}
          </StatStrip>
          {nowView.origin === "storedOld" ? (
            <div style={{ marginTop: 8 }}>
              <ReadingAge at={nowView.time} maxAgeHours={STORED_FRESH_HOURS} withTime now={now} />
            </div>
          ) : (nowView.origin === "stored" || second) && (
            <p className="ftp-label ftp-prose" style={{ marginTop: 8, fontWeight: 400 }} suppressHydrationWarning>
              {[
                // A live value's time and source are in the line under the title.
                nowView.origin === "stored" ? t("now.stored", { source: nowView.source.label, time: when(nowView.time) }) : null,
                second ? t(second.agree ? "now.checkAgree" : "now.checkDiffer", { source: second.source, temp: deg(second.temp), time: w.time(second.time) }) : null,
              ].filter(Boolean).join(" ")}
            </p>
          )}
        </Section>
      )}

      {/* The next 7 days: tap a day for every detail. */}
      {primary && forecast && days.length > 0 && (
        <Section title={t("forecast.title")}>
          <Rows label={t("forecast.title")}>
            {days.map((d) => (
              <Row
                key={d.date}
                title={<span suppressHydrationWarning>{`${w.dayName(d.date, now, "long")}, ${w.dateShort(d.date)}`}</span>}
                sub={[w.kindLabel(d.kind), d.rainChance !== null ? t("forecast.chance", { pct: w.pct(d.rainChance) }) : null].filter(Boolean).join(" · ")}
                aside={d.tMax !== null && d.tMin !== null ? <span className="ftp-num" style={{ whiteSpace: "nowrap" }}>{t("forecast.highLow", { max: w.deg(d.tMax), min: w.deg(d.tMin) })}</span> : undefined}
                onOpen={() => setOpened({ kind: "day", date: d.date })}
              />
            ))}
          </Rows>
          <SourceLine source={primary.source} fetchedAt={forecast.fetchedAt} />
        </Section>
      )}
      {forecast && !primary && <p className="ftp-body ftp-prose" style={{ marginTop: 16 }}>{t("forecast.empty")}</p>}

      {/* Rain this year against normal. */}
      {!rLoading && latestRain && (showYear || chartData.length > 1) && (
        <Section title={rainIsThisYear ? t("rain.title") : t("rain.titlePast", { year: String(latestRain.year) })}>
          {showYear && (
            <p className="ftp-body ftp-prose" style={{ marginBottom: 12 }}>
              {t.rich("rain.yearExplain", { period: yearPeriod, actual: mm(yearActual), normal: mm(yearNormal), pct: pct(yearShare), district: districtName, b: bold })}
              {!rainIsThisYear && <> {t("rain.newest")}</>}
            </p>
          )}
          {chartData.length > 1 && (
            <ChartCard
              title={t("monthly.title")}
              onCsv={handleDownload}
              units={t("monthly.units")}
              simple={t.rich("monthly.simple", { below: f.number(belowNormal), total: f.number(chartData.length), b: bold })}
              legend={[
                { label: t("monthly.actual"), swatch: "var(--hue)" },
                { label: t("monthly.normal"), swatch: CHART_MUTED },
              ]}
              source={sourceOf(latestRain.source) ?? IMD}
              asOfPeriod={latestMonthLabel}
              table={chartData.map((d) => ({ label: d.longLabel, value: t("monthly.tableRow", { actual: mm(d.actual), normal: mm(d.normal), diff: signedMm(d.departure) }) }))}
            >
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData} margin={{ top: 5, right: 8, bottom: 20, left: 0 }} barGap={2}>
                  <CartesianGrid stroke="var(--ftp-border)" vertical={false} />
                  <XAxis dataKey="label" tick={CHART_AXIS} interval="preserveStartEnd" minTickGap={24} />
                  <YAxis tick={CHART_AXIS} width={40} tickFormatter={(v) => num(Number(v), 0)} />
                  <Tooltip contentStyle={chartTooltipStyle} formatter={(v, name) => [mm(Number(v)), name]} labelFormatter={(_, payload) => payload?.[0]?.payload?.longLabel ?? ""} />
                  <Bar dataKey="actual" fill="var(--hue)" name={t("monthly.actual")} isAnimationActive={false} />
                  <Bar dataKey="normal" fill={CHART_MUTED} name={t("monthly.normal")} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          )}
        </Section>
      )}

      {/* What we stored, newest first; closed, because the week above answers most readers. */}
      {!wLoading && listRows.length > 1 && (
        <Section title={t("readings.title")}>
          <RowFold
            title={t("readings.show", { n: f.number(listRows.length) })}
            note={
              coolest && warmest
                ? t("readings.note", { min: deg(coolest.temperature as number), minAt: when(coolest.recordedAt), max: deg(warmest.temperature as number), maxAt: when(warmest.recordedAt) })
                : undefined
            }
          >
            {listRows.map((r) => (
              <Row
                key={r.id}
                title={when(r.recordedAt)}
                sub={[condText(r.conditions), typeof r.humidity === "number" ? `${t("tiles.humidity")} ${w.pct(r.humidity)}` : null].filter(Boolean).join(" · ") || undefined}
                aside={typeof r.temperature === "number" ? <span className="ftp-num">{deg(r.temperature)}</span> : undefined}
                onOpen={() => setOpened({ kind: "reading", id: r.id })}
              />
            ))}
          </RowFold>
        </Section>
      )}

      <ModuleNews district={district} state={state} locale={locale} module="weather" />

      {latest && <AIInsightCard module="weather" district={district} />}

      <PageActions
        locale={locale}
        district={district}
        moduleSlug="weather"
        shareText={forecastAnswer && today ? `${forecastAnswer} (${f.date(today.date, { day: "numeric", month: "short", year: "numeric" })})` : answer ?? t("shareEmpty", { district: districtName })}
        onCsv={rainfallRows.length > 0 ? handleDownload : undefined}
        csvLabel={t("end.csv")}
      />

      <DetailSheet
        open={!!openReading}
        onClose={() => setOpened(null)}
        title={openReading ? t("sheet.readingTitle", { when: when(openReading.recordedAt) }) : ""}
        subtitle={openReading ? condText(openReading.conditions) ?? undefined : undefined}
      >
        {openReading && (
          <DetailList
            rows={[
              { label: t("sheet.temp"), value: typeof openReading.temperature === "number" ? deg(openReading.temperature) : null },
              { label: t("tiles.feels"), value: typeof openReading.feelsLike === "number" ? deg(openReading.feelsLike) : null },
              { label: t("tiles.humidity"), value: typeof openReading.humidity === "number" ? w.pct(openReading.humidity) : null },
              { label: t("tiles.wind"), value: windText(openReading) },
              { label: rainLabel(openReading), value: typeof openReading.rainfall === "number" ? mm(openReading.rainfall) : null },
              { label: t("sheet.pressure"), value: typeof openReading.pressure === "number" ? t("hpa", { v: num(openReading.pressure, 0) }) : null },
              { label: t("sheet.visibility"), value: typeof openReading.visibility === "number" ? t("km", { v: num(openReading.visibility) }) : null },
              { label: t("sheet.source"), value: openReading.source },
            ]}
          />
        )}
      </DetailSheet>

      {/* One forecast day. */}
      {primary && forecast && (
        <ForecastDaySheet
          day={openDay}
          now={now}
          source={primary.source}
          fetchedAt={forecast.fetchedAt}
          check={openDay ? checkFor(openDay.date) : null}
          checkDay={openDay ? checkDayFor(openDay.date) : null}
          checkSource={checkSource}
          onClose={() => setOpened(null)}
        />
      )}
    </ModulePage>
  );
}

export default function WeatherPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("weather")}>
      <WeatherPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
