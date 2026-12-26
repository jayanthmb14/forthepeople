/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Water under the ground — is more taken out than the rain puts back?
// The figures are picked here, while the page is built, from the checked
// facts in the repository (src/lib/facts); GroundwaterView draws them.
import { compareFact, factRows, factSource } from "@/lib/facts";
import { BLOCK_KINDS, type Blocks } from "./blocks";
import GroundwaterView from "./GroundwaterView";

const ID = "groundwater-extraction-2025";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const taken = compareFact(ID, "gw-stage-pct", state, district);

  // How many small areas have each mark, one list for each part of the district that is counted apart.
  const rows = factRows(ID, "district", district);
  const areas = [...new Set(rows.map((r) => r.area))];
  const blocks: Blocks[] = areas.map((area) => {
    const count = (kind: string) => Number(rows.find((r) => r.area === area && r.metric === `gw-units-${kind}`)?.value ?? 0);
    return {
      area: areas.length < 2 ? null : /sub/i.test(area) ? "mumbai-suburban" : "mumbai-city",
      total: count("total"),
      parts: BLOCK_KINDS.map((kind) => ({ kind, n: count(kind) })),
    };
  });
  return <GroundwaterView locale={locale} state={state} district={district} taken={taken} blocks={blocks} source={factSource(ID)} />;
}
