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
import { stateRequests, supportersUrl } from "@/lib/page-queries";
import OverviewClient from "./OverviewClient";
import DistrictLandmark from "@/components/district/DistrictLandmark";
import LockedDistrictPreview from "@/components/district/LockedDistrictPreview";
import { knowCards } from "@/components/district/overview/know-text";
import { listedSubUnits } from "@/components/district/overview/sub-units";
import PageData from "@/components/providers/PageData";
import { placeNamePair } from "@/i18n/place-name";
import ScopedMessages from "@/i18n/ScopedMessages";
import { factRows } from "@/lib/facts";
import { overviewQueries } from "@/lib/overview";

/** Three figures for the list of topics; null where the source counts the district in parts (Mumbai) or not at all. */
function landFacts(slug: string) {
  const one = (id: string, metric: string) => {
    const rows = factRows(id, "district", slug, metric);
    return rows.length === 1 && typeof rows[0].value === "number" ? rows[0].value : null;
  };
  return {
    groundwater: one("groundwater-extraction-2025", "gw-stage-pct"),
    forest: one("forest-cover-2023", "forest-cover-pct"),
    monuments: one("asi-protected-monuments", "protected-monuments"),
  };
}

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

  const names = placeNamePair(districtData, locale);

  if (!districtData.active) {
    return (
      <PageData queries={[stateRequests(stateData.name), { url: supportersUrl(stateSlug, districtSlug) }]}>
        <LockedDistrictPreview
          state={stateSlug}
          district={districtSlug}
          nameLocal={names.secondary}
          stateNameEn={stateData.name}
          districtNameEn={districtData.name}
          population={districtData.population}
          area={districtData.area}
          unitCount={subUnits.count}
        />
      </PageData>
    );
  }

  const place = { locale, state: stateSlug, district: districtSlug };
  return (
    <PageData queries={Object.values(overviewQueries({ ...place, name: districtData.name }))}>
      <OverviewClient
        state={stateSlug}
        district={districtSlug}
        nameLocal={names.secondary}
        unitCount={subUnits.count}
        units={listedSubUnits(stateSlug, districtData, locale)}
        land={landFacts(districtSlug)}
        know={await knowCards(locale, stateSlug, districtSlug, names.primary)}
        mark={<DistrictLandmark slug={districtSlug} size={96} />}
      />
    </PageData>
  );
}

export default async function DistrictPage(props: Parameters<typeof DistrictPageContent>[0]) {
  const { locale } = await props.params;
  return (
    <ScopedMessages scope="state/district/overview" locale={locale}>
      <DistrictPageContent {...props} />
    </ScopedMessages>
  );
}
