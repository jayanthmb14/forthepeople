/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/**
 * The states where the Women Helpline 181 does not run. The ministry
 * (https://wcd.gov.in/women/help, read 26 Dec 2026): "presently operational in
 * all States/UTs except West Bengal". There, 112 is the number to call. The
 * state pages say the same from src/data/facts/state.json (state-help-links);
 * tests/womens-line.test.ts keeps the two together. Take a state out here when
 * the ministry or the state says its line has started.
 */
const WITHOUT_181 = new Set(["west-bengal"]);

export const hasWomensLine = (state: string): boolean => !WITHOUT_181.has(state);
