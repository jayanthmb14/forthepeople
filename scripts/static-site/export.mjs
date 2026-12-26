/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Saves the whole public site as files, from a running production build:
 *
 *   npm run build
 *   node scripts/static-site/export.mjs            (starts the servers itself)
 *
 * Output: static-site/ (HTML pages, JSON for every read-only API call the
 * pages make, Next's own files). Cloudflare serves it for free; see
 * docs/RUNBOOKS/STATIC-SITE.md.
 *
 * It fails, and nothing should be deployed, when a page or data file that must
 * exist does not answer 200, or the site gets too big for the free plan.
 */
import { spawn } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { INDIA_STATES } from "../../src/lib/constants/districts.ts";
import { dataFile, pageFile, pageScript, saysFailed } from "./data-files.mjs";
import { districtPages, sitePages } from "./routes.mjs";

const OUT = path.resolve(process.env.STATIC_OUT ?? "static-site");
const SERVERS = Number(process.env.STATIC_SERVERS ?? 4);
const PER_SERVER = 8;
const MAX_FILES = 18_000; // Workers free plan allows 20,000 per version
const SITE = "https://forthepeople.in";
const LOCALES = ["en", "hi", "kn"];
const UPDATE_LOG_ROWS = 500;
const HEAD = `<script>${pageScript()}</script>`;

const base = (i) => `http://localhost:${3101 + (i % SERVERS)}`;
const started = Date.now();
const failures = [];
const missing = [];
let turn = 0;

async function get(url, { tries = 3, at, headers } = {}) {
  for (let n = 1; ; n++) {
    try {
      const res = await fetch((at ?? base(turn++)) + url, { redirect: "manual", headers, signal: AbortSignal.timeout(60_000) });
      if (res.status < 500 || n === tries) return res;
    } catch (err) {
      if (n === tries) throw err;
    }
    await new Promise((r) => setTimeout(r, 1500 * n));
  }
}

async function save(file, body) {
  const to = path.join(OUT, file);
  await mkdir(path.dirname(to), { recursive: true });
  await writeFile(to, body);
}

/** Runs jobs in parallel; a job may add more jobs. */
async function drain(queue) {
  let active = 0;
  await new Promise((resolve) => {
    const next = () => {
      while (active < SERVERS * PER_SERVER && queue.length) {
        const job = queue.shift();
        active++;
        job()
          .catch((err) => failures.push(String(err?.message ?? err)))
          .finally(() => {
            active--;
            next();
          });
      }
      if (!active && !queue.length) resolve();
    };
    next();
  });
}

// ── Data files ──────────────────────────────────────────────
const queue = [];
const savedData = new Set();

function data(url, { required = true, load, after } = {}) {
  const u = new URL(url, "http://x");
  const file = dataFile(u.pathname, u.search);
  if (!file) throw new Error(`no data file for ${url}`);
  if (savedData.has(file)) return;
  savedData.add(file);
  queue.push(async () => {
    let body;
    if (load) body = await load();
    else {
      const res = await get(url);
      if (!res.ok) {
        (required ? failures : missing).push(`${res.status} ${url}`);
        return;
      }
      body = await res.json();
      if (saysFailed(body)) {
        (required ? failures : missing).push(`failed answer ${url}`);
        return;
      }
    }
    await save(file, JSON.stringify(body));
    after?.(body);
  });
}

async function json(url) {
  const res = await get(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const body = await res.json();
  if (saysFailed(body)) throw new Error(`failed answer ${url}`);
  return body;
}

/** Every row of a paged tender list. */
async function allTenders(slug) {
  const rows = [];
  let last;
  for (const status of ["LIVE", "ARCHIVE", "AWARDED"]) {
    for (let page = 1; ; page++) {
      last = await json(`/api/tenders/${slug}?status=${status}&page=${page}&pageSize=100`);
      rows.push(...last.tenders);
      if (page * 100 >= last.total) break;
    }
  }
  const unique = [...new Map(rows.map((t) => [t.id, t])).values()];
  unique.sort((a, b) => Date.parse(a.bidSubmissionEnd) - Date.parse(b.bidSubmissionEnd));
  return { ...last, tenders: unique, total: unique.length, page: 1, pageSize: unique.length };
}

/** The newest rows of a district's update log. */
async function updateLog(slug) {
  const rows = [];
  let last;
  let cursor = "";
  do {
    last = await json(`/api/data/update-log?district=${slug}&filter=all&limit=100${cursor && `&cursor=${cursor}`}`);
    rows.push(...last.data);
    cursor = last.nextCursor;
  } while (cursor && rows.length < UPDATE_LOG_ROWS);
  return { ...last, data: rows, nextCursor: null };
}

const MODULES = (
  "overview leaders budget revenue crops weather rainfall soil water infrastructure schemes news police rti courts elections " +
  "panchayats schools jjm housing power transport factories local-industries services alerts offices population taluks " +
  "famous-personalities court-pendency dam-history exams exam-news population/profile verification"
).split(" ");
const LOCALIZED = new Set(["news", "exam-news"]);
const INSIGHTS = (
  "overview budget courts crops elections exams famous-personalities health housing industries infrastructure jjm leaders " +
  "news offices police schemes schools water weather population power transport farm rti alerts citizen-corner services tenders gram-panchayat"
).split(" ");

function districtData(state, district) {
  const q = `district=${district}&state=${state}`;
  const byLocale = (url, opts) => LOCALES.forEach((l) => data(`${url}&locale=${l}`, opts));
  for (const m of MODULES) {
    const after = m === "leaders" ? (b) => b.data.forEach((x) => byLocale(`/api/data/leader-news?${q}&id=${x.id}`, { required: false })) : undefined;
    if (LOCALIZED.has(m)) byLocale(`/api/data/${m}?${q}`);
    else data(`/api/data/${m}?${q}`, { after });
  }
  for (const m of ["freshness", "dataset-dates"]) data(`/api/data/${m}?district=${district}`);
  data(`/api/data/glance?${q}`);
  data(`/api/data/forecast?${q}`, { required: false });
  data(`/api/data/responsibility?${q}`);
  byLocale(`/api/data/responsibility-news?${q}`);
  INSIGHTS.forEach((m) => byLocale(`/api/data/insight?module=${m}&district=${district}`, { required: false }));
  data(`/api/ai/citizen-tips?${q}`, { required: false });
  data(`/api/data/update-log?district=${district}`, { load: () => updateLog(district) });
  for (const t of ["access", "stats", "transparency"]) data(`/api/tenders/${district}/${t}`);
}

function siteData() {
  for (const url of [
    "/api/data/prices", "/api/features", "/api/payment/contributors", "/api/site-announcement",
    "/api/tenders/how-it-works", "/api/district-request?all=1", "/api/data/contributors?limit=500",
    "/api/data/contributors?type=district-rankings", "/api/data/contributors?type=leaderboard&limit=100",
    "/api/data/contributors?type=top-tier&limit=100",
  ]) data(url);
}


// ── Pages ───────────────────────────────────────────────────
const savedPages = new Set();
const redirected = [];
const live = new Set(); // "karnataka/mandya"
/** Pages under a district that is not live only repeat its preview, so the Worker sends them there. */
const underLockedDistrict = (p) => {
  const [, , state, district, rest] = p.split("/");
  return Boolean(rest) && state !== "india" && !live.has(`${state}/${district}`);
};

function page(url, { required = true } = {}) {
  const p = url.replace(/[?#].*$/, "").replace(/\/$/, "");
  if (!/^\/(en|hi|kn)(\/|$)/.test(p) || /\/admin(\/|$)/.test(p) || savedPages.has(p) || underLockedDistrict(p)) return;
  savedPages.add(p);
  queue.push(async () => {
    const at = base(turn++); // one server, so the page and its content file are the same drawing
    const res = await get(p, { at });
    if (res.status >= 300 && res.status < 400) {
      redirected.push(p);
      const to = new URL(res.headers.get("location"), base(0));
      page(to.pathname);
      return;
    }
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok) {
      (required ? failures : missing).push(`${res.status} ${p}`);
      return;
    }
    if (!type.includes("text/html")) return save(p.slice(1), Buffer.from(await res.arrayBuffer()));
    const html = await res.text();
    await saveHtml(`${p.slice(1)}.html`, html);
    await saveContent(p, at);
    for (const [, href] of html.matchAll(/href="(\/(?:en|hi|kn)(?:\/[^"]*)?)"/g)) page(href.replace(/&amp;/g, "&"), { required: false });
  });
}

/**
 * The page's content for in-place page changes (/_rsc/…, see pageScript).
 * Next first answers with the address that carries its cache-busting mark.
 */
async function saveContent(p, at) {
  const headers = { RSC: "1" };
  let res = await get(p, { at, headers });
  const to = res.status === 307 && new URL(res.headers.get("location"), at);
  if (to && to.pathname === p) res = await get(to.pathname + to.search, { at, headers });
  if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("text/x-component")) throw new Error(`no content file for ${p}: ${res.status}`);
  const body = await res.text();
  if (/localhost:31\d\d/.test(body)) throw new Error(`local address inside the content of ${p}`);
  await save(pageFile(p).slice(1), body);
}

async function saveHtml(file, html) {
  if (!html.includes("</html>")) throw new Error(`incomplete page ${file}`);
  if (/localhost:31\d\d/.test(html)) throw new Error(`local address inside ${file}`);
  await save(file, html.replace("<head>", () => `<head>${HEAD}`));
}

/** The live server's own security headers, as Cloudflare's _headers file. */
function headersFile(headers) {
  const KEEP =
    "x-dns-prefetch-control strict-transport-security x-content-type-options x-frame-options referrer-policy permissions-policy " +
    "content-security-policy content-security-policy-report-only x-powered-by x-creator x-project-id x-license";
  const lines = KEEP.split(" ").filter((h) => headers.get(h)).map((h) => `  ${h}: ${headers.get(h)}`);
  for (const must of ["strict-transport-security", "x-frame-options", "x-content-type-options", "content-security-policy"]) {
    if (!headers.get(must)) throw new Error(`the server did not send ${must}`);
  }
  const tooLong = lines.find((l) => l.length > 2000);
  if (tooLong) throw new Error(`header too long for _headers: ${tooLong.slice(0, 60)}`);
  return `/*
${lines.join("\n")}

/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/geo/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800

/_data/*
  Cache-Control: public, max-age=60, stale-while-revalidate=600
  X-Robots-Tag: noindex

/_rsc/*
  Content-Type: text/x-component
  Cache-Control: public, max-age=60, stale-while-revalidate=600
  X-Robots-Tag: noindex
`;
}

// ── Run ─────────────────────────────────────────────────────
async function main() {
  const children = process.env.STATIC_USE_RUNNING
    ? []
    : Array.from({ length: SERVERS }, (_, i) =>
        spawn("node", ["--max-old-space-size=4096", "node_modules/next/dist/bin/next", "start", "-p", String(3101 + i)], {
          env: { ...process.env, NODE_ENV: "production" },
          stdio: ["ignore", "ignore", "inherit"],
        }),
      );
  try {
    for (let i = 0; i < SERVERS; i++) {
      for (let n = 0; ; n++) {
        const up = await fetch(`${base(i)}/robots.txt`).then((r) => r.ok, () => false);
        if (up) break;
        if (n > 60) throw new Error(`server ${i} did not start`);
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    await rm(OUT, { recursive: true, force: true });
    await mkdir(OUT, { recursive: true });
    await cp("public", OUT, { recursive: true });
    await cp(".next/static", path.join(OUT, "_next/static"), { recursive: true });

    const sitemap = await (await get("/sitemap.xml")).text();
    if (!sitemap.includes(`<loc>${SITE}/`)) {
      throw new Error(`the build is for another address: build again with NEXT_PUBLIC_SITE_URL=${SITE}`);
    }
    await save("sitemap.xml", sitemap);
    for (const f of ["robots.txt", "manifest.webmanifest"]) await save(f, await (await get(`/${f}`)).text());
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, ""));
    // The one picture every shared link shows (src/lib/share-preview.ts).
    const picture = await get("/share-image.png");
    if (!picture.ok) throw new Error(`share image: ${picture.status}`);
    await save("share-image.png", Buffer.from(await picture.arrayBuffer()));
    const districts = [...new Set(urls.map((u) => u.match(/^\/en\/([a-z-]+\/[a-z-]+)\/crops$/)?.[1]).filter(Boolean))];
    if (districts.length < 10) throw new Error(`only ${districts.length} live districts in the sitemap`);

    districts.forEach((d) => live.add(d));

    LOCALES.forEach((l) => page(`/${l}`));
    urls.forEach((u) => page(u));
    // Every page with a fixed name, also the ones no page links to today.
    for (const l of LOCALES) {
      sitePages().forEach((p) => page(`/${l}/${p}`));
      districts.forEach((d) => districtPages().forEach((p) => page(`/${l}/${d}/${p}`)));
    }
    // Every state and district in the registry has a page, live or "coming soon".
    for (const l of LOCALES) {
      for (const state of INDIA_STATES) {
        page(`/${l}/${state.slug}`);
        state.districts.forEach((d) => page(`/${l}/${state.slug}/${d.slug}`));
      }
    }
    siteData();

    const { districts: withTenders } = await json("/api/tenders/live-districts");
    data("/api/tenders/live-districts");
    for (const d of districts) {
      const [state, district] = d.split("/");
      districtData(state, district);
      const { taluks } = INDIA_STATES.find((x) => x.slug === state).districts.find((x) => x.slug === district);
      LOCALES.forEach((l) => taluks.forEach((t) => page(`/${l}/${d}/${t.slug}`)));
      if (withTenders.some((x) => x.districtSlug === district)) {
        data(`/api/tenders/${district}`, {
          load: () => allTenders(district),
          after: (b) =>
            b.tenders.forEach((t) => {
              data(`/api/tenders/${district}/${t.id}`);
              LOCALES.forEach((l) => page(`/${l}/${d}/tenders/${t.id}`));
            }),
        });
      } else {
        // The page asks before it knows that tenders are not collected here.
        data(`/api/tenders/${district}`, { load: () => json(`/api/tenders/${district}?status=LIVE&pageSize=100`) });
      }
    }

    // Supporter walls, checkout ids and state-wide data.
    for (const { slug: state, districts: all } of INDIA_STATES) {
      data(`/api/data/contributors?type=state-page&state=${state}&limit=500`);
      data(`/api/data/resolve-ids?state=${state}&district=`, { required: false });
      data(`/api/data/election-events?state=${state}`, { required: false });
      data(`/api/tenders/disclaimer/${state}`, { required: false });
      for (const { slug: district } of all) {
        data(`/api/data/contributors?district=${district}&state=${state}&limit=500`);
        data(`/api/data/resolve-ids?state=${state}&district=${district}`, { required: false });
      }
    }
    await drain(queue);

    await save("_headers", headersFile((await get("/en")).headers));
    // The one missing-page file, for every address: in three languages, readable without JavaScript.
    await saveHtml("404.html", await readFile(".next/server/app/_not-found.html", "utf8"));
    await save("_data/build.json", JSON.stringify({ builtAt: new Date().toISOString(), pages: savedPages.size - redirected.length, commit: process.env.GITHUB_SHA ?? null }));
  } finally {
    children.forEach((c) => c.kill());
  }

  const total = (await readdir(OUT, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).length;
  console.log(`pages ${savedPages.size - redirected.length} (${redirected.length} redirects), data ${savedData.size}, files ${total}, ${Math.round((Date.now() - started) / 1000)} s`);
  if (missing.length) console.log(`linked or listed, but absent: ${missing.length}\n  ${missing.slice(0, 40).join("\n  ")}`);
  if (total > MAX_FILES) failures.push(`${total} files is over ${MAX_FILES}`);
  if (savedPages.size - redirected.length < 1000) failures.push("fewer than 1,000 pages");
  if (failures.length) {
    console.error(`FAILED, do not deploy: ${failures.length}\n  ${failures.slice(0, 40).join("\n  ")}`);
    process.exit(1);
  }
}

await main();
