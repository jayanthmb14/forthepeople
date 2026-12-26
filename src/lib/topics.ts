/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Which topics of a district have something to show, by group. Pure, so the
// tabs, "All topics", the overview and search all give the same answer
// (tests/topics.test.ts).

import { getGroupedModules, type ModuleGroupKey, type SidebarModule } from "@/lib/constants/sidebar-modules";
import { topicHasContent, type DatasetFreshness } from "@/lib/freshness";

export interface TopicGroup {
  key: ModuleGroupKey;
  topics: SidebarModule[];
}

export interface DistrictTopics {
  /** The groups with at least one topic to show, in tab order. */
  groups: TopicGroup[];
  /** Topics with nothing to show for this district, in the same order. */
  missing: SidebarModule[];
}

export function districtTopics(datasets: readonly Pick<DatasetFreshness, "module" | "status">[]): DistrictTopics {
  const missing: SidebarModule[] = [];
  const groups = getGroupedModules().map((g) => ({
    key: g.key,
    topics: g.modules.filter((m) => {
      if (topicHasContent(m.slug, datasets)) return true;
      missing.push(m);
      return false;
    }),
  }));
  return { groups: groups.filter((g) => g.topics.length > 0), missing };
}

/** The topics of the open group for the row under the tabs, with the page you
 *  are on even when it has nothing to show yet: the row always says where you are. */
export function rowTopics(listed: readonly { slug: string }[], current: string | null | undefined): readonly { slug: string }[] {
  return current && listed.length > 0 && !listed.some((m) => m.slug === current) ? [...listed, { slug: current }] : listed;
}

/** A topic's address; the overview is the district page itself. */
export function topicHref(districtBase: string, slug: string): string {
  return slug === "overview" ? districtBase : `${districtBase}/${slug}`;
}
