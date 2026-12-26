/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Which data each page needs, in one list. Two readers:
//   • the server puts these answers into the page (src/lib/page-data.ts), so
//     the published file holds the content, with or without JavaScript;
//   • the hooks and components ask for the same addresses with
//     useQuery(apiQuery(…)) and find the answer already there.
// Something a page asks for that is not listed still works: the browser
// then reads it after the page has opened.
import { apiUrl, type PageQuery } from "./api-client";
import type { DistrictRequest } from "./overview";

/** Modules whose answer depends on the language (stored translations). */
const LOCALIZED = new Set(["news", "exam-news", "leader-news", "responsibility-news"]);

/** /api/data/<module> for a district. */
export function moduleUrl(module: string, state: string, district: string, locale?: string): string {
  return apiUrl(`/api/data/${module}`, { district, state, locale: LOCALIZED.has(module) ? locale : undefined });
}
export const freshnessUrl = (district: string) => apiUrl("/api/data/freshness", { district });
export const datasetDatesUrl = (district: string) => apiUrl("/api/data/dataset-dates", { district });
export const insightUrl = (module: string, district: string, locale: string) => apiUrl("/api/data/insight", { module, district, locale });
export const electionEventsUrl = (state: string) => apiUrl("/api/data/election-events", { state });
/** People whose gift is named on every page of the country (home, prices). */
export const topSupportersUrl = apiUrl("/api/data/contributors", { type: "top-tier", limit: 12 });
/** Every supporter who may be shown (/support, /contributors). */
export const allSupportersUrl = apiUrl("/api/data/contributors", { limit: 500 });
export const supportersByDistrictUrl = apiUrl("/api/data/contributors", { type: "district-rankings" });
export const featuresUrl = "/api/features";
/** Districts that people asked for, with their votes. */
export const districtRequestsUrl = apiUrl("/api/district-request", { all: 1 });
/** The same, for the districts of one state (its English name). */
export function stateRequests(stateName: string): PageQuery<DistrictRequest[]> {
  const state = stateName.toLowerCase();
  return {
    url: districtRequestsUrl,
    part: `state:${state}`,
    pick: (body: { all?: DistrictRequest[] | null }) =>
      rowsWith(body.all?.filter((r) => r.stateName.toLowerCase() === state), ["stateName", "districtName", "requestCount"]),
  };
}
export const stateSupportersUrl = (state: string) => apiUrl("/api/data/contributors", { type: "state-page", state, limit: 60 });
export const citizenTipsUrl = (state: string, district: string) => apiUrl("/api/ai/citizen-tips", { district, state });
export const supportersUrl = (state: string, district: string, limit = 500) => apiUrl("/api/data/contributors", { district, state, limit });
export const tendersUrl = (district: string, part = "", params: Record<string, string | number> = {}) =>
  apiUrl(`/api/tenders/${district}${part && `/${part}`}`, params);

/** A stored story as the news address gives it. */
export interface StoredStory {
  id: string;
  headline: string;
  source: string;
  /** The paper or site, when the feed names it (else `source`). */
  publisher?: string | null;
  url?: string | null;
  publishedAt: string;
  targetModule?: string | null;
  /** True when the story's own words back its district and module tags. */
  related?: boolean;
  /** Language of the headline: the page language once translated, else "en". */
  lang?: string;
}

/** The few stories a topic page lists under "Related news" (src/lib/related-news.ts). */
export function relatedNews(module: string, state: string, district: string, locale: string, limit = 3): PageQuery<StoredStory[]> {
  return {
    url: moduleUrl("news", state, district, locale),
    part: `related:${module}:${limit}`,
    pick: (body: { data?: StoredStory[] | null }) =>
      (body.data ?? [])
        .filter((n) => n.targetModule === module && n.related === true)
        .slice(0, limit)
        .map(({ id, headline, source, publisher, url, publishedAt, lang }) => ({ id, headline, source, publisher, url, publishedAt, lang })),
  };
}

