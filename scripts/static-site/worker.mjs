/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The small Cloudflare Worker beside the static files. Cloudflare answers any
 * request that matches a file by itself, free and without limit; only what is
 * left reaches this code: old links, unknown pages, direct API calls, forms
 * and donations.
 */
import { answer, dataFile, needsAnswer } from "./data-files.mjs";

/** Old module addresses → today's (same list as next.config.ts redirects). */
const RENAMED = {
  budget: "finance",
  famous: "famous-personalities",
  citizen: "citizen-corner",
  panchayat: "gram-panchayat",
  "farm-advisory": "farm",
  overview: "",
};
/** Invented areas that had a page until Dec 2026 → the district's map (same list as FORMER_TALUKS in src/lib/constants/districts.ts). */
export const FORMER_TALUKS = {
  "delhi/new-delhi": ["connaught-place", "chanakyapuri", "lodhi-road"],
  "maharashtra/mumbai": ["south-mumbai", "western-suburbs", "eastern-suburbs", "navi-mumbai-zone", "north-mumbai"],
  "tamil-nadu/chennai": ["chennai-north", "chennai-south", "chennai-central", "chennai-west"],
  "west-bengal/kolkata": ["kolkata-north", "kolkata-south", "kolkata-central", "kolkata-east"],
};
const LIVE_LOCALES = ["en", "hi", "kn"];
/** Languages in the registry that are not switched on (src/i18n/languages.ts); checked by tests/static-site.test.ts. */
export const PLANNED = "ta te mr bn gu ml pa or as ur mai sa ne kok sd doi ks mni brx sat".split(" ");

/** Where an address with no file of its own should go; null = really not found. */
export function redirectFor(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  if (!parts.length) return { to: "/en", status: 307 };
  const [locale, state, district, module, ...rest] = parts;
  if (PLANNED.includes(locale)) return { to: "/en", status: 307 };
  if (!LIVE_LOCALES.includes(locale)) {
    // "/about" → "/en/about", as before. Files and Next's own paths are not pages.
    return /\.[a-z0-9]+$/i.test(pathname) || locale === "_next" || locale === "api" ? null : { to: `/en/${parts.join("/")}`, status: 307 };
  }
  if (state === "india-detail") return { to: `/${locale}/india`, status: 308 };
  if (district && module !== undefined && state !== "india") {
    const home = `/${locale}/${state}/${district}`;
    if (!rest.length && module in RENAMED) return { to: RENAMED[module] ? `${home}/${RENAMED[module]}` : home, status: 308 };
    if (FORMER_TALUKS[`${state}/${district}`]?.includes(module)) return { to: `${home}/map`, status: 308 };
    return { to: home, status: 307, onlyIfPage: true };
  }
  return null;
}

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers } });

const asset = (env, url, pathname) => env.ASSETS.fetch(new Request(new URL(pathname, url)));

async function health(env, url) {
  const res = await asset(env, url, "/_data/build.json");
  if (!res.ok) return json({ status: "error" }, 503);
  const { builtAt } = await res.json();
  const ageHours = Math.round((Date.now() - Date.parse(builtAt)) / 36e5);
  return json({ status: ageHours > 24 ? "stale" : "ok", builtAt, ageHours });
}

async function storedData(env, url) {
  const file = dataFile(url.pathname, url.search);
  const res = file && (await asset(env, url, file));
  if (!res?.ok) return json({ error: "Not found" }, 404);
  const headers = { "Cache-Control": "public, max-age=60", "Access-Control-Allow-Origin": "*" };
  if (!needsAnswer(url.pathname)) return new Response(res.body, { headers: { "Content-Type": "application/json", ...headers } });
  return json(answer(url.pathname, url.search, await res.json(), Date.now()), 200, headers);
}

async function notFound(env, url) {
  const res = await asset(env, url, "/404");
  const page = new Response(res.body, res);
  page.headers.set("Cache-Control", "no-store");
  return new Response(page.body, { status: 404, headers: page.headers });
}

/** `api(request, env, ctx)` answers forms and donations; null when the path is not one of its own. */
export function createWorker(api) {
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      if (url.pathname.startsWith("/api/")) {
        if (request.method === "GET" || request.method === "HEAD") {
          if (url.pathname === "/api/health") return health(env, url);
          return storedData(env, url);
        }
        return (await api?.(request, env, ctx)) ?? json({ error: "Not found" }, 404);
      }
      if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method not allowed" }, 405);
      const go = redirectFor(url.pathname);
      if (go && (!go.onlyIfPage || (await asset(env, url, go.to)).ok)) {
        return new Response(null, { status: go.status, headers: { Location: go.to + (go.to === "/en" ? "" : url.search) } });
      }
      return notFound(env, url);
    },
  };
}
