/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Verifier: weather — the temperature we show vs a second source
//
// The weather page shows the newest WeatherReading (OpenWeather, or
// Open-Meteo when OpenWeather failed). We ask the OTHER service for the
// same district now and compare the temperatures: within ±3 °C and at
// most 90 minutes apart → both independent services agree → "verified".
// A stored reading older than 3 hours is not compared ("stored-too-old";
// the freshness check reports it as stale).
// Open-Meteo is asked once for all districts (it limits shared addresses);
// if it refuses, those rows say "not checked" and the run does not fail.
// ═══════════════════════════════════════════════════════════
import { prisma } from "@/lib/db";
import { DISTRICT_CENTROIDS } from "@/lib/geo/district-centroids";
import { weatherCityName } from "@/scraper/lib/district-aliases";
import {
  OPEN_METEO_SOURCE,
  OPENWEATHER_SOURCE,
  openMeteoUrl,
  openWeatherCurrentUrl,
  parseOpenMeteo,
  parseOpenWeather,
  weatherProblems,
  type WeatherSample,
} from "@/scraper/lib/weather-sources";
import { compareTemperature, decideStatus, fmtNumber, WEATHER_MAX_STORED_AGE_MIN, WEATHER_TOLERANCE_C } from "./compare";
import { DeadlineError, errText, fetchJson, politeFetch } from "./http";
import type { DistrictRef, SourceCheck, VerifierOutput, VerifyContext } from "./types";

/** Open-Meteo would not answer: its limit or an outage, not a fault in our data. */
class SourceRefused extends Error {}

export const OPEN_METEO_RETRY_PAUSE_MS = 10_000;

const pointOf = (d: DistrictRef) => DISTRICT_CENTROIDS[`${d.stateSlug}/${d.slug}`];

/** One Open-Meteo reply per district, in order, from a single request with one retry. */
async function openMeteoAll(districts: DistrictRef[], deadlineMs: number): Promise<unknown[]> {
  const points = districts.map((d) => pointOf(d)!);
  const url = openMeteoUrl(points.map((p) => p.lat), points.map((p) => p.lng));
  for (let attempt = 0; ; attempt++) {
    let why: string;
    try {
      const res = await politeFetch(url, { deadlineMs, timeoutMs: 10_000 });
      if (res.ok) {
        const body: unknown = await res.json();
        const list = Array.isArray(body) ? body : [body];
        if (list.length !== districts.length) throw new Error(`Open-Meteo answered ${list.length} of ${districts.length} places`);
        return list;
      }
      why = `HTTP ${res.status} from api.open-meteo.com`;
      // Another 4xx means our request is wrong: that is a fault to report.
      if (res.status !== 429 && res.status !== 403 && res.status < 500) throw new Error(why);
    } catch (err) {
      const network = err instanceof TypeError || (err instanceof Error && err.name === "TimeoutError");
      if (!network) throw err;
      why = errText(err);
    }
    if (attempt > 0 || Date.now() + OPEN_METEO_RETRY_PAUSE_MS + 2_000 > deadlineMs) throw new SourceRefused(why);
    await new Promise((r) => setTimeout(r, OPEN_METEO_RETRY_PAUSE_MS));
  }
}

async function openWeatherNow(d: DistrictRef, deadlineMs: number): Promise<WeatherSample> {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new Error("OPENWEATHER_API_KEY not set");
  // Same point as the collector (district HQ lat/lon); town name only without one.
  const point = DISTRICT_CENTROIDS[`${d.stateSlug}/${d.slug}`];
  const url = openWeatherCurrentUrl(point ?? { city: weatherCityName(d.slug, d.name) }, key);
  const s = parseOpenWeather(await fetchJson(url, { deadlineMs, timeoutMs: 10_000 }));
  if (!s) throw new Error("OpenWeather reply had no temperature");
  return s;
}

/** Display name of a stored source label. */
function shortSource(label: string): string {
  if (label === OPEN_METEO_SOURCE) return "Open-Meteo";
  return label;
}

