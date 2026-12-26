/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/**
 * States whose free government ambulance is not 108.
 *   delhi        CATS answers on 102.
 *   west-bengal  No official page that says 108 runs there (looked 26 Dec 2026),
 *                so we name 112, the emergency number for the whole country.
 *                Change it back only with a page of the state's health department.
 */
const BY_STATE: Record<string, string> = { delhi: "102", "west-bengal": "112" };

/** The ambulance number in a state (state slug). Every page asks here, so they all give one number. */
export function ambulanceNumber(state: string): string {
  return BY_STATE[state] ?? "108";
}

/** false: the number is 112 itself, so a second card for it would say the same twice. */
export const hasOwnAmbulance = (state: string): boolean => ambulanceNumber(state) !== "112";
