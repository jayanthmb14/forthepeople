/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// District overview (docs/DESIGN-SYSTEM.md): the place card with its
// landmark; four tiles for right now; leaders, people and projects; news
// beside "Did you know?" and crop prices (the weather takes that place where
// "right now" has none); five figures that change slowly; every topic;
// taluks (ShellBottom adds the last row). What each part shows is decided in
// src/lib/overview.ts, and the page carries its answers (page.tsx), so
// nothing here waits on the network.
"use client";

import { useLocale, useTranslations } from "next-intl";
import { ModulePage, Section } from "@/components/district/ui";
import { SummaryCards } from "@/components/district/overview/OverviewCards";
import DidYouKnow from "@/components/district/overview/DidYouKnow";
import type { KnowCard } from "@/components/district/overview/know-text";
import { AlsoHere, KeyFigures, NewsCard, Notices, PricesCard, ShareDistrict, WeatherCard } from "@/components/district/overview/OverviewParts";
import PlaceHero from "@/components/district/overview/PlaceHero";
import PlaceList, { SubUnitNote, type ListedPlace } from "@/components/district/overview/PlaceList";
import { useIntro } from "@/components/district/overview/useIntro";
import { RightNow, useNowTiles } from "@/components/district/overview/RightNow";
import TopicCards from "@/components/district/overview/TopicCards";
import type { LandFacts } from "@/components/district/overview/use-topic-facts";
import s from "@/components/district/overview/overview.module.css";
import { getDistrictHue } from "@/lib/design/hues";

interface Props {
  state: string;
  district: string;
  /** The name in the other script. */
  nameLocal?: string;
  /** Taluks checked against the district website, or null when we have no count. */
  unitCount: number | null;
  units: ListedPlace[];
  /** Figures from the checked facts, for the list of topics. */
  land: LandFacts;
  /** "Did you know?": checked facts about this district, the most surprising first. */
  know: KnowCard[];
  /** The landmark, drawn by the server so that only this one drawing is sent. */
  mark: React.ReactNode;
}

export default function OverviewClient({ state, district, nameLocal, unitCount, units, land, know, mark }: Props) {
  const t = useTranslations("page_overview");
  const to = useTranslations("overview");
  const intro = useIntro(state, district, unitCount);
  const nickname = `taglines.${district}`;
  const stateHref = `/${useLocale()}/${state}`;
  const base = `${stateHref}/${district}`;
  const place = { state, district };
  const now = useNowTiles(place);
  const inNow = now.map((x) => x.slug);

  return (
    <ModulePage>
      <div className={s.stack}>
        <PlaceHero
          hue={getDistrictHue(district)}
          name={intro.name}
          nameLocal={nameLocal}
          parent={{ label: intro.state, href: stateHref }}
          facts={[units.length > 0 && intro.count ? { label: intro.count, href: "#parts" } : intro.count]}
          tagline={t.has(nickname) ? t(nickname) : undefined}
          mark={mark}
          actions={<ShareDistrict {...place} sentence={intro.sentence} />}
        />
        <Notices {...place} base={base} />
        <RightNow tiles={now} base={base} name={intro.name} />
        <SummaryCards {...place} base={base} />
        <div className={s.fit}>
          <div className={s.pair}>
            <div className={s.column}>
              <NewsCard {...place} base={base} />
              <AlsoHere {...place} base={base} />
            </div>
            <div className={s.column}>
              {inNow.includes("weather") && know.length > 0 ? <DidYouKnow cards={know} base={base} /> : <WeatherCard {...place} base={base} />}
              <PricesCard {...place} base={base} />
            </div>
          </div>
        </div>
        <KeyFigures {...place} base={base} skip={inNow} />
      </div>
      <Section title={t("topics.title", { name: intro.name })}>
        <TopicCards {...place} base={base} land={land} />
      </Section>
      {units.length > 0 && (
        <Section id="parts" title={to("subUnits", { units: intro.units, name: intro.name })}>
          <SubUnitNote district={district} />
          <PlaceList places={units} base={base} />
        </Section>
      )}
    </ModulePage>
  );
}
