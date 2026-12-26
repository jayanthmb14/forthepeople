/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The search box on the home page. Focus lists the live districts; typing
// narrows the list: states, live districts (open the page), then districts
// that are not live yet (open the vote page). Old and everyday names work
// ("Mysore", "Gurgaon"; district-search.ts). Enter opens the first result, the
// down key moves into the list, Escape closes it.
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { PrimaryButton } from "@/components/district/ui";
import { usePlaceText } from "@/i18n/client";
import { buildDistrictIndex, earlyQuery, searchDistricts } from "./district-search";
import { NamedTopics, TopicWhere, TryTopics, useTopicMatches } from "@/components/layout/topic-matches";
import { DistrictResultList, districtHref, onListKeyDown } from "./DistrictFinder";
import { asksPrices, searchStates } from "@/components/layout/place-search";
import finder from "./finder.module.css";
import styles from "./home.module.css";

export const HOME_SEARCH_ID = "ftp-home-search";

/** `children`: another way in (Use my location), beside the Find button. */
export default function HomeSearch({ children }: { children?: React.ReactNode }) {
  const t = useTranslations("home");
  const th = useTranslations("header");
  const tp = useTranslations("page_home");
  const ts = useTranslations("page_search");
  const locale = useLocale();
  const place = usePlaceText();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const index = buildDistrictIndex((slug, name) => place.state(slug, name));
  const live = index.filter((d) => d.active);
  const typed = query.trim().length > 0;
  // Nothing typed yet: every live district, as quick picks.
  const results = typed
    ? searchDistricts(index, query, { live: 6, notLive: 6 })
    : { live: live.map((district) => ({ district, score: 1 })), notLive: [] };
  const states = typed ? searchStates(query, place.state, 3) : [];
  const prices = asksPrices(query);
  // "mandya crop" or "ration card" is not a place, but we know the page.
  const { named, topics } = useTopicMatches(query, index);
  const places = results.live.length + results.notLive.length;
  const topic = places === 0 && states.length === 0 && !prices && !named ? topics.find((m) => m.slug !== "overview") : undefined;
  const count = places + states.length + (prices ? 1 : 0) + (named?.topics.length ?? 0) + (topic ? live.length : 0);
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
    // "Goa" is a state before it is "North Goa"; an open district wins a tie.
    if (!named && states[0] && (!first || states[0].score * 10 > first.score || (!first.district.active && states[0].score * 10 === first.score))) {
      setOpen(false);
      router.push(`/${locale}/${states[0].state.slug}`);
      return;
    }
    if (!first) {
      setOpen(true);
      // A page in the district they named opens; a topic alone does not say which district.
      const link = named || prices ? wrap.current?.querySelector<HTMLAnchorElement>("[data-results] a[href]") : null;
      if (link) link.click();
      else input.current?.focus();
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
        <Search size={22} aria-hidden className={styles.searchIcon} />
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
        <p className="sr-only" aria-live="polite">
          {showList ? th("resultsCount", { n: count }) : ""}
        </p>
        {showList && (
          <div id="ftp-home-results" data-results className={`ftp-card ${styles.searchResults}`} onKeyDown={(e) => onListKeyDown(e, input.current)}>
            {count === 0 ? (
              <TryTopics
                query={query}
                onNavigate={() => setOpen(false)}
                onPick={(name) => {
                  setQuery(name);
                  input.current?.focus();
                }}
              />
            ) : (
              <>
                {(prices || states.length > 0) && (
                  <ul className={finder.list}>
                    {prices && <PageRow href={`/${locale}/prices`} name={ts("prices")} hint={ts("pricesHint")} onNavigate={() => setOpen(false)} />}
                    {states.map(({ state: x }) => <PageRow key={x.slug} href={`/${locale}/${x.slug}`} name={place.state(x.slug, x.name)} hint={ts("stateHint")} onNavigate={() => setOpen(false)} />)}
                  </ul>
                )}
                {named && <NamedTopics named={named} onNavigate={() => setOpen(false)} />}
                {places > 0 && <DistrictResultList live={results.live} notLive={results.notLive} onNavigate={() => setOpen(false)} />}
                {topic && <TopicWhere topic={topic} districts={live} onNavigate={() => setOpen(false)} />}
              </>
            )}
          </div>
        )}
        <div className={styles.searchButtons}>
          <PrimaryButton type="submit" icon={Search}>{tp("hero.find")}</PrimaryButton>
          {children}
        </div>
      </form>
    </div>
  );
}

/** One page in the list of results: its name and what is on it. */
function PageRow({ href, name, hint, onNavigate }: { href: string; name: string; hint: string; onNavigate: () => void }) {
  return (
    <li>
      <Link href={href} className={finder.row} onClick={onNavigate}>
        <span className={finder.rowMain}>
          <span className={finder.rowName}>{name}</span>
          <span className={finder.rowMeta}>{hint}</span>
        </span>
      </Link>
    </li>
  );
}
