/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The things "What you can do" suggests in a district: what the last two
// weeks of news were about comes first, then the everyday six for a rural or
// a city district. Each one is a topic of news-topics.ts, whose words and
// steps are in page_responsibility.topics (en, hi, kn).
import type { NewsTopicId } from "@/lib/civic/news-topics";

export const RURAL_ACTIONS: readonly NewsTopicId[] = ["water", "waste", "farming", "roads", "elections", "civic"];
export const CITY_ACTIONS: readonly NewsTopicId[] = ["water", "waste", "air", "traffic", "cyber", "civic"];

/** How many news topics may lead the list, and how long the list gets. */
export const NEWS_FIRST = 4;
export const ACTIONS_SHOWN = 6;

export function districtActions(newsTopics: readonly NewsTopicId[], rural: boolean): NewsTopicId[] {
  const usual = rural ? RURAL_ACTIONS : CITY_ACTIONS;
  return [...new Set([...newsTopics.slice(0, NEWS_FIRST), ...usual])].slice(0, ACTIONS_SHOWN);
}
