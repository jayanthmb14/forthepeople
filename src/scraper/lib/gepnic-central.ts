/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Which district does a central-government tender belong to? (pure)
//
// The four central GePNIC portals (etenders.gov.in, eprocure.gov.in,
// defproc.gov.in, eprocurebel.co.in) hold the tenders of the whole country.
// A tender is shown under a district only when BOTH hold:
//   1. its organisation chain names a unit we follow for that district
//      (CENTRAL_RULES: "CFTRI-Mysore - CSIR" is Mysuru), and
//   2. its own page does not contradict that: a "unit" rule drops a tender
//      whose PIN code lies outside the district's wider PIN ranges; a
//      "pincode" rule (the unit only hints at the place, e.g. a Military
//      Engineer Services zone) keeps a tender only when the page gives a PIN
//      code inside the district's strict ranges.
// Anything else is skipped, never guessed.
// ═══════════════════════════════════════════════════════════
import {
  CENTRAL_PORTALS,
  CENTRAL_RULES,
  DISTRICT_PINCODES,
  type CentralPortalKey,
  type CentralRule,
  type FollowedOrg,
} from "@/lib/constants/tender-portals";

export function pincodeInRanges(pincode: string | null | undefined, ranges: [number, number][]): boolean {
  if (!pincode || !/^\d{6}$/.test(pincode)) return false;
  const n = Number(pincode);
  return ranges.some(([from, to]) => n >= from && n <= to);
}

const unitCache = new Map<string, RegExp>();
function unitRegex(source: string): RegExp {
  let re = unitCache.get(source);
  if (!re) {
    re = new RegExp(source, "i");
    unitCache.set(source, re);
  }
  return re;
}

/** Does the followed entry's unit pattern match the chain below the organisation? No pattern = every tender of the organisation. */
export function unitMatches(entry: Pick<FollowedOrg, "unit">, orgChain: string[]): boolean {
  if (!entry.unit) return true;
  return unitRegex(entry.unit).test(orgChain.slice(1).join(" || "));
}

export type DistrictDecision = { ok: true } | { ok: false; reason: string };

/**
 * May a tender whose own page gives `pincode` be written under `districtSlug`?
 * Entries without a `mode` (the state portals' district bodies) are always kept.
 */
export function districtDecision(entry: Pick<FollowedOrg, "mode">, districtSlug: string, pincode: string | null): DistrictDecision {
  if (!entry.mode) return { ok: true };
  const ranges = DISTRICT_PINCODES[districtSlug];
  if (entry.mode === "unit") {
    if (!pincode) return { ok: true };
    if (!ranges || pincodeInRanges(pincode, ranges.loose)) return { ok: true };
    return { ok: false, reason: `PIN ${pincode} is outside ${districtSlug}` };
  }
  if (!ranges || ranges.strict.length === 0) return { ok: false, reason: `no PIN ranges for ${districtSlug}` };
  if (!pincode) return { ok: false, reason: "no PIN code on the tender page" };
  return pincodeInRanges(pincode, ranges.strict) ? { ok: true } : { ok: false, reason: `PIN ${pincode} is outside ${districtSlug}` };
}

/** The rules of one central portal for the districts that are live. */
export function centralRulesFor(portal: CentralPortalKey, districtSlugs: ReadonlySet<string>): CentralRule[] {
  return CENTRAL_RULES.filter((r) => r.portal === portal && districtSlugs.has(r.district));
}

/** Central portal keys in a stable order. */
export const CENTRAL_PORTAL_KEYS = Object.keys(CENTRAL_PORTALS) as CentralPortalKey[];
