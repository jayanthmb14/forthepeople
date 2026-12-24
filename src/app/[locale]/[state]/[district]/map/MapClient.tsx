/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// District map: one sentence, the taluks as links, and where the district lies
// in its state. The taluks are the ones checked against the district's own
// website (shownSubUnits), as on the overview; where none is checked there is
// no list. No taluk shapes: we hold no official outlines.
"use client";

import { useTranslations } from "next-intl";
import { useOverview } from "@/hooks/useRealtimeData";
import { ModulePage, PageHeader, Section } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import PlaceList, { SubUnitNote, type ListedPlace } from "@/components/district/overview/PlaceList";
import s from "@/components/district/overview/overview.module.css";
import DistrictLocator from "@/components/map/DistrictLocator";
import { getStateConfig } from "@/lib/constants/state-config";
import { useDistrictName, useFormat } from "@/i18n/client";

/**
 * Districts whose borders moved after the Census: the stored area (175 and
 * 35 km²) is of the old, smaller district and would sit beside today's units.
 */
const AREA_OF_OLD_BORDERS = ["chennai", "new-delhi"];

interface Props {
  locale: string;
  state: string;
  district: string;
  /** Taluks the district has; null = not checked. */
  count: number | null;
  units: ListedPlace[];
}

export default function MapClient({ locale, state, district, count, units }: Props) {
  const t = useTranslations("page_map");
  const tOne = useTranslations("subUnitOne");
  const tMany = useTranslations("subUnits");
  const tStates = useTranslations("states");
  const f = useFormat();
  const base = `/${locale}/${state}/${district}`;
  const config = getStateConfig(state, district);
  const one = config?.subDistrictUnit ?? "Taluk";
  const many = config?.subDistrictUnitPlural ?? "Taluks";
  const unitMany = tMany.has(many) ? tMany(many) : many;
  const unitOne = tOne.has(one) ? tOne(one) : one;
  const overview = useOverview(district, state).data?.data;
  const place = useDistrictName(state, district, overview?.name);
  const area = overview?.area && !AREA_OF_OLD_BORDERS.includes(district) ? f.number(overview.area) : null;
  const words = count ? { place, n: f.number(count), units: (count === 1 ? unitOne : unitMany).toLocaleLowerCase(locale) } : null;

  return (
    <ModulePage>
      <PageHeader
        title={t("title")}
        description={words ? (area ? t("simpleArea", { ...words, area }) : t("simple", words)) : area ? t("areaOnly", { place, area }) : undefined}
        backHref={base}
      />
      {/* The list beside the map; the names alone where there is no list. */}
      <div className={units.length > 0 ? s.pair : undefined} style={{ marginTop: units.length > 0 ? -24 : 0 }}>
      {units.length > 0 && (
        <Section title={unitMany}>
          <SubUnitNote district={district} />
          <PlaceList places={units} base={base} />
        </Section>
      )}
      <div style={{ marginTop: 24, maxWidth: 560 }}>
        <DistrictLocator stateSlug={state} districtSlug={district} label={t("where", { place, state: tStates.has(state) ? tStates(state) : state })} />
      </div>
      </div>
      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={district} moduleSlug="map" compare={false} />
      </div>
    </ModulePage>
  );
}
