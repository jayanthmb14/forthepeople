/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  TodayWeatherTile — the overview's weather card (v5.1)
// ═══════════════════════════════════════════════════════════════════════
//
//  One tappable row (a list item) that links to the Weather page:
//
//    [picture]  Today 29° / 17°            [pic] Tomorrow 29° / 18°
//               4% chance of rain                4% chance of rain
//    18° at 24 Dec, 10:30 pm IST, clear night
//    Forecast: Open-Meteo.com, 24 Dec, 10:05 pm IST
//
//  Today's high and low come first: the site is published every few hours,
//  so no value here is ever "now". The latest reading (chooseCurrent, at
//  most STORED_FRESH_HOURS old) carries its own time. With no forecast the
//  tile says when our last reading was taken. Renders nothing while loading
//  or when there is no weather data at all.
"use client";

import Link from "next/link";
import { useWeather } from "@/hooks/useRealtimeData";
import type { WeatherReading } from "@/hooks/useRealtimeData";
import { useDistrictName } from "@/i18n/client";
import { kindFromText } from "@/lib/weather/codes";
import { FORECAST_SOURCES, chooseCurrent, todayOf, tomorrowOf, wholeDays, type ForecastCurrent, type ForecastDay, type ForecastSourceKey } from "@/lib/weather/forecast";
import { useForecast } from "@/lib/weather/use-forecast";
import { useClientNow } from "@/components/district/page-kit";
import { WeatherArt } from "@/components/weather/WeatherArt";
import { useWeatherText } from "@/components/weather/useWeatherText";
import type { WeatherKind } from "@/lib/weather/codes";

interface TileReading {
  temp: number;
  kind: WeatherKind;
  night: boolean;
  time: string;
}

const hourIST = (iso: string) => new Date(new Date(iso).getTime() + 330 * 60_000).getUTCHours();

/** The latest reading young enough to show, ours or the forecast service's. */
function latestReading(latest: WeatherReading | undefined, live: ForecastCurrent | null, nowMs: number): TileReading | null {
  const choice = chooseCurrent(latest?.recordedAt, live, nowMs);
  if (choice === "live" && live) return { temp: live.temperature, kind: live.kind, night: live.isDay === false, time: live.time };
  if (choice === "stored" && latest && typeof latest.temperature === "number") {
    const h = hourIST(latest.recordedAt);
    return { temp: latest.temperature, kind: kindFromText(latest.conditions), night: h < 6 || h >= 19, time: latest.recordedAt };
  }
  return null;
}

function Day({ day, label, size }: { day: ForecastDay; label: string; size: number }) {
  const w = useWeatherText();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
      <WeatherArt kind={day.kind} size={size} title={w.kindLabel(day.kind)} />
      <div>
        <div style={{ fontSize: 14, lineHeight: "20px", color: "var(--ftp-text)" }}>
          {label}{" "}
          <strong className="ftp-num" style={{ fontSize: 16 }}>
            {w.deg(day.tMax)} / {w.deg(day.tMin)}
          </strong>
        </div>
        {day.rainChance !== null && (
          <div style={{ fontSize: 13, lineHeight: "18px", color: "var(--ftp-text-2)" }}>{w.t("forecast.chance", { pct: w.pct(day.rainChance) })}</div>
        )}
      </div>
    </div>
  );
}

const quiet = { margin: "8px 0 0", fontSize: 13, lineHeight: "18px", color: "var(--ftp-text-2)" } as const;

export default function TodayWeatherTile({ locale, state, district }: { locale: string; state: string; district: string }) {
  const w = useWeatherText();
  const nowMs = useClientNow();
  const districtName = useDistrictName(state, district);
  const { data: weather } = useWeather(district, state);
  const { data: forecast, isLoading: forecastLoading } = useForecast(state, district);
  if (!nowMs || forecastLoading) return null;

  const latest = weather?.data?.[0];
  const primary = forecast?.primary ?? null;
  const days = primary ? wholeDays(primary.days) : [];
  const today = todayOf(days, nowMs);
  const tomorrow = tomorrowOf(days, nowMs);
  const reading = latestReading(latest, primary?.current ?? null, nowMs);
  if (!today && !tomorrow && !reading && !latest) return null;

  return (
    <li>
      <Link
        href={`/${locale}/${state}/${district}/weather`}
        aria-label={w.t("tile.aria", { district: districtName })}
        style={{ display: "block", padding: "12px 16px", textDecoration: "none", color: "inherit" }}
      >
        {(today || tomorrow) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 28px", alignItems: "center" }}>
            {today && <Day day={today} label={w.t("forecast.today")} size={40} />}
            {tomorrow && <Day day={tomorrow} label={w.t("forecast.tomorrow")} size={today ? 32 : 40} />}
          </div>
        )}
        {reading ? (
          <p suppressHydrationWarning style={quiet}>
            {w.t("tile.reading", { temp: w.degExact(reading.temp), time: w.when(reading.time), sky: w.kindLabel(reading.kind, reading.night) })}
          </p>
        ) : (
          !today && latest && (
            <p suppressHydrationWarning style={quiet}>
              {w.t("tile.old", { when: w.when(latest.recordedAt) })}
            </p>
          )
        )}
        {primary && forecast && (
          <p suppressHydrationWarning style={{ ...quiet, margin: "2px 0 0" }}>
            {w.t("tile.source", { source: FORECAST_SOURCES[primary.source as ForecastSourceKey].label, time: w.when(forecast.fetchedAt) })}
          </p>
        )}
      </Link>
    </li>
  );
}
