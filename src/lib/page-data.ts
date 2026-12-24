/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The server side of src/lib/page-queries.ts: reads the answers a page needs
// by calling our own read-only route handlers in this process, without a
// network request, so a page and the data file behind it can never disagree.
// Used by PageData (src/components/providers/PageData.tsx). Server only.
import { NextRequest } from "next/server";
import { apiKey, type PageQuery } from "./api-client";

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Route = [pattern: RegExp, names: string[], load: () => Promise<{ GET: unknown }>];

// First match wins, so the general patterns come last.
const ROUTES: Route[] = [
  [/^\/api\/data\/freshness$/, [], () => import("@/app/api/data/freshness/route")],
  [/^\/api\/data\/verification$/, [], () => import("@/app/api/data/verification/route")],
  [/^\/api\/data\/glance$/, [], () => import("@/app/api/data/glance/route")],
  [/^\/api\/data\/forecast$/, [], () => import("@/app/api/data/forecast/route")],
  [/^\/api\/data\/insight$/, [], () => import("@/app/api/data/insight/route")],
  [/^\/api\/data\/dataset-dates$/, [], () => import("@/app/api/data/dataset-dates/route")],
  [/^\/api\/data\/court-pendency$/, [], () => import("@/app/api/data/court-pendency/route")],
  [/^\/api\/data\/dam-history$/, [], () => import("@/app/api/data/dam-history/route")],
  [/^\/api\/data\/election-events$/, [], () => import("@/app/api/data/election-events/route")],
  [/^\/api\/data\/exams$/, [], () => import("@/app/api/data/exams/route")],
  [/^\/api\/data\/exam-news$/, [], () => import("@/app/api/data/exam-news/route")],
  [/^\/api\/data\/responsibility$/, [], () => import("@/app/api/data/responsibility/route")],
  [/^\/api\/data\/responsibility-news$/, [], () => import("@/app/api/data/responsibility-news/route")],
  [/^\/api\/data\/scheme-coverage$/, [], () => import("@/app/api/data/scheme-coverage/route")],
  [/^\/api\/data\/population\/profile$/, [], () => import("@/app/api/data/population/profile/route")],
  [/^\/api\/data\/contributors$/, [], () => import("@/app/api/data/contributors/route")],
  [/^\/api\/data\/update-log$/, [], () => import("@/app/api/data/update-log/route")],
  [/^\/api\/features$/, [], () => import("@/app/api/features/route")],
  [/^\/api\/district-request$/, [], () => import("@/app/api/district-request/route")],
  [/^\/api\/ai\/citizen-tips$/, [], () => import("@/app/api/ai/citizen-tips/route")],
  [/^\/api\/tenders\/how-it-works$/, [], () => import("@/app/api/tenders/how-it-works/route")],
  [/^\/api\/tenders\/live-districts$/, [], () => import("@/app/api/tenders/live-districts/route")],
  [/^\/api\/tenders\/disclaimer\/([a-z0-9-]+)$/, ["state"], () => import("@/app/api/tenders/disclaimer/[state]/route")],
  [/^\/api\/tenders\/([a-z0-9-]+)\/access$/, ["district"], () => import("@/app/api/tenders/[district]/access/route")],
  [/^\/api\/tenders\/([a-z0-9-]+)\/stats$/, ["district"], () => import("@/app/api/tenders/[district]/stats/route")],
  [/^\/api\/tenders\/([a-z0-9-]+)\/transparency$/, ["district"], () => import("@/app/api/tenders/[district]/transparency/route")],
  [/^\/api\/tenders\/([a-z0-9-]+)\/([\w-]+)$/, ["district", "tenderId"], () => import("@/app/api/tenders/[district]/[tenderId]/route")],
  [/^\/api\/tenders\/([a-z0-9-]+)$/, ["district"], () => import("@/app/api/tenders/[district]/route")],
  [/^\/api\/data\/([a-z-]+)$/, ["module"], () => import("@/app/api/data/[module]/route")],
];

/** The route that answers an address, with its path parameters; null when none does. */
export function routeFor(url: string): { load: Route[2]; params: Record<string, string> } | null {
  const { pathname } = new URL(url, "http://page");
  for (const [pattern, names, load] of ROUTES) {
    const m = pattern.exec(pathname);
    if (m) return { load, params: Object.fromEntries(names.map((n, i) => [n, m[i + 1]])) };
  }
  return null;
}

async function read(url: string): Promise<unknown> {
  const route = routeFor(url);
  if (!route) throw new Error(`no route answers ${url}`);
  const { GET } = await route.load();
  const res = await (GET as Handler)(new NextRequest(new URL(url, "http://page")), { params: Promise.resolve(route.params) });
  // Undefined = nothing to put in the page; the browser asks again and shows the outcome.
  return res.ok ? res.json() : undefined;
}

// The same district facts are on 36 topic pages in three languages. While a
// page set is being built they are read once and kept for ten minutes.
const KEEP_MS = 10 * 60_000;
const KEEP_MAX = 300;
const kept = new Map<string, { at: number; body: Promise<unknown> }>();

function readOnce(url: string): Promise<unknown> {
  if (process.env.NODE_ENV !== "production") return read(url);
  const hit = kept.get(url);
  if (hit && Date.now() - hit.at < KEEP_MS) return hit.body;
  const body = read(url);
  kept.set(url, { at: Date.now(), body });
  body.catch(() => kept.delete(url));
  if (kept.size > KEEP_MAX) kept.delete(kept.keys().next().value as string);
  return body;
}

export type SeedEntry = [key: readonly unknown[], data: unknown];

/** The answers for these queries, ready to put in the page. One that fails is left out. */
export async function loadPageData(queries: readonly PageQuery[]): Promise<SeedEntry[]> {
  const rows = await Promise.all(
    queries.map(async (q): Promise<SeedEntry | null> => {
      try {
        const body = await readOnce(q.url);
        return body === undefined ? null : [apiKey(q), q.pick ? q.pick(body as never) : body];
      } catch (err) {
        console.error(`[page-data] ${q.url}:`, err instanceof Error ? err.message : err);
        return null;
      }
    }),
  );
  return rows.filter((r) => r !== null);
}
