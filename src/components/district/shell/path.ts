/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Where a district URL points: the overview, a module page or a taluk page.
//   /en/karnataka/mandya            → overview
//   /en/karnataka/mandya/weather/…  → module "weather"
//   /en/karnataka/mandya/maddur     → taluk "maddur"
// Used by the header's place switcher and the district shell (topic tabs,
// stale notice, "How we know this"), which must treat a taluk page
// differently from a module page.
import { getDistrict, getState } from "@/lib/constants/districts";
import { getModule } from "@/lib/constants/sidebar-modules";

export type DistrictPageKind = "overview" | "module" | "taluk";

export interface DistrictRoute {
  kind: DistrictPageKind;
  /** Module slug ("overview" on the overview, null on a taluk page). */
  module: string | null;
  /** Taluk slug on a taluk page, else null. */
  taluk: string | null;
  /** The state and the district in the address, when they are real places. */
  state: string | null;
  district: string | null;
}

export function districtRoute(pathname: string | null | undefined): DistrictRoute {
  const [, stateSlug, districtSlug, seg] = (pathname ?? "").split("/").filter(Boolean);
  const state = stateSlug && getState(stateSlug) ? stateSlug : null;
  const district = state && districtSlug && getDistrict(state, districtSlug) ? districtSlug : null;
  const place = { state, district };
  if (!seg || seg === "overview") return { kind: "overview", module: "overview", taluk: null, ...place };
  if (getModule(seg)) return { kind: "module", module: seg, taluk: null, ...place };
  return { kind: "taluk", module: null, taluk: seg, ...place };
}
