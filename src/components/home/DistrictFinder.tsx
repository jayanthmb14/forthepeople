/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// District search results, shared by the home page's search box (HomeSearch)
// and the header's place switcher (src/components/layout/PlaceSwitcher.tsx).
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { usePlaceText } from "@/i18n/client";
import { placeNamePair } from "@/i18n/place-name";
import type { DistrictMatch } from "./district-search";
import s from "./finder.module.css";

/** Where a district result leads: its page when live, else its vote page. */
export function districtHref(locale: string, d: { slug: string; stateSlug: string; active: boolean }): string {
  return d.active ? `/${locale}/${d.stateSlug}/${d.slug}` : `/${locale}/vote-district?d=${d.slug}`;
}

/** Move focus between result links with the arrow keys. */
export function onListKeyDown(e: React.KeyboardEvent<HTMLElement>, input?: HTMLInputElement | null) {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  const links = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a[href]"));
  const i = links.indexOf(document.activeElement as HTMLElement);
  e.preventDefault();
  if (e.key === "ArrowDown") links[Math.min(links.length - 1, i + 1)]?.focus();
  else if (i <= 0) input?.focus();
  else links[i - 1]?.focus();
}

/** Grouped result rows: live districts, then not-live ones. */
export function DistrictResultList({
  live,
  notLive,
  onNavigate,
  currentSlug,
}: {
  live: DistrictMatch[];
  notLive: DistrictMatch[];
  onNavigate?: () => void;
  currentSlug?: string;
}) {
  const t = useTranslations("header");
  const ts = useTranslations("page_search");
  const locale = useLocale();
  const place = usePlaceText();
  const row = (m: DistrictMatch) => {
    const d = m.district;
    const pair = placeNamePair(d, locale);
    return (
      <li key={`${d.stateSlug}/${d.slug}`}>
        <Link
          href={districtHref(locale, d)}
          className={s.row}
          onClick={onNavigate}
          aria-current={d.slug === currentSlug ? "page" : undefined}
        >
          <span className={s.rowMain}>
            <span className={s.rowName}>
              <span lang={pair.primaryLang}>{pair.primary}</span>
              {pair.secondary && (
                <span className={s.rowLocal} lang={pair.secondaryLang}>
                  {pair.secondary}
                </span>
              )}
            </span>
            <span className={s.rowMeta}>
              {place.state(d.stateSlug, d.stateName)}
              {m.via ? ` · ${t("matchedAlias", { alias: m.via })}` : ""}
            </span>
          </span>
          {d.slug === currentSlug ? (
            <span className={s.tag}>{t("here")}</span>
          ) : (
            !d.active && <span className={s.tag}>{t("vote")}</span>
          )}
        </Link>
      </li>
    );
  };
  return (
    <>
      {live.length > 0 && (
        <section aria-label={ts("open")}>
          <h3 className={s.groupLabel}>{ts("open")}</h3>
          <ul className={s.list}>{live.map(row)}</ul>
        </section>
      )}
      {notLive.length > 0 && (
        <section aria-label={ts("notOpen")}>
          <h3 className={s.groupLabel}>{ts("notOpen")}</h3>
          <ul className={s.list}>{notLive.map(row)}</ul>
        </section>
      )}
    </>
  );
}
