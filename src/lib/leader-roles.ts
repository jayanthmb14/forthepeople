/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════
// Which office a Leader row holds, from its role text — PURE, unit-tested
// in tests/leader-roles.test.ts. One rule for the glance tile
// (/api/data/glance) and the overview's "Who to contact" list
// (src/lib/overview.ts), so the two never disagree.
//
// Sept 2026 audit: the card only knew "District Collector …" and "Deputy
// Commissioner …", so "Collector & District Magistrate, Hyderabad",
// "Collector, Mumbai City (IAS)" and "District Magistrate, Lucknow" showed
// "Name not published yet"; and it labelled every Commissioner of Police
// "SP" (Pune showed the city Commissioner as its SP).
// ═══════════════════════════════════════════════════════════

/**
 * The district head: Collector, District Collector, Deputy Commissioner
 * (Karnataka) or District Magistrate (UP, Delhi) — never "Deputy
 * Commissioner of Police" or an "Additional …" post.
 */
export function isCollectorRole(role: string): boolean {
  return (
    /^(district collector|collector\b|deputy commissioner(?!\s+of\s+police)|district magistrate)/i.test(role.trim()) &&
    !/additional/i.test(role)
  );
}

/** Superintendent of Police (a district police force; SSP in some states). */
export function isSPRole(role: string): boolean {
  return /^(senior\s+)?superintendent of police\b/i.test(role.trim());
}

/** Commissioner of Police (a city police commissionerate) — not a Deputy/Joint/Additional CP. */
export function isPoliceCommissionerRole(role: string): boolean {
  return /^(commissioner of police|police commissioner)\b/i.test(role.trim());
}

/**
 * The MLA whose assembly seat carries the district's own name — the seat of
 * the district headquarters town (Mandya → the MLA for Mandya; New Delhi →
 * the MLA for New Delhi). Seats such as "Lucknow Central" or "Mysuru's
 * Chamaraja" do not count, so districts with no single headquarters seat
 * show nothing. Owner request, Sept 2026: the Mandya MLA must be named on the
 * overview, not only counted.
 */
export function isHeadquartersMla(l: { role: string; constituency?: string | null }, districtSlug: string): boolean {
  if (!/^mla\b|member of legislative assembly/i.test(l.role.trim())) return false;
  const seat = (l.constituency || l.role.replace(/^mla,?\s*/i, ""))
    .split(/\s+[—–-]\s+/)[0]
    .replace(/\((sc|st)\)/gi, "");
  const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  return key(seat) !== "" && key(seat) === key(districtSlug);
}

/** The state minister put in charge of the district ("Minister in charge of Mandya district"; in Maharashtra "Guardian Minister, Pune"). */
export function isInChargeMinisterRole(role: string): boolean {
  return /^minister in charge of\b|^district in-charge minister\b|\bguardian minister\b/i.test(role.trim());
}

/** A member of Parliament: "Member of Parliament (Lok Sabha)", "Union Minister …; MP, Mandya". */
export function isMpRole(role: string): boolean {
  return /\bmp\b|member of parliament/i.test(role);
}
