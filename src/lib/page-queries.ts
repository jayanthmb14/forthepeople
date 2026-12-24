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
import { realProjects, type ProjectLike } from "./civic/project-facts";
import type { DistrictRequest } from "./overview";
import { isExamDateTrusted, type ExamLike } from "./next-exam";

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
export function relatedNews(module: string, state: string, district: string, locale: string, limit = 5): PageQuery<StoredStory[]> {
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

// ── The overview shows a little of many topics, so it keeps only that little ──

/** The newest stories, for the headline list. */
export function headlines(state: string, district: string, locale: string): PageQuery<StoredStory[]> {
  return {
    url: moduleUrl("news", state, district, locale),
    part: "headlines",
    pick: (body: { data?: StoredStory[] | null }) =>
      rowsWith(body.data?.slice(0, 6), ["id", "headline", "source", "publisher", "url", "publishedAt", "lang"]),
  };
}

export type LeaderName = { id: string; name: string; role: string; party?: string | null; constituency?: string | null };

export function leaderNames(state: string, district: string): PageQuery<LeaderName[]> {
  return {
    url: moduleUrl("leaders", state, district),
    part: "names",
    pick: (body: { data?: LeaderName[] | null }) => rowsWith(body.data, ["id", "name", "role", "party", "constituency"]),
  };
}

export type ProjectName = Pick<ProjectLike, "status" | "progressPct" | "lastNewsAt" | "lastVerifiedAt"> & { id: string; name: string };

/** The projects the Projects page counts (duplicates and visits removed), names and stages only. */
export function projectNames(state: string, district: string): PageQuery<ProjectName[]> {
  return {
    url: moduleUrl("infrastructure", state, district),
    part: "names",
    pick: (body: { data?: (ProjectLike & ProjectName)[] | null }) =>
      rowsWith(realProjects(body.data ?? []), ["id", "name", "status", "progressPct", "lastNewsAt", "lastVerifiedAt"]),
  };
}

type ExamDate = Pick<ExamLike, "title" | "level" | "examDate" | "endDate" | "status" | "needsVerification" | "notificationUrl" | "lastVerifiedAt" | "sourceUrls">;
export type ExamDates = { districtExams: ExamDate[]; stateExams: ExamDate[] };

/** The exam dates that may be shown as fact (src/lib/next-exam.ts). */
export function examDates(state: string, district: string): PageQuery<ExamDates> {
  const slim = (rows?: ExamDate[]) =>
    rowsWith((rows ?? []).filter((e) => isExamDateTrusted(e) && (e.examDate || e.endDate) && e.level !== "national"), [
      "title", "level", "examDate", "endDate", "status", "needsVerification", "notificationUrl", "lastVerifiedAt", "sourceUrls",
    ]);
  return {
    url: moduleUrl("exams", state, district),
    part: "dates",
    pick: (body: { data?: { districtExams?: ExamDate[]; stateExams?: ExamDate[] } | null }) => ({
      districtExams: slim(body.data?.districtExams),
      stateExams: slim(body.data?.stateExams),
    }),
  };
}

export type CropPriceNow = { commodity: string; market: string; modalPrice: number; date: string };

export function newestCropPrice(state: string, district: string): PageQuery<CropPriceNow | null> {
  return {
    url: moduleUrl("crops", state, district),
    part: "newest",
    pick: (body: { data?: CropPriceNow[] | null }) => rowsWith(body.data?.slice(0, 1), ["commodity", "market", "modalPrice", "date"])[0] ?? null,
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

const TOPICS: Record<string, TopicData> = {
  overview: {
    modules: ["glance", "alerts", "budget", "population/profile", "forecast"],
    insight: "overview",
    more: (p) => [
      headlines(p.state, p.district, p.locale),
      leaderNames(p.state, p.district),
      projectNames(p.state, p.district),
      examDates(p.state, p.district),
      newestCropPrice(p.state, p.district),
      electionEventsUrl(p.state),
      tendersUrl(p.district, "stats"),
      supportersUrl(p.state, p.district, 120),
    ],
  },
  alerts: { modules: ["alerts"], insight: "alerts", news: "alerts" },
  "citizen-corner": { news: "citizen-corner", more: (p) => [citizenTipsUrl(p.state, p.district)] },
  contributors: { more: (p) => [supportersUrl(p.state, p.district)] },
  courts: { modules: ["court-pendency"], insight: "courts" },
  crops: { modules: ["crops"], insight: "crops", news: "crops" },
  "data-sources": { more: (p) => [datasetDatesUrl(p.district)] },
  elections: { modules: ["elections"], insight: "elections", news: "elections", more: (p) => [electionEventsUrl(p.state)] },
  exams: { modules: ["exams", "exam-news"], insight: "exams", news: "exams" },
  "famous-personalities": { modules: ["famous-personalities"], insight: "famous-personalities", news: "famous-personalities" },
  farm: { modules: ["soil"], insight: "farm", news: "farm" },
  "file-rti": { modules: ["rti"] },
  finance: { modules: ["budget", "revenue"], insight: "budget", news: "budget" },
  "gram-panchayat": { modules: ["panchayats", "overview"], insight: "gram-panchayat" },
  health: { modules: ["offices"], insight: "health", news: "health" },
  housing: { modules: ["housing", "schemes"], insight: "housing", news: "housing" },
  industries: { modules: ["factories", "local-industries"], insight: "industries" },
  infrastructure: { modules: ["infrastructure", "overview"], insight: "infrastructure", news: "infrastructure" },
  jjm: { modules: ["jjm", "taluks"], insight: "jjm" },
  leadership: { modules: ["leaders"], insight: "leaders", news: "leaders", more: (p) => [electionEventsUrl(p.state)] },
  map: { modules: ["taluks", "overview"] },
  news: { modules: ["news"], insight: "news" },
  offices: { modules: ["offices", "services"], insight: "offices", news: "offices" },
  police: { modules: ["police"], insight: "police", news: "police" },
  population: { modules: ["population/profile", "population"], insight: "population", news: "population" },
  power: { modules: ["power"], insight: "power" },
  responsibility: { modules: ["responsibility", "responsibility-news"] },
  rti: { modules: ["rti"], insight: "rti" },
  schemes: { modules: ["schemes"], insight: "schemes", news: "schemes" },
  schools: { modules: ["schools"], insight: "schools" },
  services: { modules: ["services"], news: "services" },
  taluk: { modules: ["taluks", "police"] },
  tenders: { more: (p) => [tendersUrl(p.district, "access"), tenderList(p.district)] },
  transport: { modules: ["transport"], insight: "transport" },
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
