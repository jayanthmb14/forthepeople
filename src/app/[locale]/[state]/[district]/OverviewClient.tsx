/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// District overview (docs/DESIGN-SYSTEM.md): the name, one sentence and four
// figures; what is new; weather and prices; who to contact; topics; taluks;
// how we know this; and who supports the district. What each part shows is
// decided in src/lib/overview.ts, and the page carries its answers
// (page.tsx), so nothing here waits on the network.
"use client";

import { useLocale, useTranslations } from "next-intl";
import { ModulePage, PageHeader, Section } from "@/components/district/ui";
import { DailyFacts, KeyFigures, Notices, Supporters, WhatIsNew, WhoToContact } from "@/components/district/overview/OverviewParts";
import PlaceList, { type ListedPlace } from "@/components/district/overview/PlaceList";
import { useIntro } from "@/components/district/overview/useIntro";
import s from "@/components/district/overview/overview.module.css";
import TopicList from "@/components/district/shell/TopicList";
import VerifyPanel from "@/components/district/shell/VerifyPanel";
import DisclaimerLine from "@/components/home/DisclaimerLine";

interface Props {
  state: string;
  district: string;
  /** The name in the other script. */
  nameLocal?: string;
  /** Taluks checked against the district website, or null when we have no count. */
  unitCount: number | null;
  units: ListedPlace[];
}

export default function OverviewClient({ state, district, nameLocal, unitCount, units }: Props) {
  const t = useTranslations("page_overview");
  const tt = useTranslations("page_shell.topics");
  const to = useTranslations("overview");
  const intro = useIntro(state, district, unitCount);
  const nickname = `taglines.${district}`;
  const base = `/${useLocale()}/${state}/${district}`;
  const place = { state, district };

  return (
    <ModulePage>
      <PageHeader
        title={intro.name}
        titleLocal={nameLocal}
        description={t.has(nickname) ? `${intro.sentence} ${t("intro.known", { tagline: t(nickname) })}` : intro.sentence}
      >
        <DisclaimerLine />
      </PageHeader>
      <KeyFigures {...place} />
      <Notices {...place} base={base} />
      <div className={s.pair}>
        <WhatIsNew {...place} base={base} />
        <DailyFacts {...place} base={base} />
      </div>
      <WhoToContact {...place} base={base} />
      <Section title={tt("groups")}>
        <TopicList id="overview-topics" base={base} stateSlug={state} districtSlug={district} onOverview />
      </Section>
      {units.length > 0 && (
        <Section title={to("subUnits", { units: intro.units, name: intro.name })}>
          <PlaceList places={units} base={base} />
        </Section>
      )}
      <div style={{ marginTop: 32 }}>
        <VerifyPanel stateSlug={state} districtSlug={district} variant="overview" />
      </div>
      <Supporters {...place} base={base} />
    </ModulePage>
  );
}
