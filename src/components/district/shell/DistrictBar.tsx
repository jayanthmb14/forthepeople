/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
//  DistrictBar — how you move inside a district (design v6)
// ═══════════════════════════════════════════════════════════════════════
//
//    Today · Who runs it · Money · Daily life · Get help · About | All topics
//    Tap water  Dams & rivers  Power cuts  …            (the open group)
//
//  • The first row is the site's one sticky bar under the header
//    (SectionTabs). A group's tab opens its first topic with something to
//    show.
//  • The second row is quiet and scrolls away with the page.
//  • "All topics" opens every topic by group, and the topics we have not
//    collected for this district (TopicList).
//
//  Which topics have something to show comes from districtTopics()
//  (src/lib/topics.ts). The place (state, district, taluk) is switched in
//  the site header. Not drawn for a district that is not live yet.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import SectionTabs, { sectionTabClass } from "@/components/common/SectionTabs";
import { centreCurrent } from "@/components/common/centre-current";
import { DetailSheet } from "@/components/district/DetailSheet";
import { useFreshness } from "@/hooks/useFreshness";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { getModuleGroup } from "@/lib/constants/sidebar-modules";
import { districtTopics, rowTopics, topicHref } from "@/lib/topics";
import { districtRoute } from "./path";
import TopicList from "./TopicList";
import s from "./topics.module.css";

interface Props {
  locale: string;
  stateSlug: string;
  districtSlug: string;
}

export default function DistrictBar({ locale, stateSlug, districtSlug }: Props) {
  const t = useTranslations("page_shell.topics");
  const mt = useModuleText();
  const district = useDistrictName(stateSlug, districtSlug);
  const pathname = usePathname();
  const route = districtRoute(pathname);
  const { datasets } = useFreshness(stateSlug, districtSlug);
  const { groups } = districtTopics(datasets);
  const base = `/${locale}/${stateSlug}/${districtSlug}`;
  const rowRef = useRef<HTMLUListElement>(null);

  // Open on the page it was opened on: following a link closes it, for good
  // (coming back to this page must not open it again).
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn !== null && openOn === pathname;
  if (openOn !== null && !open) setOpenOn(null);
  const close = useCallback(() => setOpenOn(null), []);

  const group = getModuleGroup(route.module)?.key;
  const listed = groups.find((g) => g.key === group)?.topics ?? [];
  const topics = rowTopics(listed, route.module);
  useEffect(() => centreCurrent(rowRef.current), [route.module, topics.length]);

  return (
    <>
      <SectionTabs
        label={t("groups")}
        mode="pages"
        current={group}
        items={groups.map((g) => ({ key: g.key, href: topicHref(base, g.topics[0].slug), label: mt.group(g.key) }))}
        end={
          <button
            type="button"
            className={sectionTabClass}
            aria-haspopup="dialog"
            aria-expanded={open}
            data-tour="district-topics"
            onClick={() => setOpenOn(pathname)}
          >
            {t("all")}
          </button>
        }
      />

      {group && topics.length > 0 && (
        <nav className={s.row} aria-label={t("inGroup", { group: mt.group(group) })}>
          <ul ref={rowRef} className={s.rowList}>
            {topics.map((m) => (
              <li key={m.slug}>
                <Link href={topicHref(base, m.slug)} className={s.topic} aria-current={m.slug === route.module ? "page" : undefined}>
                  {mt.label(m.slug)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <DetailSheet open={open} onClose={close} title={t("allFor", { district })}>
        <TopicList id="all-topics" base={base} stateSlug={stateSlug} districtSlug={districtSlug} current={route.module} onCurrent={close} />
      </DetailSheet>
    </>
  );
}
