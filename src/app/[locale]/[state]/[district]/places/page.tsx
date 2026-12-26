/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Old places to see — the monuments that the Archaeological Survey of India
// protects in this district. Picked here, while the page is built, from the
// checked facts in the repository; PlacesView draws them.
import { compareFact, factSource } from "@/lib/facts";
import { MONUMENTS_ID, oldPlaces } from "@/lib/facts/monuments";
import PlacesView, { type PlaceGroup } from "./PlacesView";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const count = compareFact(MONUMENTS_ID, "protected-monuments", state, district);
  const places = oldPlaces("district", district);
  const groups: PlaceGroup[] = count.here.map((h) => ({
    area: h.area,
    total: h.value,
    places: places.filter((p) => !h.area || /sub/i.test(p.area) === (h.area === "mumbai-suburban")).map(({ key, kind, at }) => ({ key, kind, at })),
  }));
  // Delhi's best known places stand outside New Delhi district.
  const elsewhere = oldPlaces("state", state).map(({ key, kind, at }) => ({ key, kind, at }));
  return <PlacesView locale={locale} state={state} district={district} groups={groups} elsewhere={elsewhere} inState={count.state} inIndia={count.india} source={factSource(MONUMENTS_ID)} />;
}
