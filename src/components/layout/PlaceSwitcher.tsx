/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The one place switcher: state, district and taluk in one list. It fills
// the header's dialog (district/DetailSheet: a sheet from the bottom on
// phones, a panel on the right from 1024 px).
//
//   nothing typed   search · Use my location · the taluks of this district ·
//                   live districts · all states with their districts · India
//   typing          topics of this district · states · taluks · districts · India;
//                   outside a district, a topic asks for the district first
//
// Old names work (Mysore, Bangalore): home/district-search.ts. Districts
// that are not live lead to the vote page.
"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight, LocateFixed, Search } from "lucide-react";
import { DistrictResultList, districtHref, onListKeyDown } from "@/components/home/DistrictFinder";
import LocateResult from "@/components/home/LocateResult";
import { buildDistrictIndex, normaliseSearch, searchDistricts } from "@/components/home/district-search";
import { useLocate } from "@/components/home/useLocate";
import { useFreshness } from "@/hooks/useFreshness";
import { INDIA_STATES, getDistrict, shownSubUnits } from "@/lib/constants/districts";
import { getStateConfig } from "@/lib/constants/state-config";
import { SIDEBAR_MODULES } from "@/lib/constants/sidebar-modules";
import { topicHasContent } from "@/lib/freshness";
import { topicHref } from "@/lib/topics";
import { useModuleText, usePlaceText } from "@/i18n/client";
import { placeName, placeNamePair, type NamedPlace } from "@/i18n/place-name";
import { TopicIcon } from "./TopicTile";
import { asksPrices, holds, searchStates, searchTaluks, searchTopics } from "./place-search";
import { NamedTopics, TopicWhere, useTopicMatches, TryTopics } from "./topic-matches";
import { INDIA_WORDS } from "./topic-words";
import s from "@/components/home/finder.module.css";

/** A place's name in the page language, then in its own script. */
function PlaceLabel({ place }: { place: NamedPlace }) {
  const pair = placeNamePair(place, useLocale());
  return (
    <span className={s.rowName}>
      <span lang={pair.primaryLang}>{pair.primary}</span>
      {pair.secondary && (
        <span className={s.rowLocal} lang={pair.secondaryLang}>
          {pair.secondary}
        </span>
      )}
    </span>
  );
}

function Group({ title, two, children }: { title: string; two?: boolean; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className={s.groupLabel}>{title}</h3>
      <ul className={two ? s.grid : s.list}>{children}</ul>
    </section>
  );
}

export interface PlaceSwitcherProps {
  /** Where the visitor is now (slugs). */
  current: { state?: string; district?: string; taluk?: string };
  /** Opened with the search button: start in the search box. */
  focusSearch: boolean;
  onNavigate: () => void;
}