export async function verifyWeather(ctx: VerifyContext): Promise<VerifierOutput> {
  const out: VerifierOutput = { records: [], reviews: [], errors: [] };
  const latest = (districtId: string) =>
    prisma.weatherReading.findFirst({
      where: { districtId },
      orderBy: { recordedAt: "desc" },
      select: { id: true, temperature: true, source: true, recordedAt: true },
    });
  const ageMinOf = (at: Date) => (ctx.now.getTime() - at.getTime()) / 60_000;
  const readings: Array<{ d: DistrictRef; stored: Awaited<ReturnType<typeof latest>> }> = [];
  for (const d of ctx.districts) readings.push({ d, stored: await latest(d.id) });

  // Every district whose reading is to be compared with Open-Meteo, in one request.
  const wanted = readings
    .filter(({ d, stored }) => stored && stored.temperature !== null && stored.source !== OPEN_METEO_SOURCE && ageMinOf(stored.recordedAt) <= WEATHER_MAX_STORED_AGE_MIN && pointOf(d))
    .map((r) => r.d);
  const meteo = new Map<string, unknown>();
  let meteoFailure: unknown = null;
  if (wanted.length > 0 && Date.now() <= ctx.deadlineMs - 5_000) {
    try {
      const list = await openMeteoAll(wanted, ctx.deadlineMs);
      wanted.forEach((d, i) => meteo.set(d.id, list[i]));
    } catch (err) {
      meteoFailure = err;
      // A refusal is not a problem with what we show; anything else is reported once.
      if (err instanceof SourceRefused) ctx.log(`weather: Open-Meteo not available (${err.message}); not checked`);
      else out.errors.push(err instanceof DeadlineError ? "weather: time budget used up" : `weather/open-meteo: ${errText(err)}`);
    }
  }

  for (const { d, stored } of readings) {
    if (Date.now() > ctx.deadlineMs - 5_000) {
      out.errors.push("weather: time budget used up");
      break;
    }
    const key = `weather:${d.slug}`;
    const base = {
      datasetKey: key,
      dataset: "weather" as const,
      stateSlug: d.stateSlug,
      districtSlug: d.slug,
      entityType: "WeatherReading",
      tolerance: `±${WEATHER_TOLERANCE_C} °C`,
    };
    if (!stored || stored.temperature === null) {
      out.records.push({ ...base, kind: "cross-source", entityId: stored?.id ?? null, dataDate: stored?.recordedAt ?? null, primarySource: stored?.source ?? "—", primaryValue: null, sources: [], agreed: null, status: "unchecked", reason: "no-stored-data", notes: "No weather reading stored for this district." });
      continue;
    }
    const ageMin = ageMinOf(stored.recordedAt);
    const shown = `${fmtNumber(stored.temperature)} °C`;
    if (ageMin > WEATHER_MAX_STORED_AGE_MIN) {
      out.records.push({ ...base, kind: "cross-source", entityId: stored.id, dataDate: stored.recordedAt, primarySource: shortSource(stored.source), primaryValue: shown, sources: [], agreed: null, status: "unchecked", reason: "stored-too-old", notes: `The reading we show is ${Math.round(ageMin / 60)} h old; not compared.` });
      continue;
    }

    const useOpenWeather = stored.source === OPEN_METEO_SOURCE;
    const otherLabel = useOpenWeather ? OPENWEATHER_SOURCE : "Open-Meteo";
    let check: SourceCheck;
    let note: string;
    if (!useOpenWeather && meteoFailure) {
      const why = `Open-Meteo: ${errText(meteoFailure)}`;
      out.records.push({ ...base, kind: "cross-source", entityId: stored.id, dataDate: stored.recordedAt, primarySource: shortSource(stored.source), primaryValue: shown, sources: [{ source: otherLabel, value: null, agreed: null, independent: true, url: null, asOf: null }], agreed: null, status: "unchecked", reason: "second-source-failed", notes: why });
      continue;
    }
    try {
      let other: WeatherSample;
      if (useOpenWeather) other = await openWeatherNow(d, ctx.deadlineMs);
      else {
        if (!pointOf(d)) throw new Error(`no coordinates for ${d.stateSlug}/${d.slug}`);
        const parsed = parseOpenMeteo(meteo.get(d.id));
        if (!parsed) throw new Error("Open-Meteo reply had no temperature");
        other = parsed;
      }
      const problems = weatherProblems(other, ctx.now.getTime());
      if (problems.length > 0) throw new Error(`reply rejected (${problems.join(", ")})`);
      const cmp = compareTemperature({ temperature: stored.temperature, recordedAt: stored.recordedAt }, other);
      check = {
        source: otherLabel,
        value: `${fmtNumber(other.temperature)} °C`,
        agreed: cmp.agreed,
        independent: true,
        url: useOpenWeather ? "https://openweathermap.org" : "https://open-meteo.com",
        asOf: other.recordedAt.toISOString(),
      };
      note = cmp.agreed === null
        ? `Readings ${Math.round(cmp.gapMinutes)} min apart; not compared.`
        : `${shown} vs ${check.value} (difference ${fmtNumber(cmp.diff)} °C, ${Math.round(cmp.gapMinutes)} min apart).`;
    } catch (err) {
      if (err instanceof DeadlineError) {
        out.errors.push("weather: time budget used up");
        break;
      }
      check = { source: otherLabel, value: null, agreed: null, independent: true, url: null, asOf: null };
      note = `${otherLabel}: ${errText(err)}`;
      out.errors.push(`weather/${d.slug}: ${errText(err)}`);
    }
    const noAnswer = check.value === null ? "second-source-failed" : "times-too-far-apart";
    const verdict = decideStatus([check], { primaryCounts: true, noAnswerReason: noAnswer });
    out.records.push({
      ...base,
      kind: "cross-source",
      entityId: stored.id,
      dataDate: stored.recordedAt,
      primarySource: shortSource(stored.source),
      primaryValue: shown,
      sources: [check],
      agreed: verdict.agreed,
      status: verdict.status,
      reason: verdict.reason,
      notes: note,
    });
  }
  ctx.log(`weather: ${out.records.length} checks (${out.records.filter((r) => r.status === "verified").length} verified, ${out.records.filter((r) => r.status === "disagreement").length} disagree)`);
  return out;
}
