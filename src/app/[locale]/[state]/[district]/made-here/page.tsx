/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Made here — the products of the district that are on three government
// lists. Picked while the page is built, from the checked facts in the
// repository (src/lib/facts); MadeHereView draws them.
import { factDataset, factRows, factSource } from "@/lib/facts";
import MadeHereView from "./MadeHereView";
import { productGroups } from "./products";

const ID = "made-here";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  // Each list has its own document; those of the food and name lists stand on their rows.
  const urlOf = (metric: string) => factDataset(ID).rows.find((r) => r.metric === metric && r.url)?.url;
  const [odop, food, gi] = factDataset(ID).source.name.split("; ");
  return (
    <MadeHereView
      locale={locale}
      state={state}
      district={district}
      groups={productGroups(factRows(ID, "district", district))}
      sources={{
        odop: { ...factSource(ID), name: odop },
        food: { ...factSource(ID, { url: urlOf("odop-food-pmfme") }), name: food },
        gi: { ...factSource(ID, { url: urlOf("gi-product") }), name: gi },
      }}
      officialPage={factDataset(ID).source.url}
    />
  );
}
