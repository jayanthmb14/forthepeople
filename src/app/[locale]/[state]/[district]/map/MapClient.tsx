/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// District map: one sentence, where the district lies in its state, and its
// taluks as cards with a pin. The taluks are the ones checked against the district's own
// website (shownSubUnits), as on the overview; where none is checked there is
// no list. No taluk shapes: we hold no official outlines.
"use client";

import Link from "next/link";
import { ChevronRight, Map as MapIcon, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { useOverview } from "@/hooks/useRealtimeData";
import { IconChip, ModulePage, PageHeader, PictureCard } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import { SubUnitNote, type ListedPlace } from "@/components/district/overview/PlaceList";
import DistrictLocator from "@/components/map/DistrictLocator";
import { getStateConfig } from "@/lib/constants/state-config";
import { useDistrictName, useFormat } from "@/i18n/client";
import s from "./map.module.css";

/** A taluk: pin, name, the name in the other script. A link when it has a page. */
function PlaceCard({ place, base }: { place: ListedPlace; base: string }) {
  const inner = (
    <>
      <IconChip icon={MapPin} />
      <span className={s.names}>
        <span lang={place.lang} className="ftp-title">{place.name}</span>
        {place.note && <span lang={place.noteLang} className={s.note}>{place.note}</span>}
      </span>
      {place.slug && <ChevronRight size={16} aria-hidden className={s.end} />}
    </>
  );
  return <li>{place.slug ? <Link href={`${base}/${place.slug}`} className={`ftp-card ftp-card-link ${s.place}`}>{inner}</Link> : <span className={s.place}>{inner}</span>}</li>;
}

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
      {/* The map beside the list; the map alone where no list is checked. */}
      <div className={s.fit}>
        <div className={s.pair}>
          <DistrictLocator stateSlug={state} districtSlug={district} icon={MapIcon} label={t("where", { place, state: tStates.has(state) ? tStates(state) : state })} />
          {units.length > 0 && (
            <PictureCard icon={MapPin} title={unitMany}>
              <SubUnitNote district={district} />
              <ul className={s.places}>
                {units.map((u) => <PlaceCard key={u.slug ?? u.name} place={u} base={base} />)}
              </ul>
            </PictureCard>
          )}
        </div>
      </div>
      <div style={{ marginTop: 24 }}>
        <PageActions locale={locale} district={district} moduleSlug="map" compare={false} />
      </div>
    </ModulePage>
  );
}