/** The rows of an answer, with only the named fields. */
function rowsWith<T extends object, K extends keyof T>(rows: readonly T[] | null | undefined, keys: readonly K[]): Pick<T, K>[] {
  return (rows ?? []).map((r) => Object.fromEntries(keys.filter((k) => k in r).map((k) => [k, r[k]])) as Pick<T, K>);
}

/** Posts in one kind of office: how many exist and how many are filled. */
export interface StaffingRecord {
  id: string;
  module: string;
  department: string;
  roleName: string;
  sanctionedPosts: number;
  workingStrength: number;
  vacantPosts: number;
  asOfDate: string;
  sourceUrl: string | null;
}

/** The staffing rows that come with the exams answer, for the health, schools and police pages. */
export function staffing(module: string, state: string, district: string): PageQuery<StaffingRecord[]> {
  return {
    url: moduleUrl("exams", state, district),
    part: `staffing:${module}`,
    pick: (body: { data?: { staffing?: StaffingRecord[] | null } | null }) =>
      rowsWith(body.data?.staffing?.filter((r) => r.module === module && r.sanctionedPosts > 0), [
        "id", "module", "department", "roleName", "sanctionedPosts", "workingStrength", "vacantPosts", "asOfDate", "sourceUrl",
      ]),
  };
}

// ── Lists that are read a page at a time ──

export const UPDATE_LOG_PAGE = 100;
export const updateLogUrl = (district: string, filter = "all", module?: string | null, cursor?: string | null) =>
  apiUrl("/api/data/update-log", { district, filter, limit: UPDATE_LOG_PAGE, module, cursor });

/** The first part of the update log, in the shape useInfiniteQuery keeps. */
export function updateLogStart(district: string): PageQuery {
  return { url: updateLogUrl(district), part: "pages", pick: (body: unknown) => ({ pages: [body], pageParams: [null] }) };
}

/** The pages under /tenders. */
export const tenderRulesUrl = (state: string) => `/api/tenders/disclaimer/${state}`;
export const howTendersWorkUrl = "/api/tenders/how-it-works";

/** One tender of the list, with only the fields a row shows. */
export interface TenderRowData {
  id: string;
  title: string;
  authority: { name: string };
  category: { name: string } | null;
  estimatedValueInr: string | null;
  status: string;
  bidSubmissionEnd: string;
  mseReserved: boolean;
  startupExempt: boolean;
  redFlags: { flagType: string }[];
  lastCheckedAt?: string | null;
}
export type TenderRows = { total: number; tenders: TenderRowData[] };

/** Tenders of a district: open for bids (first to close first), or closed. At most 100. */
export function tenderList(district: string, status: "LIVE" | "ARCHIVE" = "LIVE", search = ""): PageQuery<TenderRows> {
  return {
    url: tendersUrl(district, "", { status, search, pageSize: 100, ...(status === "ARCHIVE" ? { sortBy: "published" } : {}) }),
    part: "rows",
    pick: (body: { total?: number; tenders?: TenderRowData[] | null }) => ({
      total: body.total ?? 0,
      tenders: rowsWith(body.tenders, [
        "id", "title", "authority", "category", "estimatedValueInr", "status", "bidSubmissionEnd", "mseReserved", "startupExempt", "redFlags", "lastCheckedAt",
      ]),
    }),
  };
}

export interface PagePlace {
  state: string;
  district: string;
  locale: string;
}

interface TopicData {
  /** /api/data/<module> answers. */
  modules?: string[];
  /** Name of the topic in the analysis table, when the page shows one. */
  insight?: string;
  /** Name of the topic in the news table, when the page lists related news. */
  news?: string;
  more?: (p: PagePlace) => (string | PageQuery)[];
}

