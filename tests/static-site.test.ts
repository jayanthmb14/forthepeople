import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLANNED_LOCALES } from "@/i18n/languages";
import { routing } from "@/i18n/routing";
import { FORMER_TALUKS as REGISTRY_FORMER_TALUKS } from "@/lib/constants/districts";
import { answer, dataFile, needsAnswer, pageFile, pageScript, saysFailed } from "../scripts/static-site/data-files.mjs";
import { districtPages, sitePages } from "../scripts/static-site/routes.mjs";
import { FORMER_TALUKS, PLANNED, createWorker, redirectFor } from "../scripts/static-site/worker.mjs";

describe("dataFile", () => {
  it("ignores parameter order, English locale and locale on language-free data", () => {
    const f = "/_data/data/crops/district-mysuru_state-karnataka.json";
    expect(dataFile("/api/data/crops", "?district=mysuru&state=karnataka")).toBe(f);
    expect(dataFile("/api/data/crops", "?state=karnataka&district=mysuru&locale=kn")).toBe(f);
    expect(dataFile("/api/data/news", "?district=mysuru&state=karnataka&locale=en")).toBe(dataFile("/api/data/news", "?district=mysuru&state=karnataka"));
    expect(dataFile("/api/data/news", "?district=mysuru&locale=kn")).toContain("locale-kn");
  });
  it("never maps admin, job, webhook or payment calls", () => {
    for (const p of ["/api/admin/x", "/api/cron/news", "/api/webhooks/razorpay", "/api/payment/verify", "/api/../x", "/en"]) expect(dataFile(p, "")).toBeNull();
    expect(dataFile("/api/payment/contributors", "")).toBe("/_data/payment/contributors/index.json");
  });
  it("stores filtered lists once", () => {
    expect(dataFile("/api/tenders/mysuru", "?status=LIVE&page=2")).toBe("/_data/tenders/mysuru/list.json");
    expect(dataFile("/api/tenders/live-districts", "")).toBe("/_data/tenders/live-districts/index.json");
    expect(dataFile("/api/data/contributors", "?type=top-tier&limit=12")).toBe("/_data/data/contributors/type-top-tier.json");
    expect(needsAnswer("/api/tenders/live-districts")).toBe(false);
  });
});

describe("answer", () => {
  const now = Date.parse("2026-12-24T00:00:00Z");
  const t = (id: string, end: string, v: number | null, more = {}) => ({ id, title: `Work ${id}`, bidSubmissionEnd: end, estimatedValueInr: v, status: "PUBLISHED", ...more });
  const body = { tenders: [t("a", "2026-12-25T00:00:00Z", 100), t("b", "2027-01-25T00:00:00Z", null, { category: { slug: "road" } }), t("c", "2026-12-01T00:00:00Z", 900)], total: 3 };
  const ids = (q: string) => answer("/api/tenders/mysuru", q, body, now).tenders.map((x: { id: string }) => x.id);
  it("filters tenders like the live route, by today's date", () => {
    expect(ids("?status=LIVE")).toEqual(["a", "b"]);
    expect(ids("?status=CLOSING_SOON")).toEqual(["a"]);
    expect(ids("?status=ARCHIVE")).toEqual(["c"]);
    expect(ids("?status=LIVE&valueMin=50")).toEqual(["a"]);
    expect(ids("?status=LIVE&category=road")).toEqual(["b"]);
    expect(ids("?status=LIVE&search=WORK A")).toEqual(["a"]);
    expect(answer("/api/tenders/mysuru", "?pageSize=1&page=2", body, now)).toMatchObject({ total: 2, page: 2, tenders: [{ id: "b" }] });
  });
  it("pages the update log and cuts supporter lists", () => {
    const log = { data: [1, 2, 3].map((n) => ({ id: `r${n}`, source: n === 2 ? "admin_edit" : "cron", moduleName: "news" })), total: 9 };
    const first = answer("/api/data/update-log", "?limit=2&filter=all", log, now);
    expect(first).toMatchObject({ nextCursor: "r2", total: 9 });
    expect(answer("/api/data/update-log", "?limit=2&cursor=r2", log, now)).toMatchObject({ data: [{ id: "r3" }], nextCursor: null });
    expect(answer("/api/data/update-log", "?limit=9&filter=admin", log, now).data).toHaveLength(1);
    expect(answer("/api/data/contributors", "?limit=1", { contributors: [1, 2], total: 2 }, now)).toEqual({ contributors: [1], total: 2 });
  });
});

