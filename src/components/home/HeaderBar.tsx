/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The site header: exactly 56 px (--ftp-header-h), one row on every page.
//
//   PC      [logo] (⌖ Mandya ▾) Explore India   [search] [language] Vote on features (♥ Support) [menu]
//   phone   [logo] (⌖ Mandya ▾)            [search] [language] [menu]
//   home, phone   [logo with its name]      [search] [language] [menu]
//
// Full width: the logo in the left corner, over the side menu of a district.
// "Explore India" and "Support" are links from 1024 px and "Vote on features"
// from 1240 px; on a narrower screen they are in the menu, which always holds
// the other pages (prices, compare, vote for a district, about).
// The place button names where you are (taluk, district or state) and opens
// the one place switcher (src/components/layout/PlaceSwitcher.tsx). Search
// opens the same dialog with the cursor in its search box. Under the header
// a page may have one more bar, the tabs (common/SectionTabs), never more.
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Heart, Landmark, Lightbulb, MapPin, Search, Users } from "lucide-react";
import LanguageMenu from "@/components/common/LanguageMenu";
import { DetailSheet } from "@/components/district/DetailSheet";
import { districtRoute } from "@/components/district/shell/path";
import { hueClass } from "@/lib/design/hues";
import { getDistrict, getState, shownSubUnits } from "@/lib/constants/districts";
import { placeName } from "@/i18n/place-name";
import { usePlaceText } from "@/i18n/client";
import HeaderMenu from "./HeaderMenu";
import styles from "./chrome.module.css";

// Loaded when it is first opened: the lists are not part of the first paint.
const PlaceSwitcher = dynamic(() => import("@/components/layout/PlaceSwitcher"), { ssr: false });

export default function HeaderBar({ locale }: { locale: string }) {
  const t = useTranslations("header");
  const ts = useTranslations("page_search");
  const tf = useTranslations("footer2");
  const pageLocale = useLocale();
  const place = usePlaceText();
  const pathname = usePathname() ?? "";

  // Opened on one page only: following a link changes the path, which
  // closes the dialog without an effect, for good: coming back to the page
  // must not open it again.
  const [openOn, setOpenOn] = useState<{ path: string; search: boolean } | null>(null);
  const open = openOn?.path === pathname;
  if (openOn && !open) setOpenOn(null);
  const close = useCallback(() => setOpenOn(null), []);

  // Dark mode is not finished: clear any old preference so every page
  // renders with the light tokens.
  useEffect(() => {
    try {
      document.documentElement.classList.remove("dark");
      document.documentElement.removeAttribute("data-theme");
      localStorage.removeItem("ftp_theme");
      localStorage.removeItem("theme");
    } catch {
      /* ignore */
    }
  }, []);

  const route = districtRoute(pathname);
  const state = route.state ? getState(route.state) : undefined;
  const district = state && route.district ? getDistrict(state.slug, route.district) : undefined;
  const taluk = state && district && route.taluk ? shownSubUnits(state.slug, district).taluks.find((x) => x.slug === route.taluk) : undefined;
  const districtName = district && placeName(district, pageLocale);
  // On a phone the home page has the name of the site there: its own search
  // is where a place is chosen.
  const onHome = pathname.split("/").filter(Boolean).length <= 1;
  const inIndia = pathname.split("/")[2] === "india";
  const here = taluk
    ? placeName(taluk, pageLocale)
    : (districtName ?? (state ? place.state(state.slug, state.name) : inIndia ? t("india") : null));
  // A taluk is followed by its district; on a phone there is only room for the taluk.
  const inDistrict = taluk && districtName ? `, ${districtName}` : "";

  return (
    <>
      <header className={styles.header} role="banner">
        <div className={`${styles.headerRow}${onHome ? ` ${styles.onHome}` : ""}`}>
          <Link href={`/${locale}`} className={styles.wordmark} aria-label={t("home")} translate="no">
            <span className={styles.logoTile} aria-hidden>
              <Users size={17} strokeWidth={2.4} />
            </span>
            <span className={styles.wordmarkText}>
              ForThePeople<span className={styles.wordmarkSuffix}>.in</span>
            </span>
          </Link>

          <button
            type="button"
            className={styles.place}
            data-tour="place"
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={here ? t("placeAria", { name: here + inDistrict }) : undefined}
            onClick={() => setOpenOn({ path: pathname, search: false })}
          >
            <MapPin size={16} aria-hidden className={styles.placePin} />
            <span className={styles.placeName}>
              {here ?? t("choosePlace")}
              {inDistrict && <span className={styles.placeIn}>{inDistrict}</span>}
            </span>
            <ChevronDown size={16} aria-hidden className={styles.placeCaret} />
          </button>

          <Link
            href={`/${locale}/india`}
            className={`${hueClass("indigo")} ${styles.india}`}
            aria-current={inIndia ? (pathname === `/${locale}/india` ? "page" : "true") : undefined}
          >
            <Landmark size={17} aria-hidden />
            {tf("indiaDashboard")}
          </Link>

          <span className={styles.spacer} />

          <button
            type="button"
            className={styles.search}
            aria-haspopup="dialog"
            aria-label={t("searchHint")}
            onClick={() => setOpenOn({ path: pathname, search: true })}
          >
            <Search size={18} aria-hidden />
            <span className={styles.searchText}>{t("searchHint")}</span>
          </button>
          <LanguageMenu />
          <Link href={`/${locale}/features`} className={styles.vote}>
            <Lightbulb size={16} aria-hidden />
            {tf("voteFeatures")}
          </Link>
          <Link href={`/${locale}/support`} className={styles.support} data-tour="support">
            <Heart size={15} aria-hidden />
            {t("support")}
          </Link>
          <HeaderMenu onSearch={() => setOpenOn({ path: pathname, search: true })} />
        </div>
      </header>

      <DetailSheet open={open} onClose={close} title={ts("title")}>
        {open && (
          <PlaceSwitcher
            current={{ state: state?.slug, district: district?.slug, taluk: taluk?.slug }}
            focusSearch={openOn.search}
            onNavigate={close}
          />
        )}
      </DetailSheet>
    </>
  );
}