export default function PlaceSwitcher({ current, focusSearch, onNavigate }: PlaceSwitcherProps) {
  const t = useTranslations("header");
  const ts = useTranslations("page_search");
  const tl = useTranslations("locate");
  const tt = useTranslations("page_shell.topics");
  const tu = useTranslations("subUnits");
  const locale = useLocale();
  const place = usePlaceText();
  const mt = useModuleText();
  const loc = useLocate();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  // The sheet focuses its title first (for screen readers).
  useEffect(() => {
    if (!focusSearch) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(id);
  }, [focusSearch]);

  const district = current.state && current.district ? getDistrict(current.state, current.district) : undefined;
  const live = district?.active ? district : undefined;
  const base = live ? `/${locale}/${current.state}/${live.slug}` : null;
  const taluks = live && current.state ? shownSubUnits(current.state, live).taluks : [];
  const { datasets } = useFreshness(live && current.state ? current.state : "", live ? live.slug : "");

  const q = normaliseSearch(query);
  const index = buildDistrictIndex((slug, name) => place.state(slug, name));
  const districts = searchDistricts(index, query, { live: 10, notLive: 20 });
  const talukHits = searchTaluks(query);
  const stateHits = searchStates(query, place.state);
  const pricesHit = asksPrices(query);
  // Topics of the district you are on; those without data last, marked so.
  const topicHits = searchTopics(query, SIDEBAR_MODULES, (m) => [[mt.label(m.slug), m.label], [mt.description(m.slug), m.description]]);
  const hasData = (m: { slug: string }) => topicHasContent(m.slug, datasets);
  const topics = base ? [...topicHits.filter(hasData), ...topicHits.filter((m) => !hasData(m))].slice(0, 6) : [];
  // Elsewhere a topic needs a district first: the live ones, for the best two.
  const { named } = useTopicMatches(query, index);
  const topicsToPlace = !base && q.length > 2 ? topicHits.filter((m) => m.slug !== "overview").slice(0, 2) : [];
  const indiaHit = q.length > 1 && [t("indiaDashboard"), "india", ...INDIA_WORDS].some((x) => holds(x, q));

  const states = useMemo(
    () =>
      INDIA_STATES.map((x) => ({ ...x, live: x.districts.filter((d) => d.active).length })).sort(
        (a, b) => Number(b.live > 0) - Number(a.live > 0) || a.name.localeCompare(b.name),
      ),
    [],
  );
  const liveDistricts = states
    .flatMap((x) => x.districts.filter((d) => d.active).map((d) => ({ d, state: x })))
    .sort((a, b) => a.d.name.localeCompare(b.d.name));
  const total = topics.length + (named?.topics.length ?? 0) + topicsToPlace.length * liveDistricts.length + talukHits.length + stateHits.length + districts.live.length + districts.notLive.length + (indiaHit ? 1 : 0) + (pricesHit ? 1 : 0);

  const row = (key: string, href: string, label: ReactNode, opts: { meta?: string; here?: boolean; vote?: boolean; icon?: ReactNode } = {}) => (
    <li key={key}>
      <Link href={href} className={s.row} onClick={onNavigate} aria-current={opts.here ? "page" : undefined}>
        {opts.icon}
        <span className={s.rowMain}>
          {typeof label === "string" ? <span className={s.rowName}>{label}</span> : label}
          {opts.meta && <span className={s.rowMeta}>{opts.meta}</span>}
        </span>
        {opts.vote && <span className={s.tag}>{t("vote")}</span>}
      </Link>
    </li>
  );
  const india = row("india", `/${locale}/india`, t("indiaDashboard"), { meta: t("indiaHint") });

  const statesList = (
    <section aria-label={t("statesGroup")}>
      <h3 className={s.groupLabel}>{t("statesGroup")}</h3>
      <ul className={s.stateList}>
        {states.map((x) => {
          const name = place.state(x.slug, x.name);
          return (
            <li key={x.slug}>
              <details className={s.state}>
                <summary className={s.stateSummary}>
                  <span className={s.rowName}>{name}</span>
                  <span className={s.rowMeta}>{ts("stateCount", { live: x.live })}</span>
                  <ChevronRight size={16} aria-hidden className={s.stateChevron} />
                </summary>
                <ul className={s.list}>
                  {row("state", `/${locale}/${x.slug}`, t("stateOpen", { state: name }))}
                  {[...x.districts]
                    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name))
                    .map((d) =>
                      row(d.slug, districtHref(locale, { slug: d.slug, stateSlug: x.slug, active: d.active }), <PlaceLabel place={d} />, { vote: !d.active }),
                    )}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );

  function goFirst(e: FormEvent) {
    e.preventDefault();
    const first = q ? e.currentTarget.parentElement?.querySelector<HTMLAnchorElement>("[data-results] a[href]") : null;
    // A topic alone does not say which district: go to the list, not to its first one.
    if (topicsToPlace.length > 0 && total === topicsToPlace.length * liveDistricts.length) first?.focus();
    else first?.click();
  }

  return (
    <div className={s.finder}>
      <form role="search" onSubmit={goFirst}>
        <label htmlFor={inputId} className={s.searchLabel}>
          {ts("label")}
        </label>
        <div className={s.searchField}>
          <Search size={18} aria-hidden className={s.searchIcon} />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown") return;
              e.preventDefault();
              e.currentTarget.form?.parentElement?.querySelector<HTMLElement>("[data-results] a[href]")?.focus();
            }}
            placeholder={t("finderPlaceholder")}
            autoComplete="off"
            enterKeyHint="go"
            className={s.searchInput}
          />
        </div>
      </form>
      <p className="sr-only" aria-live="polite">
        {q ? t("resultsCount", { n: total }) : ""}
      </p>

      <div data-results className={s.results} onKeyDown={(e) => onListKeyDown(e, inputRef.current)}>
        {q ? (
          <>
            {pricesHit && <ul className={s.list}>{row("prices", `/${locale}/prices`, ts("prices"), { meta: ts("pricesHint") })}</ul>}
            {live && base && topics.length > 0 && (
              <Group title={t("topicsIn", { name: placeName(live, locale) })}>
                {topics.map((m) => row(m.slug, topicHref(base, m.slug), mt.label(m.slug), { icon: <TopicIcon slug={m.slug} muted={!hasData(m)} />, meta: hasData(m) ? mt.description(m.slug) : tt("missing") }))}
              </Group>
            )}
            {named && <NamedTopics named={named} onNavigate={onNavigate} />}
            {stateHits.length > 0 && (
              <Group title={t("statesFound")}>
                {stateHits.map(({ state: x }) => row(x.slug, `/${locale}/${x.slug}`, place.state(x.slug, x.name), { meta: ts("stateHint") }))}
              </Group>
            )}
            <DistrictResultList live={districts.live} notLive={[]} onNavigate={onNavigate} currentSlug={current.district} />
            {talukHits.length > 0 && (
              <Group title={t("taluksFound")}>
                {talukHits.map((h) =>
                  row(`${h.district.slug}/${h.taluk.slug}`, `/${locale}/${h.state.slug}/${h.district.slug}/${h.taluk.slug}`, <PlaceLabel place={h.taluk} />, {
                    meta: `${placeName(h.district, locale)}, ${place.state(h.state.slug, h.state.name)}`,
                    here: h.district.slug === current.district && h.taluk.slug === current.taluk,
                  }),
                )}
              </Group>
            )}
            <DistrictResultList live={[]} notLive={districts.notLive} onNavigate={onNavigate} />
            {topicsToPlace.map((m) => <TopicWhere key={m.slug} topic={m} districts={index.filter((d) => d.active)} onNavigate={onNavigate} />)}
            {indiaHit && <ul className={s.list}>{india}</ul>}
            {total === 0 && (
              <>
                <TryTopics
                  query={query}
                  base={base}
                  onNavigate={onNavigate}
                  onPick={(name) => {
                    setQuery(name);
                    inputRef.current?.focus();
                  }}
                />
                <ul className={s.list}>{row("vote", `/${locale}/vote-district`, t("voteLine"))}</ul>
              </>
            )}
          </>
        ) : (
          <>
            <div>
              <button type="button" className={s.btnOutlineWide} onClick={loc.locate} disabled={loc.busy}>
                <LocateFixed size={18} aria-hidden />
                {loc.busy ? tl("findingYou") : tl("useLocation")}
              </button>
              {loc.status.kind !== "idle" && loc.status.kind !== "locating" && (
                <div className={s.located}>
                  <LocateResult
                    status={loc.status}
                    onClose={loc.reset}
                    onRetry={loc.locate}
                    onChooseInstead={() => {
                      loc.reset();
                      inputRef.current?.focus();
                    }}
                    onNavigate={onNavigate}
                  />
                </div>
              )}
            </div>

            {live && base && current.state && taluks.length > 0 && (
              <Group two title={t("unitsIn", { units: tu(getStateConfig(current.state, live.slug)?.subDistrictUnitPlural ?? "Taluks"), name: placeName(live, locale) })}>
                {row("whole", base, t("whole", { name: placeName(live, locale) }), { here: !current.taluk })}
                {taluks.map((x) => row(x.slug, `${base}/${x.slug}`, <PlaceLabel place={x} />, { here: x.slug === current.taluk }))}
              </Group>
            )}

            <Group two title={ts("open")}>
              {liveDistricts.map(({ d, state }) =>
                row(`${state.slug}/${d.slug}`, `/${locale}/${state.slug}/${d.slug}`, <PlaceLabel place={d} />, {
                  meta: place.state(state.slug, state.name),
                  here: d.slug === current.district && state.slug === current.state,
                }),
              )}
            </Group>

            {statesList}

            <ul className={s.list}>
              {india}
              {row("vote", `/${locale}/vote-district`, t("voteLine"))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
