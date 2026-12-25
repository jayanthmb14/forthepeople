/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// District overview (docs/DESIGN-SYSTEM.md): the place card with its
// landmark and four figures; leaders, people and projects; news beside
// weather and prices; every topic; taluks; who supports the district
// (ShellBottom adds how we know this). What each part shows is decided in
// src/lib/overview.ts, and the page carries its answers (page.tsx), so
// nothing here waits on the network.
"use client";

import { useLocale, useTranslations } from "next-intl";
import { ModulePage, Section } from "@/components/district/ui";
import { SummaryCards } from "@/components/district/overview/OverviewCards";
import { AlsoHere, KeyFigures, NewsCard, Notices, PricesCard, ShareDistrict, Supporters, WeatherCard } from "@/components/district/overview/OverviewParts";
import PlaceHero from "@/components/district/overview/PlaceHero";
import PlaceList, { SubUnitNote, type ListedPlace } from "@/components/district/overview/PlaceList";
import { useIntro } from "@/components/district/overview/useIntro";
import s from "@/components/district/overview/overview.module.css";
import TopicList from "@/components/district/shell/TopicList";
import { getDistrictHue } from "@/lib/design/hues";

interface Props {
  state: string;
  district: string;
  /** The name in the other script. */
  nameLocal?: string;
  /** Taluks checked against the district website, or null when we have no count. */
  unitCount: number | null;
  units: ListedPlace[];
  /** The landmark, drawn by the server so that only this one drawing is sent. */
  mark: React.ReactNode;
}

export default function OverviewClient({ state, district, nameLocal, unitCount, units, mark }: Props) {
  const t = useTranslations("page_overview");
  const tt = useTranslations("page_shell.topics");
  const to = useTranslations("overview");
  const intro = useIntro(state, district, unitCount);
  const nickname = `taglines.${district}`;
  const stateHref = `/${useLocale()}/${state}`;
  const base = `${stateHref}/${district}`;
  const place = { state, district };

  return (
    <ModulePage>
      <div className={s.stack}>
        <PlaceHero
          hue={getDistrictHue(district)}
          name={intro.name}
          nameLocal={nameLocal}
          parent={{ label: intro.state, href: stateHref }}
          facts={[intro.count]}
          tagline={t.has(nickname) ? t(nickname) : undefined}
          mark={mark}
          actions={<ShareDistrict {...place} sentence={intro.sentence} />}
        />
        <KeyFigures {...place} />
        <Notices {...place} base={base} />
        <SummaryCards {...place} base={base} />
        <div className={s.fit}>
          <div className={s.pair}>
            <div className={s.column}>
              <NewsCard {...place} base={base} />
              <AlsoHere {...place} base={base} />
            </div>
            <div className={s.column}>
              <WeatherCard {...place} base={base} />
              <PricesCard {...place} base={base} />
            </div>
          </div>
        </div>
      </div>
      <Section title={tt("groups")}>
        <TopicList id="overview-topics" base={base} stateSlug={state} districtSlug={district} onOverview />
      </Section>
      {units.length > 0 && (
        <Section title={to("subUnits", { units: intro.units, name: intro.name })}>
          <SubUnitNote district={district} />
          <PlaceList places={units} base={base} />
        </Section>
      )}
      <div className={s.last}>
        <Supporters {...place} base={base} />
      </div>
    </ModulePage>
  );
}