describe("page script", () => {
  it("is valid on its own and sends data calls to files", async () => {
    const calls: string[] = [];
    const window = { fetch: async (u: string) => (calls.push(u), new Response("{}")) } as unknown as Window & { fetch: typeof fetch };
    new Function("window", "location", pageScript())(window, new URL("https://forthepeople.in/en"));
    await window.fetch("/api/data/crops?district=mysuru&state=karnataka");
    await window.fetch("/api/feedback", { method: "POST" });
    expect(calls).toEqual(["/_data/data/crops/district-mysuru_state-karnataka.json", "/api/feedback"]);
    expect(pageScript()).not.toMatch(/<\/script/i);
  });
  it("changes pages in place from the content file, and opens the page normally when it cannot", async () => {
    const calls: string[] = [];
    const answers: Record<string, Response> = {
      "/_rsc/en/about.rsc": new Response("0:{}", { headers: { "Content-Type": "text/x-component" } }),
      "/_rsc/en/gone.rsc": new Response("<html>", { status: 404 }),
    };
    const window = { fetch: async (u: string) => (calls.push(u), answers[u]) } as unknown as Window & { fetch: typeof fetch };
    new Function("window", "location", pageScript())(window, new URL("https://forthepeople.in/en"));
    expect((await window.fetch("/en/about?_rsc=abc", { headers: { rsc: "1" } })).ok).toBe(true);
    await expect(window.fetch("/en/gone?_rsc=abc", { headers: { rsc: "1" } })).rejects.toThrow("full page load");
    // One guess per visible link would be thousands of reads: refused without asking.
    await expect(window.fetch("/en/about?_rsc=abc", { headers: { rsc: "1", "next-router-prefetch": "1" } })).rejects.toThrow("no guesses");
    expect(calls).toEqual(["/_rsc/en/about.rsc", "/_rsc/en/gone.rsc"]);
  });
  it("names a content file for pages of the site only", () => {
    expect(pageFile("/kn/karnataka/mandya/")).toBe("/_rsc/kn/karnataka/mandya.rsc");
    for (const p of ["/", "/admin", "/en/manifest.json", "/en/../x", "/api/data/x"]) expect(pageFile(p)).toBeNull();
  });
});

