/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Trees and forest — of every 100 parts of land, how many are under trees?
// The figures are picked here, while the page is built, from the checked
// facts in the repository (src/lib/facts); TreesView draws them.
import { compareFact, factSource } from "@/lib/facts";
import TreesView from "./TreesView";

const ID = "forest-cover-2023";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  return (
    <TreesView
      locale={locale}
      state={state}
      district={district}
      cover={compareFact(ID, "forest-cover-pct", state, district)}
      area={compareFact(ID, "forest-cover-sqkm", state, district)}
      change={compareFact(ID, "forest-change-sqkm", state, district)}
      source={factSource(ID)}
    />
  );
}
