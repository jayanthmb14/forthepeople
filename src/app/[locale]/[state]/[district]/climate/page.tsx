/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Is it getting hotter? — every year since 1960, and an average year of the
// 1960s beside one of the last ten years. The figures are picked here, while
// the page is built, from the checked facts in the repository
// (src/lib/facts); ClimateView draws them.
import { climateYears, factDataset, factNumber, factSource } from "@/lib/facts";
import ClimateView, { type ThenNow } from "./ClimateView";

const ID = "heat-and-rain-since-1961";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const pair = (metric: string): ThenNow | null => {
    const then = factNumber(ID, "district", district, `${metric}-1961-1970`);
    const now = factNumber(ID, "district", district, `${metric}-2016-2025`);
    return then === null || now === null ? null : { then, now };
  };
  return (
    <ClimateView
      locale={locale}
      state={state}
      district={district}
      years={climateYears(district)}
      heat={pair("temp-mean-c")}
      hot={pair("hot-days-35c")}
      rain={pair("rain-mm")}
      // The dataset's file is an address for programs; a reader gets the page about it.
      source={{ ...factSource(ID), url: factDataset(ID).source.url }}
    />
  );
}
