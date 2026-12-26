/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Family health — how are mothers, children and homes doing?
// The figures are picked here, while the page is built, from the checked
// facts in the repository (src/lib/facts); FamilyHealthView draws them.
// Children with anaemia are in the facts too, but stay out: nine figures
// are already enough for one page.
import { compareFact, factNumber, factRows, factSource } from "@/lib/facts";
import FamilyHealthView from "./FamilyHealthView";
import { HOME, LEAD } from "./figures";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const pick = (metric: string) => compareFact(`nfhs5-${metric}`, metric, state, district);

  // Every row has its own survey years and its own fact sheet.
  const sheets = factRows("nfhs5-children-stunted", "district", district);
  const stateRow = factRows("nfhs5-children-stunted", "state", state)[0];
  const before = factNumber("nfhs5-children-stunted", "state", state, "children-stunted");
  const after = factNumber("nfhs6-children-stunted", "state", state, "children-stunted");

  return (
    <FamilyHealthView
      locale={locale}
      state={state}
      district={district}
      lead={LEAD.map((x) => ({ key: x.key, c: pick(x.metric) }))}
      home={HOME.map((x) => ({ key: x.key, c: pick(x.metric) }))}
      years={sheets[0]?.period ?? stateRow?.period ?? "2019-21"}
      newer={before !== null && after !== null ? { before, beforeYears: stateRow?.period ?? "2019-21", after, afterYears: "2023-24" } : null}
      sheets={sheets.map((r) => ({
        area: sheets.length < 2 ? null : /sub/i.test(r.area) ? "mumbai-suburban" : "mumbai-city",
        source: factSource("nfhs5-children-stunted", r),
      }))}
      stateSheet={factSource("nfhs5-children-stunted", stateRow)}
      newSheet={factSource("nfhs6-children-stunted")}
    />
  );
}
