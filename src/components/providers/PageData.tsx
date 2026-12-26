/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// PageData — the page's own data, in the page. Wrap a page (usually in its
// layout.tsx) and every useQuery(apiQuery(…)) below it has its answer in the
// first render, so the published file holds the real content instead of
// "Loading…". What each topic needs is listed in src/lib/page-queries.ts.
import type { PageQuery } from "@/lib/api-client";
import { getDistrict } from "@/lib/constants/districts";
import { loadPageData } from "@/lib/page-data";
import { topicQueries } from "@/lib/page-queries";
import SeedQueries from "./SeedQueries";

export default async function PageData({ queries, children }: { queries: readonly PageQuery[]; children: React.ReactNode }) {
  const entries = await loadPageData(queries);
  // eslint-disable-next-line react-hooks/purity -- the page carries the moment it was drawn (useClientNow)
  const drawnAt = Date.now();
  return <SeedQueries entries={entries} drawnAt={drawnAt}>{children}</SeedQueries>;
}

/** The same for a topic of a district; draws the page alone where the district is not live. */
export async function TopicPageData({
  topic,
  params,
  children,
}: {
  topic: string;
  params: Promise<{ locale: string; state: string; district: string }>;
  children: React.ReactNode;
}) {
  const place = await params;
  if (!getDistrict(place.state, place.district)?.active) return children;
  return <PageData queries={topicQueries(topic, place)}>{children}</PageData>;
}
