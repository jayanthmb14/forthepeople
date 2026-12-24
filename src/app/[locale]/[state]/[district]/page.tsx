/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// A district's first page: the overview where the district is live, the
// "not here yet" page where it is not.
export const revalidate = 3600; // ISR: hourly — data changes at most every 30-60 min, shorter windows multiplied ISR writes

import { notFound } from "next/navigation";
import { getDistrict, getState, shownSubUnits } from "@/lib/constants/districts";
import OverviewClient from "./OverviewClient";
import LockedDistrictPreview from "@/components/district/LockedDistrictPreview";
import type { ListedPlace } from "@/components/district/overview/PlaceList";
import PageData from "@/components/providers/PageData";
import { placeNamePair, type NamedPlace } from "@/i18n/place-name";
import ScopedMessages from "@/i18n/ScopedMessages";
import { overviewQueries } from "@/lib/overview";
import { TopicPageData } from "@/components/providers/PageData";

async function DistrictPageContent({
  params,
}: {
  params: Promise<{ locale: string; state: string; district: string }>;
}) {
  const { locale, state: stateSlug, district: districtSlug } = await params;

  const stateData = getState(stateSlug);
  const districtData = getDistrict(stateSlug, districtSlug);
  if (!districtData || !stateData) notFound();
  // Only the sub-district units checked against the district portal (Sept 2026 audit).
  const subUnits = shownSubUnits(stateSlug, districtData);

  // Locked district → show preview page
  if (!districtData.active) {
    return (
      <LockedDistrictPreview
        locale={locale}
        stateSlug={stateSlug}
        districtSlug={districtSlug}
        stateName={stateData.name}
        districtName={districtData.name}
        districtNameLocal={districtData.nameLocal}
        tagline={districtData.tagline}
        population={districtData.population}
        area={districtData.area}
        talukCount={subUnits.count ?? undefined}
        literacy={districtData.literacy}
      />
    );
  }

  const names = placeNamePair(districtData, locale);
  const listed = (u: NamedPlace, slug?: string): ListedPlace => {
    const pair = placeNamePair(u, locale);
    return { slug, name: pair.primary, lang: pair.primaryLang, note: pair.secondary, noteLang: pair.secondaryLang };
  };
  // Units the district website names but that have no page here are plain text.
  const units = [...subUnits.taluks.map((u) => listed(u, u.slug)), ...subUnits.missing.map((u) => listed(u))];
  const place = { locale, state: stateSlug, district: districtSlug };
  return (
    <PageData queries={Object.values(overviewQueries({ ...place, name: districtData.name }))}>
      <OverviewClient
        state={stateSlug}
        district={districtSlug}
        nameLocal={names.secondary}
        tagline={districtData.tagline}
        unitCount={subUnits.count}
        units={units}
      />
    </PageData>
  );
}

export default async function DistrictPage(props: Parameters<typeof DistrictPageContent>[0]) {
  const { locale } = await props.params;
  return (
    <ScopedMessages scope="state/district/overview" locale={locale}>
      <TopicPageData topic="overview" params={props.params}>
        <DistrictPageContent {...props} />
      </TopicPageData>
    </ScopedMessages>
  );
}
