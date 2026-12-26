/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { notFound } from "next/navigation";
import { listedSubUnits } from "@/components/district/overview/sub-units";
import { getDistrict, shownSubUnits } from "@/lib/constants/districts";
import MapClient from "./MapClient";

export default async function MapPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const here = getDistrict(state, district);
  if (!here) notFound();
  return <MapClient locale={locale} state={state} district={district} count={shownSubUnits(state, here).count} units={listedSubUnits(state, here, locale)} />;
}
