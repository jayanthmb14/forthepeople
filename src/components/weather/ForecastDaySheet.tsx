/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Everything about one forecast day, in the page's DetailSheet: warmest /
// coolest, chance and amount of rain, strongest wind, sun strength, sunrise /
// sunset, what the second source says, one tip, the source and when we
// fetched it. SourceLine is also the week's source line on the page.
"use client";

import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { dayTip, type DayCheck, type ForecastDay, type ForecastSourceKey } from "@/lib/weather/forecast";
import { useWeatherText } from "./useWeatherText";

/** "Forecast from Open-Meteo.com (CC BY 4.0), fetched 10:05 pm IST." */
export function SourceLine({ source, fetchedAt }: { source: ForecastSourceKey; fetchedAt: string }) {
  const w = useWeatherText();
  const src = w.sourceOf(source);
  const a = (c: React.ReactNode) => (
    <a href={src.url} target="_blank" rel="noopener noreferrer" className="ftp-source">
      {c}
    </a>
  );
  return (
    <p className="ftp-label ftp-prose" style={{ marginTop: 8, fontWeight: 400 }} suppressHydrationWarning>
      {src.license
        ? w.t.rich("forecast.source", { source: src.label, license: src.license, time: w.when(fetchedAt), a })
        : w.t.rich("forecast.sourcePlain", { source: src.label, time: w.when(fetchedAt), a })}
    </p>
  );
}

export function ForecastDaySheet({
  day,
  now,
  source,
  fetchedAt,
  check,
  checkDay,
  checkSource,
  onClose,
}: {
  day: ForecastDay | null;
  now: number;
  source: ForecastSourceKey;
  fetchedAt: string;
  check?: DayCheck | null;
  checkDay?: ForecastDay | null;
  checkSource?: ForecastSourceKey | null;
  onClose: () => void;
}) {
  const w = useWeatherText();
  const { t } = w;
  const tip = day ? dayTip(day) : null;
  const checked = check && checkDay && checkSource ? { agree: check.agree, source: w.sourceOf(checkSource).label } : null;
  const name = day ? w.dayName(day.date, now, "long") : "";
  const dateLong = day ? w.dateLong(day.date) : "";
  const title = day ? (name === t("forecast.today") || name === t("forecast.tomorrow") ? `${name} · ${dateLong}` : dateLong) : "";

  return (
    <DetailSheet
      open={Boolean(day)}
      onClose={onClose}
      title={title}
      subtitle={day ? w.kindLabel(day.kind) : undefined}
    >
      {day && (
        <>
          <DetailList
            rows={[
              { label: t("forecast.sheet.max"), value: day.tMax !== null ? w.deg(day.tMax) : null },
              { label: t("forecast.sheet.min"), value: day.tMin !== null ? w.deg(day.tMin) : null },
              { label: t("forecast.sheet.chance"), value: day.rainChance !== null ? `${w.pct(day.rainChance)} · ${w.band(day.rainChance)}` : null },
              { label: t("forecast.sheet.amount"), value: day.rainMm !== null ? w.mm(day.rainMm) : null },
              {
                label: t("forecast.sheet.wind"),
                value: day.windMaxKmh !== null ? `${w.kmh(day.windMaxKmh)}${day.windDir ? ` · ${w.dir(day.windDir)}` : ""}` : null,
              },
              { label: t("forecast.uv"), value: w.uv(day.uvMax) },
              { label: t("forecast.sunrise"), value: day.sunrise ? w.time(day.sunrise) : null },
              { label: t("forecast.sunset"), value: day.sunset ? w.time(day.sunset) : null },
              {
                label: checkSource ? t("forecast.sheet.second", { source: w.sourceOf(checkSource).label }) : "",
                value:
                  checkDay && checkSource
                    ? checkDay.rainChance !== null
                      ? t("forecast.sheet.secondValue", { max: w.deg(checkDay.tMax), min: w.deg(checkDay.tMin), chance: w.pct(checkDay.rainChance) })
                      : t("forecast.sheet.secondValueNoChance", { max: w.deg(checkDay.tMax), min: w.deg(checkDay.tMin) })
                    : null,
              },
            ]}
          />
          {tip && <p className="ftp-body">{t(`forecast.tip.${tip}`)}</p>}
          <p className="ftp-body">
            {checked ? t(checked.agree ? "forecast.checkAgree" : "forecast.checkDiffer", { source: checked.source }) : t("forecast.checkOne")} {t("forecast.sheet.note")}
          </p>
          <SourceLine source={source} fetchedAt={fetchedAt} />
        </>
      )}
    </DetailSheet>
  );
}
