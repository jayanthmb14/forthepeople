/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The live districts as a plain list: name, local name, state. The map beside
// it (under it on a phone) shows where they are.
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getDistrict } from "@/lib/constants/districts";
import { usePlaceText } from "@/i18n/client";
import { placeNamePair } from "@/i18n/place-name";
import siteStyles from "@/components/site/site.module.css";
import type { HomeDistrict, MapDistrictStat } from "./home-types";
import styles from "./home.module.css";

// The map library touches `window`: load it in the browser only.
const HomeMap = dynamic(() => import("./HomeMap"), {
  ssr: false,
  loading: () => <div aria-hidden className={styles.mapLoading} />,
});

export default function LiveDistricts({ locale, districts, stats }: { locale: string; districts: HomeDistrict[]; stats: Record<string, MapDistrictStat> }) {
  const t = useTranslations("page_home");
  const th = useTranslations("home");
  const place = usePlaceText();
  return (
    <div className={styles.live}>
      <div>
        <ul className={`ftp-card ${styles.list}`} aria-label={t("live.title")}>
          {districts.map((d) => {
            const reg = getDistrict(d.stateSlug, d.slug);
            // A local name equal to the English one ("Pune") adds nothing.
            const local = [d.nameLocal, reg?.nameLocal].find((x) => x && x !== d.name) ?? null;
            const names = placeNamePair({ name: d.name, nameLocal: local, names: reg?.names }, locale);
            return (
              <li key={`${d.stateSlug}/${d.slug}`}>
                <Link href={`/${locale}/${d.stateSlug}/${d.slug}`} className={styles.row}>
                  <span className={styles.name}>
                    <span lang={names.primaryLang} className={styles.nameMain}>{names.primary}</span>
                    {names.secondary && <span lang={names.secondaryLang}>{names.secondary}</span>}
                  </span>
                  <span>{place.state(d.stateSlug, d.stateName)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className={siteStyles.prose} style={{ margin: "12px 0 0" }}>
          <span>
            {th("voteTitle")} <Link href={`/${locale}/vote-district`} className={siteStyles.link}>{th("voteLink")}</Link>
          </span>
        </p>
      </div>
      <div className={`ftp-card ${styles.mapBox}`} data-tour="home-map">
        <HomeMap locale={locale} districts={districts} stats={stats} />
      </div>
    </div>
  );
}
