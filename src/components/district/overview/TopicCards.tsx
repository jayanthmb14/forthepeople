/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Every topic of the district on its overview: a card for each group with
// its icon, and under each topic's name one figure from the data the page
// holds ("KRS dam: 30% full"), else the question the topic answers. The side
// menu has the names alone. New topics have a small dot at their icon, explained in the first line. Topics without data stand in one closed line at
// the end: a visitor who looks for hospitals must see that we have none.
"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { IconChip } from "@/components/district/ui";
import { TopicIcon, TopicTile } from "@/components/layout/TopicTile";
import { useFreshness } from "@/hooks/useFreshness";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { FACT_TOPICS, MODULE_GROUPS } from "@/lib/constants/sidebar-modules";
import { hueClass } from "@/lib/design/hues";
import { districtTopics, topicHref } from "@/lib/topics";
import type { Place } from "./use-overview";
import { useTopicFacts, type LandFacts } from "./use-topic-facts";
import s from "./topic-cards.module.css";

export default function TopicCards({ base, land, ...place }: Place & { base: string; land: LandFacts }) {
  const t = useTranslations("page_overview.topics");
  const tt = useTranslations("page_shell.topics");
  const mt = useModuleText();
  const district = useDistrictName(place.state, place.district);
  const { groups, missing } = districtTopics(useFreshness(place.state, place.district).datasets);
  const facts = useTopicFacts(place, land);
  const fresh = groups.flatMap((g) => g.topics).filter((x) => FACT_TOPICS.has(x.slug)).length;

  return (
    <div className={s.frame}>
      {fresh > 0 && <p className={s.key}><span aria-hidden className={s.fresh} /> {t("newCount", { n: fresh })}</p>}
      <div className={s.groups}>
        {groups.map((g) => {
          const group = MODULE_GROUPS.find((x) => x.key === g.key);
          return (
            <section key={g.key} aria-labelledby={`topics-${g.key}`} className={`ftp-card ftp-edge-top ${hueClass(group?.hue ?? "blue")} ${s.group}`}>
              <h3 id={`topics-${g.key}`} className={s.head}>
                {group && <IconChip icon={group.icon} size={36} />}
                {mt.group(g.key)}
              </h3>
              <ul className={s.list}>
                {g.topics.filter((x) => x.slug !== "overview").map(({ slug }) => (
                  <li key={slug}>
                    <Link href={topicHref(base, slug)} className={`${hueClass(slug)} ${s.topic}`}>
                      <TopicIcon slug={slug} />
                      {FACT_TOPICS.has(slug) && <span aria-hidden className={s.fresh} />}
                      <span className={s.words}>
                        <span className={s.name}>
                          {mt.label(slug)}
                          {FACT_TOPICS.has(slug) && <span className="sr-only"> ({t("new")})</span>}
                        </span>
                        {facts[slug] ? <span className={s.fact}>{facts[slug]}</span> : <span className={s.asks}>{mt.description(slug)}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {missing.length > 0 && (
        <details className="ftp-fold">
          <summary>{tt("missingCount", { n: missing.length })}</summary>
          <div className={`ftp-fold-body ${s.missing}`}>
            <p>{tt("missingNote", { district })}</p>
            <ul>
              {missing.map(({ slug }) => <li key={slug}><TopicTile slug={slug} href={topicHref(base, slug)} muted /></li>)}
            </ul>
          </div>
        </details>
      )}
    </div>
  );
}
