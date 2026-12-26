/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The open districts: landmark drawing, name, local name, state, what the
// place is known for and how many people live there. The map beside the list (under it on a phone) shows where
// they are.
"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRight, Vote } from "lucide-react";
import DistrictLandmark from "@/components/district/DistrictLandmark";
import { getDistrict } from "@/lib/constants/districts";
import { getDistrictHue, hueClass } from "@/lib/design/hues";
import { usePlaceText } from "@/i18n/client";
import { placeNamePair } from "@/i18n/place-name";
import { peopleWords } from "./people-words";
import type { HomeDistrict, MapDistrictStat } from "./home-types";
import styles from "./home.module.css";

// The map library touches `window`: load it in the browser only.
const HomeMap = dynamic(() => import("./HomeMap"), {
  ssr: false,
  loading: () => <div aria-hidden className={styles.mapLoading} />,
});

/**
 * On a phone the map is below the list, and most visitors tap a name first:
 * its 100 KB load only when it is about to be seen.
 */
function NearScreen({ waiting, children }: { waiting: React.ReactNode; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver((seen) => seen.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "100px" });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return <div ref={box}>{near ? children : waiting}</div>;
}

/** `censusYear`: said once above the list; a row names its year only when it is another one. */
export default function LiveDistricts({ locale, districts, stats, censusYear }: { locale: string; districts: HomeDistrict[]; stats: Record<string, MapDistrictStat>; censusYear?: string }) {
  const t = useTranslations("page_home");
  const th = useTranslations("home");
  const place = usePlaceText();
  const yearOf = (d: HomeDistrict) => stats[`${d.stateSlug}/${d.slug}`]?.population?.dataset?.match(/\d{4}/)?.[0];
  return (
    <div className={styles.live}>
      <div>
        <ul className={`ftp-card ${styles.list}`} aria-label={t("live.title")}>
          {districts.map((d) => {
            const reg = getDistrict(d.stateSlug, d.slug);
            // A local name equal to the English one ("Pune") adds nothing.
            const local = [d.nameLocal, reg?.nameLocal].find((x) => x && x !== d.name) ?? null;
            const names = placeNamePair({ name: d.name, nameLocal: local, names: reg?.names }, locale);
            const people = stats[`${d.stateSlug}/${d.slug}`]?.population;
            const year = yearOf(d);
            const n = people && peopleWords(people.value, t);
            return (
              <li key={`${d.stateSlug}/${d.slug}`}>
                <Link href={`/${locale}/${d.stateSlug}/${d.slug}`} className={styles.row}>
                  <span className={`ftp-icon-chip ${styles.landmark} ${hueClass(getDistrictHue(d.slug))}`} aria-hidden>
                    <DistrictLandmark slug={d.slug} size={32} />
                  </span>
                  <span>
                    <span className={styles.name}>
                      <span lang={names.primaryLang} className={styles.nameMain}>{names.primary}</span>
                      {names.secondary && <span lang={names.secondaryLang}>{names.secondary}</span>}
                    </span>
                    <span className={styles.where}>
                      {[
                        place.state(d.stateSlug, d.stateName),
                        d.tagline,
                        n && (!year ? t("live.peopleEstimate", { n }) : year === censusYear ? t("live.people", { n }) : t("live.peopleYear", { n, year })),
                      ].filter(Boolean).map((part, i, all) => (
                        <span key={i} data-known={part === d.tagline ? "" : undefined}>
                          {part}
                          {i < all.length - 1 && <span> · </span>}
                        </span>
                      ))}
                    </span>
                  </span>
                  <ChevronRight size={18} aria-hidden />
                </Link>
              </li>
            );
          })}
          <li>
            <Link href={`/${locale}/vote-district`} className={styles.row}>
              <span className={`ftp-icon-chip ${styles.landmark} ${hueClass("orange")}`} aria-hidden>
                <Vote size={24} />
              </span>
              <span>
                <span className={styles.nameMain}>{th("voteTitle")}</span>
                <span className={styles.where}>{th("voteLink")}</span>
              </span>
              <ChevronRight size={18} aria-hidden />
            </Link>
          </li>
        </ul>
      </div>
      <div className={`ftp-card ${styles.mapBox}`} data-tour="home-map">
        <NearScreen waiting={<div aria-hidden className={styles.mapLoading} />}>
          <HomeMap locale={locale} districts={districts} stats={stats} />
        </NearScreen>
      </div>
    </div>
  );
}
