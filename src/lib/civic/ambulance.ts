/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/** States whose free government ambulance is not 108. Delhi's CATS answers on 102. */
const BY_STATE: Record<string, string> = { delhi: "102" };

/** The free ambulance number in a state (state slug). Every page asks here, so they all give one number. */
export function ambulanceNumber(state: string): string {
  return BY_STATE[state] ?? "108";
}
