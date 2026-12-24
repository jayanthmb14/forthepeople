/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The search box on the home page. Focus lists the live districts; typing
// narrows the list: live districts first (open the page), then districts that
// are not live yet (open the vote page). Old and everyday names work
// ("Mysore", "Gurgaon"; district-search.ts). Enter opens the first result, the
// down key moves into the list, Escape closes it.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { PrimaryButton } from "@/components/district/ui";
import { usePlaceText } from "@/i18n/client";
import { buildDistrictIndex, earlyQuery, searchDistricts } from "./district-search";
import { DistrictResultList, districtHref, onListKeyDown } from "./DistrictFinder";
import styles from "./home.module.css";

export const HOME_SEARCH_ID = "ftp-home-search";

export default function HomeSearch() {
  const t = useTranslations("home");
  const th = useTranslations("header");
  const tp = useTranslations("page_home");
  const locale = useLocale();
  const place = usePlaceText();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const index = buildDistrictIndex((slug, name) => place.state(slug, name));
  const typed = query.trim().length > 0;
  // Nothing typed yet: every live district, as quick picks.
  const results = typed
    ? searchDistricts(index, query, { live: 6, notLive: 6 })
    : { live: index.filter((d) => d.active).map((district) => ({ district, score: 1 })), notLive: [] };
  const count = results.live.length + results.notLive.length;
  const showList = open;

  // On a slow phone people type before the scripts arrive, and React would
  // empty the box at the first redraw. Keep what they typed; when they already
  // pressed Find (the browser then opens /en?q=…), list the matches.
  useEffect(() => {
    const early = earlyQuery(input.current?.value, window.location.search);
    if (!early) return;
    setQuery(early);
    setOpen(true);
  }, []);

  // Close the list on a click or focus outside it, and on Escape.
  useEffect(() => {
    if (!showList) return;
    const outside = (e: Event) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // The browser would also clear the box, which opens the list again.
        e.preventDefault();
        setOpen(false);
        input.current?.focus();
      }
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", onKey);
    };
  }, [showList]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const first = typed ? (results.live[0] ?? results.notLive[0]) : null;
    if (!first) {
      setOpen(true);
      input.current?.focus();
      return;
    }
    setOpen(false);
    router.push(districtHref(locale, first.district));
  }

  return (
    <div ref={wrap} className={styles.search}>
      <form role="search" onSubmit={submit} className={styles.searchForm}>
        <label htmlFor={HOME_SEARCH_ID} className="sr-only">
          {t("searchLabel")}
        </label>
        <input
          ref={input}
          id={HOME_SEARCH_ID}
          type="search"
          name="q"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && showList) {
              e.preventDefault();
              wrap.current?.querySelector<HTMLElement>("[data-results] a[href]")?.focus();
            }
          }}
          placeholder={t("searchPlaceholder")}
          autoComplete="off"
          enterKeyHint="go"
          aria-controls={showList ? "ftp-home-results" : undefined}
          className="ftp-input"
        />
        <PrimaryButton type="submit">{tp("hero.find")}</PrimaryButton>
      </form>
      <p className="sr-only" aria-live="polite">
        {showList ? th("resultsCount", { n: count }) : ""}
      </p>
      {showList && (
        <div id="ftp-home-results" data-results className={`ftp-card ${styles.searchResults}`} onKeyDown={(e) => onListKeyDown(e, input.current)}>
          {count === 0 ? (
            <p className="ftp-body">{t("searchNoMatch")}</p>
          ) : (
            <DistrictResultList live={results.live} notLive={results.notLive} onNavigate={() => setOpen(false)} />
          )}
        </div>
      )}
    </div>
  );
}