// The overview keeps a little of many topics: overviewQueries in src/lib/overview.ts.
const TOPICS: Record<string, TopicData> = {
  // Pages made from checked facts (src/lib/facts): their figures come with the page itself.
  holidays: {},
  scorecard: {},
  income: {},
  "made-here": {},
  groundwater: {},
  "family-health": {},
  "road-safety": {},
  "find-work": {},
  trees: {},
  climate: {},
  places: {},
  quiz: {},
  alerts: { modules: ["alerts"], insight: "alerts", news: "alerts" },
  "citizen-corner": { news: "citizen-corner", more: (p) => [citizenTipsUrl(p.state, p.district)] },
  contributors: { more: (p) => [supportersUrl(p.state, p.district)] },
  courts: { modules: ["court-pendency"], insight: "courts" },
  crops: { modules: ["crops"], news: "crops" },
  "data-sources": { more: (p) => [datasetDatesUrl(p.district)] },
  elections: { modules: ["elections"], insight: "elections", news: "elections", more: (p) => [electionEventsUrl(p.state)] },
  exams: { modules: ["exams", "exam-news"], news: "exams" },
  "famous-personalities": { modules: ["famous-personalities"], insight: "famous-personalities", news: "famous-personalities" },
  farm: { modules: ["soil"], news: "farm" },
  "file-rti": { modules: ["rti"], news: "file-rti" },
  finance: { modules: ["budget", "revenue"], insight: "budget", news: "budget" },
  "gram-panchayat": { modules: ["panchayats", "overview"], insight: "gram-panchayat" },
  health: { modules: ["offices"], news: "health", more: (p) => [staffing("health", p.state, p.district)] },
  housing: { modules: ["housing", "schemes"], news: "housing" },
  industries: { modules: ["factories", "local-industries"], insight: "industries" },
  infrastructure: { modules: ["infrastructure", "overview"], insight: "infrastructure", news: "infrastructure" },
  jjm: { modules: ["jjm", "taluks"], insight: "jjm", news: "jjm" },
  leadership: { modules: ["leaders"], insight: "leaders", news: "leaders", more: (p) => [electionEventsUrl(p.state)] },
  map: { modules: ["overview"] },
  news: { modules: ["news"], insight: "news" },
  offices: { modules: ["offices", "services"], news: "offices" },
  police: { modules: ["police"], insight: "police", news: "police", more: (p) => [staffing("police", p.state, p.district)] },
  population: { modules: ["population/profile", "population"], insight: "population", news: "population" },
  power: { modules: ["power"], insight: "power", news: "power" },
  responsibility: { modules: ["responsibility", "responsibility-news"], news: "responsibility" },
  rti: { modules: ["rti"], news: "rti" },
  schemes: { modules: ["schemes"], news: "schemes" },
  schools: { modules: ["schools"], news: "schools", more: (p) => [staffing("schools", p.state, p.district)] },
  services: { modules: ["services"], news: "services" },
  taluk: { modules: ["taluks", "police"] },
  tenders: { more: (p) => [tendersUrl(p.district, "access"), tenderList(p.district), tenderList(p.district, "ARCHIVE")] },
  transport: { modules: ["transport"], insight: "transport", news: "transport" },
  "update-log": { more: (p) => [updateLogStart(p.district)] },
  water: { modules: ["water", "dam-history"], insight: "water", news: "water" },
  weather: { modules: ["weather", "rainfall", "forecast"], insight: "weather", news: "weather" },
};

/** What every district page shows around the topic: the tabs, the age line, "How we know this". */
export function districtQueries({ state, district }: PagePlace): PageQuery[] {
  return [{ url: freshnessUrl(district) }, { url: moduleUrl("verification", state, district) }];
}

/** What a topic page itself shows. */
export function topicQueries(topic: string, p: PagePlace): PageQuery[] {
  const t = TOPICS[topic];
  if (!t) throw new Error(`no data list for the page "${topic}"`);
  const out: (string | PageQuery)[] = (t.modules ?? []).map((m) => moduleUrl(m, p.state, p.district, p.locale));
  if (t.insight) out.push(insightUrl(t.insight, p.district, p.locale));
  if (t.news) out.push(relatedNews(t.news, p.state, p.district, p.locale));
  out.push(...(t.more?.(p) ?? []));
  return out.map((q) => (typeof q === "string" ? { url: q } : (q as PageQuery)));
}

export const TOPIC_PAGES = Object.keys(TOPICS);
