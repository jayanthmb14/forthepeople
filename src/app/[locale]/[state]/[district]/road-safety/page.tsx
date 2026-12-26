/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Road safety — how many people die on our roads, and what can we do?
// The figures are picked here, while the page is built, from the checked
// facts in the repository (src/lib/facts); RoadSafetyView draws them.
// The report counts 50 large cities, never districts: Mysuru and Mandya show
// the state. All of Delhi stands under New Delhi, so it has no state beside it.
import { factNumber, factSource, type Comparison } from "@/lib/facts";
import { CITIES, WHO, type CityKey } from "./figures";
import RoadSafetyView from "./RoadSafetyView";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const india = (id: string, metric: string) => factNumber(id, "india", "india", metric);

  const cityDeaths = factNumber("road-deaths-city", "district", district, "road-deaths-city");
  const city = cityDeaths !== null && (CITIES as readonly string[]).includes(district) ? (district as CityKey) : null;
  const deaths = city ? cityDeaths : factNumber("road-deaths", "state", state, "road-deaths");
  const accidents = city ? factNumber("road-accidents-city", "district", district, "road-accidents-city") : factNumber("road-accidents", "state", state, "road-accidents");

  // Deaths for every 100 accidents: the fair way to put a city beside a state
  // (the report prints the same figure as "accident severity").
  const per100 = (d: number | null, a: number | null) => (d !== null && a ? (d / a) * 100 : null);
  const here = per100(deaths, accidents);
  const stateFigure = per100(factNumber("road-deaths", "state", state, "road-deaths"), factNumber("road-accidents", "state", state, "road-accidents"));
  const severity: Comparison = {
    id: "road-deaths",
    metric: "deaths-per-100-accidents",
    good: "lower",
    tolerance: { share: 0.05 },
    here: city && here !== null ? [{ area: null, value: here }] : [],
    state: city === "new-delhi" ? null : stateFigure,
    india: per100(india("road-deaths", "road-deaths"), india("road-accidents", "road-accidents")),
    stateRank: null,
    source: factSource("road-deaths"),
  };

  return (
    <RoadSafetyView
      locale={locale}
      state={state}
      district={district}
      city={city}
      deaths={deaths}
      accidents={accidents}
      severity={severity}
      india={{ deaths: india("road-deaths", "road-deaths") ?? 0, perLakh: india("road-deaths-per-lakh", "road-deaths-per-lakh") ?? 0 }}
      who={WHO.map((x) => ({ key: x.key, value: india("road-deaths-who", x.metric) ?? 0 }))}
      noHelmet={{ all: india("road-deaths-no-helmet", "road-deaths-no-helmet") ?? 0, behind: india("road-deaths-no-helmet", "road-deaths-no-helmet-passenger") ?? 0 }}
      source={factSource("road-deaths")}
    />
  );
}
