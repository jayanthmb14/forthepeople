/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Find work — the official places to look, then how many people find work.
// Links and figures come from the checked facts (src/lib/facts), picked while
// the page is built; FindWorkView draws them.
import { compareFact, factRows, factSource } from "@/lib/facts";
import { portalOf, type Portal } from "./portals";
import FindWorkView from "./FindWorkView";

const LINKS = "where-to-look-for-work";

export default async function Page({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = await params;
  const sites = [...factRows(LINKS, "state", state), ...factRows(LINKS, "india", "india"), ...factRows(LINKS, "district", district)].map((r) => portalOf(String(r.value)));
  // Jobs first, then the office nearby, then places to learn; the state before all of India.
  const kind = (k: Portal["kind"]) => sites.filter((x) => x.kind === k);
  return (
    <FindWorkView
      locale={locale}
      state={state}
      district={district}
      sites={[...kind("jobs"), ...kind("office"), ...kind("learn")]}
      everyone={compareFact("unemployment-rate", "unemployment-rate-15plus", state)}
      young={compareFact("youth-unemployment-rate", "unemployment-rate-15to29", state)}
      working={compareFact("worker-population-ratio", "worker-population-ratio-15plus", state)}
      sources={{ survey: factSource("unemployment-rate"), links: factSource(LINKS) }}
    />
  );
}