describe("content security policy", () => {
  it("enforces only what cannot break a page or a payment", () => {
    const config = readFileSync("next.config.ts", "utf8");
    expect(config).toContain(`CSP_ENFORCED = "object-src 'none'; base-uri 'self'; frame-ancestors 'none'"`);
    expect(config).toContain('{ key: "Content-Security-Policy", value: CSP_ENFORCED }');
    expect(readFileSync("scripts/static-site/export.mjs", "utf8")).toMatch(/for \(const must of \[.*"content-security-policy"\]/);
  });
});

describe("worker", () => {
  it("knows the same languages and renamed pages as the app", () => {
    expect([...PLANNED].sort()).toEqual([...PLANNED_LOCALES].sort());
    expect([...routing.locales].sort()).toEqual(["en", "hi", "kn"]);
    const config = readFileSync("next.config.ts", "utf8");
    for (const [, from, to] of config.matchAll(/^\s+\["([a-z-]+)", "([a-z-]+)"\],$/gm)) {
      expect(redirectFor(`/en/karnataka/mandya/${from}`)).toEqual({ to: `/en/karnataka/mandya/${to}`, status: 308 });
    }
  });
  it("sends the invented areas of four cities, and their villages, to the district's map", () => {
    expect(FORMER_TALUKS).toEqual(REGISTRY_FORMER_TALUKS);
    for (const [place, slugs] of Object.entries(FORMER_TALUKS)) for (const slug of slugs) {
      expect(redirectFor(`/kn/${place}/${slug}`)).toEqual({ to: `/kn/${place}/map`, status: 308 });
    }
    expect(redirectFor("/en/maharashtra/mumbai/south-mumbai/colaba")).toEqual({ to: "/en/maharashtra/mumbai/map", status: 308 });
    expect(redirectFor("/en/maharashtra/pune/south-mumbai")).toMatchObject({ to: "/en/maharashtra/pune", status: 307 });
  });
  it("redirects old addresses and leaves unknown ones alone", () => {
    expect(redirectFor("/")).toEqual({ to: "/en", status: 307 });
    expect(redirectFor("/ta/tamil-nadu")).toEqual({ to: "/en", status: 307 });
    expect(redirectFor("/about")).toEqual({ to: "/en/about", status: 307 });
    expect(redirectFor("//evil.com")).toBeNull();
    expect(redirectFor("/_next/static/x.js")).toBeNull();
    expect(redirectFor("/en/zzz")).toBeNull();
    expect(redirectFor("/en/karnataka/mandya/overview")).toMatchObject({ to: "/en/karnataka/mandya" });
  });
  it("answers data, health and unknown pages", async () => {
    const files: Record<string, string> = { "/404": "<html>nope</html>", "/en/bihar/patna": "ok", "/_data/build.json": JSON.stringify({ builtAt: new Date().toISOString() }), "/_data/data/prices/index.json": '{"p":1}' };
    const env = { ASSETS: { fetch: async (r: Request) => { const b = files[new URL(r.url).pathname]; return new Response(b ?? "", { status: b ? 200 : 404 }); } } };
    const get = (p: string, init?: RequestInit) => createWorker(null).fetch(new Request(`https://forthepeople.in${p}`, init), env, {});
    expect(await (await get("/api/data/prices")).json()).toEqual({ p: 1 });
    expect((await get("/api/data/nope")).status).toBe(404);
    expect((await get("/api/health")).status).toBe(200);
    expect((await get("/api/admin/x", { method: "POST" })).status).toBe(404);
    expect((await get("/en/bihar/patna/crops")).headers.get("location")).toBe("/en/bihar/patna");
    expect((await get("/en/no/where/crops")).status).toBe(404);
    expect((await get("/en/zzz")).status).toBe(404);
  });
});

describe("pages saved for every district", () => {
  it("covers every page folder, linked or not, and never the admin panel", () => {
    expect(sitePages()).toEqual(expect.arrayContaining(["about", "offline", "india/updates", "prices"]));
    expect(sitePages().some((p) => p.includes("admin") || p.includes("["))).toBe(false);
    expect(districtPages()).toEqual(expect.arrayContaining(["crops", "tenders", "tenders/apply-guide"]));
    expect(districtPages().some((p) => p.includes("["))).toBe(false);
  });
  it("includes every page the service worker keeps for offline use", () => {
    const worker = readFileSync("public/sw.js", "utf8");
    const kept = [...worker.matchAll(/"\/en\/([a-z-]+)"/g)].map((m) => m[1]);
    expect(worker).toContain("OFFLINE_LOCALES.map((l) => `/${l}/offline`)");
    kept.push("offline");
    expect(sitePages()).toEqual(expect.arrayContaining(kept));
  });
});

describe("answers that say they failed", () => {
  it("are never saved as data, whatever their status code", () => {
    expect(saysFailed({ all: [], error: true })).toBe(true);
    expect(saysFailed({ data: [], meta: { error: "unavailable" } })).toBe(true);
    expect(saysFailed({ data: [], meta: { count: 0 } })).toBe(false);
    expect(saysFailed(null)).toBe(false);
  });
});
