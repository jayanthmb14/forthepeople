/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The districts that wait for a vote, with their counts (/vote-district).
import type { NamedPlace } from "@/i18n/place-name";
import { INDIA_STATES } from "@/lib/constants/districts";

export interface WaitingDistrict extends NamedPlace {
  slug: string;
  stateSlug: string;
  stateName: string;
}

export const WAITING: WaitingDistrict[] = INDIA_STATES.flatMap((s) =>
  s.districts
    .filter((d) => !d.active)
    .map((d) => ({ slug: d.slug, name: d.name, nameLocal: d.nameLocal, names: d.names, stateSlug: s.slug, stateName: s.name })),
);

/** The API stores a vote under the English state and district names. */
export const voteKey = (d: Pick<WaitingDistrict, "stateName" | "name">) => `${d.stateName}::${d.name}`.toLowerCase();

/** The districts that match, most votes first, then by name. `terms` are the words a district answers to. */
export function voteRows(
  districts: readonly WaitingDistrict[],
  votes: Readonly<Record<string, number>>,
  filter: { search: string; state: string; terms: (d: WaitingDistrict) => string[] },
): Array<WaitingDistrict & { votes: number }> {
  const q = filter.search.trim().toLowerCase();
  return districts
    .filter((d) => filter.state === "all" || d.stateSlug === filter.state)
    .filter((d) => !q || [d.name, ...filter.terms(d)].some((term) => term.toLowerCase().includes(q)))
    .map((d) => ({ ...d, votes: votes[voteKey(d)] ?? 0 }))
    .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
}
