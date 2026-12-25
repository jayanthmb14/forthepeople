/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// TopicList — every topic of a district by group, each with its emoji, then
// one list of the topics we have not collected here. Compact: the groups
// flow into columns, two on a phone, up to four on a wide page. Used by
// "All topics" (DistrictBar) and, in one card, by the overview, where that
// last list is closed.
"use client";

import { useTranslations } from "next-intl";
import { useFreshness } from "@/hooks/useFreshness";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { TopicTile } from "@/components/layout/TopicTile";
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
  /** On the overview: without the overview itself, and the last list closed. */
  onOverview?: boolean;
}

export default function TopicList({ base, stateSlug, districtSlug, current, onCurrent, id, onOverview }: Props) {
  const t = useTranslations("page_shell.topics");
  const mt = useModuleText();
  const district = useDistrictName(stateSlug, districtSlug);
  const { groups, missing } = districtTopics(useFreshness(stateSlug, districtSlug).datasets);

  const list = (topics: { slug: string }[], muted?: boolean) => (
    <ul className={s.grid}>
      {topics.map(({ slug }) => (
        <li key={slug}>
          <TopicTile slug={slug} href={topicHref(base, slug)} current={slug === current} muted={muted} onClick={slug === current ? onCurrent : undefined} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className={s.frame}>
      <div className={onOverview ? `ftp-card ${s.box}` : undefined}>
        <div className={s.groups}>
          {groups.map((g) => (
            <section key={g.key} aria-labelledby={`${id}-${g.key}`}>
              <h3 id={`${id}-${g.key}`} className={s.groupName}>{mt.group(g.key)}</h3>
              {list(onOverview ? g.topics.filter((x) => x.slug !== "overview") : g.topics)}
            </section>
          ))}
        </div>
        {/* Closed, but there: a visitor who looks for hospitals must see that
            we have none, not wonder where the topic is. */}
        {onOverview && missing.length > 0 && (
          <details className={`ftp-fold ${s.fold}`}>
            <summary>{t("missingCount", { n: missing.length })}</summary>
            <div className="ftp-fold-body">
              <p className={s.note}>{t("missingNote", { district })}</p>
              {list(missing, true)}
            </div>
          </details>
        )}
      </div>
      {!onOverview && missing.length > 0 && (
        <section aria-labelledby={`${id}-missing`} className={s.missing}>
          <h3 id={`${id}-missing`} className={s.groupName}>{t("missing")}</h3>
          <p className={s.note}>{t("missingNote", { district })}</p>
          {list(missing, true)}
        </section>
      )}
    </div>
  );
}
