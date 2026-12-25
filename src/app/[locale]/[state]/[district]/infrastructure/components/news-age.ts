/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 *
 * How old the project list is: the date in the page header.
 */

import type { InfraProject } from "@/hooks/useRealtimeData";
import { lastUpdateAt } from "@/lib/civic/project-facts";
import { MODULE_FRESHNESS } from "@/lib/constants/sidebar-modules";

/** The same limit as in "How we know this": two months without news is late. */
export const NEWS_MAX_DAYS = (MODULE_FRESHNESS.infrastructure.maxAgeHours ?? 60 * 24) / 24;

/** The newest update across a list of projects, as an ISO string (or null). */
export function newestUpdate(projects: InfraProject[]): string | null {
  let best: number | null = null;
  for (const p of projects) {
    const t = lastUpdateAt(p);
    if (t !== null && (best === null || t > best)) best = t;
  }
  return best === null ? null : new Date(best).toISOString();
}
