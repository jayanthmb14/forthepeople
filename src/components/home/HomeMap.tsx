/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The India map: a state opens its page, a point is a live district. The zoom,
// the taps and the points live in map/DrillDownMap; this file adds the words and
// the district card. The card's facts follow the district pages' own rules
// (home-data.ts), and a fact we do not have is left out.
"use client";

import Link from "next/link";
import { useCallback } from "react";
import { useTranslations } from "next-intl";
import DrillDownMap, { type DrillDownLabels, type MapPin } from "@/components/map/DrillDownMap";
import { getDistrict } from "@/lib/constants/districts";
import { useFormat, usePlaceText } from "@/i18n/client";
import { placeName, placeNamePair } from "@/i18n/place-name";
import { NUMBER_LOCALE } from "@/i18n/languages";
import type { HomeDistrict, MapDistrictStat } from "./home-types";
import styles from "./home.module.css";

/** 19,40,428 → "19.4 lakh"; 1,27,65,000 → "1.28 crore" (message keys carry the words). */
function peopleWords(n: number, t: ReturnType<typeof useTranslations>) {
  if (n >= 1e7) return t("map.crore", { n: (n / 1e7).toLocaleString(NUMBER_LOCALE, { maximumFractionDigits: 2 }) });
  if (n >= 1e5) return t("map.lakh", { n: (n / 1e5).toLocaleString(NUMBER_LOCALE, { maximumFractionDigits: 1 }) });
  return n.toLocaleString(NUMBER_LOCALE);
}

function DistrictCard({ pin, locale, stat, district }: { pin: MapPin; locale: string; stat: MapDistrictStat | undefined; district: HomeDistrict | undefined }) {
  const t = useTranslations("page_home");
  const f = useFormat();
  const place = usePlaceText();
  const reg = getDistrict(pin.stateSlug, pin.slug);
  const names = placeNamePair({ name: pin.name, nameLocal: reg?.nameLocal ?? district?.nameLocal ?? null, names: reg?.names }, locale);
  const shortName = reg ? placeName(reg, locale) : pin.name;

  const rows: Array<{ label: string; value: React.ReactNode }> = [];
  if (stat?.population) {
    const p = stat.population;
    rows.push({
      label: t("map.people"),
      value: (
        <>
          {peopleWords(p.value, t)}
          {p.estimate ? ` (${t("map.estimate")})` : p.dataset ? ` (${p.dataset})` : ""}
        </>
      ),
    });
  }
  if (stat?.building !== null && stat?.building !== undefined) {
    rows.push({ label: t("map.building"), value: t("map.projects", { n: stat.building }) });
  }
  if (stat?.newest) {
    rows.push({ label: t("map.newest"), value: f.ago(stat.newest) });
  }

  return (
    <div className={styles.card}>
      <p className="ftp-title" style={{ margin: 0 }}>
        <span lang={names.primaryLang}>{names.primary}</span>{" "}
        {names.secondary && <span lang={names.secondaryLang} className={styles.cardLocal}>{names.secondary}</span>}
      </p>
      <p className={styles.cardLocal} style={{ margin: 0 }}>{place.state(pin.stateSlug, pin.stateName)}</p>
      {rows.length > 0 ? (
        <dl className={styles.cardRows}>
          {rows.map((r) => (
            <div key={r.label}>
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p style={{ margin: 0 }}>{t("map.noFacts")}</p>
      )}
      <Link href={`/${locale}/${pin.stateSlug}/${pin.slug}`} className={styles.cardOpen}>
        {t("map.open", { name: shortName })}
      </Link>
    </div>
  );
}

export default function HomeMap({ locale, districts, stats }: { locale: string; districts: HomeDistrict[]; stats: Record<string, MapDistrictStat> }) {
  const t = useTranslations("page_home");
  const place = usePlaceText();
  // The short name beside each pin, in the page language (stable per locale,
  // so the map does not re-place its names on every render).
  const pinName = useCallback(
    (p: MapPin) => {
      const reg = getDistrict(p.stateSlug, p.slug);
      return reg ? placeName(reg, locale) : p.name;
    },
    [locale],
  );

  const labels: DrillDownLabels = {
    map: t("map.aria"),
    zoomIn: t("map.zoomIn"),
    zoomOut: t("map.zoomOut"),
    reset: t("map.reset"),
    close: t("map.close"),
    pin: (p) => {
      const reg = getDistrict(p.stateSlug, p.slug);
      return t("map.pinLabel", { name: reg ? placeName(reg, locale) : p.name, state: place.state(p.stateSlug, p.stateName) });
    },
    pinName: pinName,
    stateName: (slug, fallback) => place.state(slug, fallback),
    stateHint: (n) => (n > 0 ? t("map.stateLive", { n }) : t("map.stateNone")),
    stateOpen: (name) => t("map.stateOpen", { name }),
  };

  return (
    <figure className={styles.map}>
      <DrillDownMap
        locale={locale}
        labels={labels}
        renderCard={(pin) => (
          <DistrictCard pin={pin} locale={locale} stat={stats[pin.key]} district={districts.find((d) => d.slug === pin.slug && d.stateSlug === pin.stateSlug)} />
        )}
      />
      <figcaption className="ftp-source">{t("map.legend")}</figcaption>
    </figure>
  );
}
