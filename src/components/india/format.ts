/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Locale-aware number, date and unit formatting for the India dashboard.
 *
 * Plain functions (no hooks), used by server components.
 * Digits stay Latin with Indian grouping (12,34,567) in every language,
 * as docs/I18N.md §4 asks.
 *
 * `formatIndicator` turns an IndiaIndicator row's value + machine unit
 * ("lakh_crore_inr", "per_1000_births", …) into a readable value and a
 * translated unit, e.g. 47.6 + "lakh_crore_inr" → "₹47.6" + "lakh crore".
 */

import { intlLocale, NUMBER_LOCALE } from "@/i18n/languages";
import { formatDate } from "@/i18n/format-date";
import type { Tr } from "./i18n";

function fmtNumber(
  locale: string,
  n: number,
  opts?: Intl.NumberFormatOptions,
): string {
  return n.toLocaleString(NUMBER_LOCALE, opts);
}

/** Up to `max` decimals, fewer when the number is whole. */
export function fmtDecimal(locale: string, n: number, max = 2): string {
  return fmtNumber(locale, n, { maximumFractionDigits: max });
}

/** Full dates use dateStyle "medium": "26 Jan 1950" / "26 ಜನವರಿ 1950"
 *  (Kannada is written day first, src/i18n/format-date.ts). */
export function fmtDate(
  locale: string,
  d: Date | string | number,
  opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  return formatDate(d, intlLocale(locale), { timeZone: "Asia/Kolkata", ...opts });
}

/** A formatted indicator: the number part and its (translated) unit. */
interface FormattedValue {
  value: string;
  unit: string;
}

/**
 * Machine units stored in IndiaIndicator.unit → a key under "units" in
 * page_india, plus how to dress the number. Units not listed here are
 * shown as stored. `phrase` units are a whole phrase around the number
 * ("{v} per 1,000 births", "ಪ್ರತಿ 1,000 ಜನನಕ್ಕೆ {v}"). Sources that count in
 * millions are shown in lakh and crore (only the decimal point moves).
 */
type UnitRule = { key?: string; prefix?: string; suffix?: string; scale?: "people" | "rupees"; year?: boolean; rank?: boolean; times?: number; phrase?: boolean };

const UNIT_RULES: Record<string, UnitRule> = {
  percent: { suffix: "%" },
  count: {},
  integer: {},
  year: { year: true },
  rank: { rank: true },
  people: { scale: "people" },
  rupees: { scale: "rupees" },
  trillion_usd: { prefix: "$", key: "trillion" },
  billion_usd: { prefix: "$", key: "billion" },
  lakh_crore_inr: { prefix: "₹", key: "lakhCrore" },
  lakh_cr: { prefix: "₹", key: "lakhCrore" },
  thousand_cr: { prefix: "₹", key: "crore", times: 1000 },
  crore: { key: "crore" },
  crore_cards: { key: "crore" },
  crore_doses: { key: "crore" },
  crore_people: { key: "crore" },
  crore_farmers: { key: "crore" },
  crore_students: { key: "crore" },
  lakh: { key: "lakh" },
  lakh_schools: { key: "lakh" },
  lakh_tonnes: { key: "lakhTonnes" },
  lakh_per_year: { key: "lakhPerYear", phrase: true },
  lakh_km2: { key: "lakhKm2" },
  thousand: { key: "thousand" },
  million: { scale: "people", times: 1e6 },
  millions_people: { scale: "people", times: 1e6 },
  million_tonnes: { key: "lakhTonnes", times: 10 },
  million_kg: { key: "croreKg", times: 0.1 },
  million_km2: { key: "lakhKm2", times: 10 },
  billion_per_month: { key: "crorePerMonth", times: 100, phrase: true },
  gigawatts: { key: "gw" },
  km: { key: "km" },
  "km²": { key: "km2" },
  square_km: { key: "km2" },
  per_1000_births: { key: "per1000Births", phrase: true },
  per_1000_people: { key: "per1000People", phrase: true },
  per_lakh: { key: "perLakh", phrase: true },
  per_sq_km: { key: "perKm2", phrase: true },
  years: { key: "years" },
  seats: { key: "seats" },
  stages: { key: "stages" },
  individuals: { key: "individuals" },
  tigers: { key: "tigers" },
  parks: { key: "protectedAreas" },
  notified: { key: "notified" },
  ports: { key: "ports" },
  airports: { key: "airports" },
  cities: { key: "cities" },
  projects: { key: "projects" },
  entities: { key: "companies" },
  unicorns: { key: "unicorns" },
  satellites: { key: "satellites" },
  monuments: { key: "monuments" },
  sites: { key: "sites" },
  languages: { key: "languages" },
  museums: { key: "museums" },
  gi_tags: { key: "giTags" },
  medals: { key: "medals" },
  films_per_year: { key: "filmsPerYear", phrase: true },
};

/**
 * @param t  translator for "page_india" (reads "units.*")
 */
function formatIndicator(
  t: Tr,
  locale: string,
  value: number,
  unit: string | null | undefined,
): FormattedValue {
  const rule = unit ? UNIT_RULES[unit] : UNIT_RULES.count;
  if (!rule) return { value: fmtDecimal(locale, value), unit: unit ?? "" };
  if (rule.year) return { value: String(Math.round(value)), unit: "" };
  if (rule.rank) return { value: t("units.rank", { n: Math.round(value) }), unit: "" };
  if (rule.scale && rule.times) {
    // Counted in millions by the source: whole people first, then crore or lakh.
    const n = Math.round(value * rule.times);
    const [by, key] = Math.abs(n) >= 1e7 ? [1e7, "crore"] : [1e5, "lakh"];
    return { value: fmtDecimal(locale, n / by), unit: t(`units.${key}`) };
  }
  if (rule.scale) {
    const abs = Math.abs(value);
    const pre = rule.scale === "rupees" ? "₹" : "";
    if (abs >= 1e7) return { value: `${pre}${fmtDecimal(locale, value / 1e7, 1)}`, unit: t("units.crore") };
    if (abs >= 1e5) return { value: `${pre}${fmtDecimal(locale, value / 1e5, 1)}`, unit: t("units.lakh") };
    return { value: `${pre}${fmtDecimal(locale, value, 0)}`, unit: "" };
  }
  const num = `${rule.prefix ?? ""}${fmtDecimal(locale, value * (rule.times ?? 1))}${rule.suffix ?? ""}`;
  if (rule.phrase) return { value: t(`units.${rule.key}`, { v: num }), unit: "" };
  return { value: num, unit: rule.key ? t(`units.${rule.key}`) : "" };
}

/** "₹47.6 lakh crore" — value and unit in one string. */
export function formatIndicatorText(t: Tr, locale: string, value: number, unit: string | null | undefined): string {
  const f = formatIndicator(t, locale, value, unit);
  return f.unit ? `${f.value} ${f.unit}` : f.value;
}
