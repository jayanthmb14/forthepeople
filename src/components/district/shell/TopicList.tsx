/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// TopicList — every topic of a district under its group, then one list of
// the topics we have not collected here. Used by "All topics" (DistrictBar)
// and by the overview, so both always say the same.
"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useFreshness } from "@/hooks/useFreshness";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { districtTopics, topicHref } from "@/lib/topics";
import s from "./topics.module.css";

interface Props {
  /** /<locale>/<state>/<district> */
  base: string;
  stateSlug: string;
  districtSlug: string;
  /** The open topic, marked and pressable to close (dialog only). */
  current?: string | null;
  onCurrent?: () => void;
  /** Prefix for the heading ids; two lists can be on one page. */
  id: string;
}

export default function TopicList({ base, stateSlug, districtSlug, current, onCurrent, id }: Props) {
  const t = useTranslations("page_shell.topics");
  const mt = useModuleText();
  const district = useDistrictName(stateSlug, districtSlug);
  const { groups, missing } = districtTopics(useFreshness(stateSlug, districtSlug).datasets);

  const list = (topics: { slug: string }[]) => (
    <ul className={s.grid}>
      {topics.map(({ slug }) => (
        <li key={slug}>
          <Link
            href={topicHref(base, slug)}
            className={s.topic}
            aria-current={slug === current ? "page" : undefined}
            onClick={slug === current ? onCurrent : undefined}
          >
            {mt.label(slug)}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={s.groups}>
      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`${id}-${g.key}`}>
          <h3 id={`${id}-${g.key}`} className={s.groupName}>{mt.group(g.key)}</h3>
          {list(g.topics)}
        </section>
      ))}
      {missing.length > 0 && (
        <section aria-labelledby={`${id}-missing`} className={s.missing}>
          <h3 id={`${id}-missing`} className={s.groupName}>{t("missing")}</h3>
          <p className={s.note}>{t("missingNote", { district })}</p>
          {list(missing)}
        </section>
      )}
    </div>
  );
}
