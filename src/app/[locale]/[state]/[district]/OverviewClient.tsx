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
import s from "@/components/district/overview/overview.module.css";
import TopicList from "@/components/district/shell/TopicList";
import VerifyPanel from "@/components/district/shell/VerifyPanel";
import DisclaimerLine from "@/components/home/DisclaimerLine";
import { useDistrictName, useFormat, usePlaceText } from "@/i18n/client";
import { getStateConfig } from "@/lib/constants/state-config";

interface Props {
  state: string;
  district: string;
  /** The name in the other script. */
  nameLocal?: string;
  tagline?: string;
  /** Taluks checked against the district website, or null when we have no count. */
  unitCount: number | null;
  units: ListedPlace[];
}

export default function OverviewClient({ state, district, nameLocal, tagline, unitCount, units }: Props) {
  const t = useTranslations("page_overview.intro");
  const tt = useTranslations("page_shell.topics");
  const to = useTranslations("overview");
  const tu = useTranslations("subUnits");
  const to1 = useTranslations("subUnitOne");
  const f = useFormat();
  const placeText = usePlaceText();
  const name = useDistrictName(state, district);
  const base = `/${useLocale()}/${state}/${district}`;
  const place = { state, district };
  const unitEn = getStateConfig(state, district)?.subDistrictUnitPlural ?? "Taluks";
  const unitName = tu.has(unitEn) ? tu(unitEn) : unitEn;
  const oneEn = getStateConfig(state, district)?.subDistrictUnit ?? "Taluk";
  const unitOne = to1.has(oneEn) ? to1(oneEn) : oneEn;
  const stateName = placeText.state(state);

  return (
    <ModulePage>
      <PageHeader
        title={name}
        titleLocal={nameLocal}
        description={[
          unitCount
            ? t("units", { name, state: stateName, n: f.number(unitCount), units: (unitCount === 1 ? unitOne : unitName).toLocaleLowerCase() })
            : t("place", { name, state: stateName }),
          tagline && t("known", { tagline: placeText.label(tagline) }),
        ].filter(Boolean).join(" ")}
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
        <Section title={to("subUnits", { units: unitName, name })}>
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
