/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The two pictures of the weather page:
//    NowCard   the latest reading: the sky, the temperature, three figures
//    WeekDays  the next 7 days: seven tiles, or one row per day where the
//              box is narrow; a press opens the day
// Words and numbers come from useWeatherText and the page.
"use client";

import { Droplet, Droplets, Thermometer, Wind } from "lucide-react";
import { Facts } from "@/components/district/pictures";
import s from "@/components/district/pictures.module.css";
import type { WeatherKind } from "@/lib/weather/codes";
import type { ForecastDay } from "@/lib/weather/forecast";
import { useWeatherText } from "./useWeatherText";
import { WeatherArt } from "./WeatherArt";

export function NowCard({
  kind,
  night,
  temp,
  sky,
  feels,
  humidity,
  windKmh,
  windDir,
}: {
  kind: WeatherKind | null;
  night: boolean;
  temp: string;
  sky: string | null;
  feels: string | null;
  humidity: number | null;
  windKmh: number | null;
  windDir: string | null;
}) {
  const w = useWeatherText();
  return (
    <div className={`ftp-card ftp-edge-top ${s.now}`}>
      <div className={s.nowMain}>
        {kind && <WeatherArt kind={kind} night={night} size={88} />}
        <p>
          <span className={s.nowTemp}>{temp}</span>
          {sky && <span className="ftp-title">{sky}</span>}
        </p>
      </div>
      <Facts
        rows={[
          { icon: Thermometer, label: w.t("tiles.feels"), value: feels },
          { icon: Droplets, label: w.t("tiles.humidity"), value: humidity === null ? null : w.pct(humidity) },
          { icon: Wind, label: windDir ? `${w.t("tiles.wind")}, ${w.t("now.from", { dir: w.dir(windDir) })}` : w.t("tiles.wind"), value: windKmh === null ? null : w.kmh(windKmh) },
        ]}
      />
    </div>
  );
}

export function WeekDays({ days, now, label, onOpen }: { days: ForecastDay[]; now: number; label: string; onOpen: (date: string) => void }) {
  const w = useWeatherText();
  return (
    <div className={s.weekBox}>
      <ul className={s.week} aria-label={label}>
        {days.map((d) => (
          <li key={d.date}>
            <button type="button" aria-haspopup="dialog" onClick={() => onOpen(d.date)} className={`ftp-card ftp-card-link ${s.day}`}>
              <span suppressHydrationWarning>
                <span className={s.dayName}>{w.dayName(d.date, now)}</span>{" "}
                <span className={s.dayDate}>{w.dateShort(d.date)}</span>
              </span>
              <span className={s.art}><WeatherArt kind={d.kind} size={52} /></span>
              <span className={s.sky}>{w.kindLabel(d.kind)}</span>
              <span className={s.figures}>
                {d.tMax !== null && d.tMin !== null && (
                  <span className={s.temps}>
                    <span className="sr-only">{w.t("forecast.sheet.max")}</span>
                    <span className={s.max}>{w.deg(d.tMax)}</span>
                    <span className="sr-only">{w.t("forecast.sheet.min")}</span>
                    <span className={s.min}>{w.deg(d.tMin)}</span>
                  </span>
                )}
                {d.rainChance !== null && (
                  <span className={s.rain} data-wet={d.rainChance >= 50}>
                    <Droplet size={14} aria-hidden fill={d.rainChance >= 50 ? "currentColor" : "none"} />
                    <span aria-hidden>{w.pct(d.rainChance)}</span>
                    <span className="sr-only">{w.t("forecast.chance", { pct: w.pct(d.rainChance) })}</span>
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
