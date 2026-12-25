/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// A taluk (tehsil, mandal …). We hold no checked figure for a taluk except
// its police stations, so the page says where it is, lists those stations,
// and leads to the district and its other taluks.
import { notFound, permanentRedirect } from "next/navigation";
import { FORMER_TALUKS, getDistrict, getTaluk, shownSubUnits } from "@/lib/constants/districts";
import { placeNamePair } from "@/i18n/place-name";
import DistrictLandmark from "@/components/district/DistrictLandmark";
import TalukClient from "./TalukClient";

export default async function TalukPage({ params }: { params: Promise<{ locale: string; state: string; district: string; taluk: string }> }) {
  const { locale, state, district, taluk } = await params;
  const districtData = getDistrict(state, district);
  const here = getTaluk(state, district, taluk);
  if (FORMER_TALUKS[`${state}/${district}`]?.includes(taluk)) permanentRedirect(`/${locale}/${state}/${district}/map`);
  if (!districtData?.active || !here) notFound();

  const { count, taluks } = shownSubUnits(state, districtData);
  const { primary, secondary } = placeNamePair(here, locale);
  return (
    <TalukClient
      state={state}
      district={district}
      taluk={taluk}
      name={primary}
      nameLocal={secondary}
      count={taluks.length > 0 ? count ?? taluks.length : null}
      others={taluks
        .filter((u) => u.slug !== taluk)
        .map((u) => {
          const names = placeNamePair(u, locale);
          return { slug: u.slug, name: names.primary, lang: names.primaryLang, note: names.secondary, noteLang: names.secondaryLang };
        })}
      mark={<DistrictLandmark slug={district} size={96} />}
    />
  );
}
