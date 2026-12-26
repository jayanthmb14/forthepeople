/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Everyone who supports the site, in the order the support page promises:
// the Founding Builder first, then supporters of all India, then monthly
// supporters, then one-time gifts. Within a group the API's order stays.
import { isFoundingBuilder, placementLevel, type PlacedSupporter } from "./placement";

export function groupSupporters<T extends PlacedSupporter>(monthly: T[], once: T[]): { india: T[]; monthly: T[]; once: T[] } {
  const isIndia = (s: T) => placementLevel(s) === "india";
  const india = [...monthly, ...once].filter(isIndia);
  return {
    india: [...india.filter(isFoundingBuilder), ...india.filter((s) => !isFoundingBuilder(s))],
    monthly: monthly.filter((s) => !isIndia(s)),
    once: once.filter((s) => !isIndia(s)),
  };
}
