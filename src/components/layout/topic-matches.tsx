/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What a search finds besides places, for the header's place switcher and the
// home page's box: "mandya crop" leads to Mandya's crop prices, "ration card"
// asks for the district first. Matching: place-search.ts.
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { FinderDistrict } from "@/components/home/district-search";
import { normaliseSearch } from "@/components/home/district-search";
import s from "@/components/home/finder.module.css";
import { useFreshness } from "@/hooks/useFreshness";
import { useModuleText, usePlaceText } from "@/i18n/client";
import { placeName, placeNamePair } from "@/i18n/place-name";
import { SIDEBAR_MODULES, type SidebarModule } from "@/lib/constants/sidebar-modules";
import { topicHasContent } from "@/lib/freshness";
import { topicHref } from "@/lib/topics";
import { TopicIcon } from "./TopicTile";
import { TRY_TOPICS } from "./topic-words";
import { placeAndTopic, searchTopics } from "./place-search";

export interface TopicMatchList {
  /** Every topic the words lead to, best first. */
  topics: SidebarModule[];
  /** A live district named in the words, and the topics asked for there. */
  named: { district: FinderDistrict; topics: SidebarModule[] } | null;
}

export function useTopicMatches(query: string, index: readonly FinderDistrict[]): TopicMatchList {
  const mt = useModuleText();
  const find = (text: string) => searchTopics(text, SIDEBAR_MODULES, (m) => [[mt.label(m.slug), m.label], [mt.description(m.slug), m.description]]);
  const place = placeAndTopic(query, index);
  const there = place ? find(place.topic).slice(0, 4) : [];
  return { topics: normaliseSearch(query).length > 2 ? find(query) : [], named: place && there.length > 0 ? { district: place.district, topics: there } : null };
}

/** The topics asked for in the district they named; those without data say so. */
export function NamedTopics({ named, onNavigate }: { named: NonNullable<TopicMatchList["named"]>; onNavigate: () => void }) {
  const t = useTranslations("header");
  const tt = useTranslations("page_shell.topics");
  const locale = useLocale();
  const mt = useModuleText();
  const { stateSlug, slug } = named.district;
  const { datasets } = useFreshness(stateSlug, slug);
  const title = t("topicsIn", { name: placeName(named.district, locale) });
  return (
    <section aria-label={title}>
      <h3 className={s.groupLabel}>{title}</h3>
      <ul className={s.list}>
        {named.topics.map((m) => (
          <li key={m.slug}>
            <Link href={topicHref(`/${locale}/${stateSlug}/${slug}`, m.slug)} className={s.row} onClick={onNavigate}>
              <TopicIcon slug={m.slug} />
              <span className={s.rowMain}>
                <span className={s.rowName}>{mt.label(m.slug)}</span>
                <span className={s.rowMeta}>{datasets.length === 0 || topicHasContent(m.slug, datasets) ? mt.description(m.slug) : tt("missing")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A topic without a district: the live districts to open it in. */
export function TopicWhere({ topic, districts, onNavigate }: { topic: SidebarModule; districts: readonly FinderDistrict[]; onNavigate: () => void }) {
  const t = useTranslations("header");
  const locale = useLocale();
  const mt = useModuleText();
  const place = usePlaceText();
  const title = t("topicWhere", { topic: mt.label(topic.slug) });
  return (
    <section aria-label={title}>
      <h3 className={s.groupLabel}>{title}</h3>
      <ul className={s.grid}>
        {districts.map((d) => {
          const pair = placeNamePair(d, locale);
          return (
            <li key={`${d.stateSlug}/${d.slug}`}>
              <Link href={topicHref(`/${locale}/${d.stateSlug}/${d.slug}`, topic.slug)} className={s.row} onClick={onNavigate}>
                <span className={s.rowMain}>
                  <span className={s.rowName}>
                    <span lang={pair.primaryLang}>{pair.primary}</span>
                    {pair.secondary && <span className={s.rowLocal} lang={pair.secondaryLang}>{pair.secondary}</span>}
                  </span>
                  <span className={s.rowMeta}>{place.state(d.stateSlug, d.stateName)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Nothing found: say so, and offer three pages that help most people. In a
 * district they open there; elsewhere `onPick` searches for the topic, which
 * then asks for the district.
 */
export function TryTopics({ query, base, onPick, onNavigate }: { query: string; base?: string | null; onPick: (name: string) => void; onNavigate: () => void }) {
  const t = useTranslations("page_search");
  const mt = useModuleText();
  return (
    <>
      <p className={s.empty}>{t("noPage", { q: query.trim() })}</p>
      <ul className={s.list}>
        {TRY_TOPICS.map((slug) => {
          const body = (
            <>
              <TopicIcon slug={slug} />
              <span className={s.rowMain}>
                <span className={s.rowName}>{mt.label(slug)}</span>
                <span className={s.rowMeta}>{mt.description(slug)}</span>
              </span>
            </>
          );
          return (
            <li key={slug}>
              {base ? (
                <Link href={topicHref(base, slug)} className={s.row} onClick={onNavigate}>{body}</Link>
              ) : (
                <button type="button" className={`${s.row} ${s.rowButton}`} onClick={() => onPick(mt.label(slug))}>{body}</button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
