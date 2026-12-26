/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Every topic page carries its own data (src/lib/page-queries.ts →
// page-data.ts → the hooks). These checks keep the three in step.
import { describe, expect, it, vi } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { apiKey, apiQuery, apiUrl, fetchJson } from "@/lib/api-client";
import { routeFor } from "@/lib/page-data";
import { overviewQueries } from "@/lib/overview";
import {
  allSupportersUrl, districtQueries, districtRequestsUrl, featuresUrl, howTendersWorkUrl, relatedNews, staffing, stateRequests, stateSupportersUrl, supportersByDistrictUrl,
  tenderRulesUrl, tendersUrl,
  supportersUrl, topicQueries, TOPIC_PAGES, topSupportersUrl,
} from "@/lib/page-queries";
import { dataFile } from "../scripts/static-site/data-files.mjs";

const PLACE = { state: "karnataka", district: "mandya", locale: "kn" };
const DISTRICT = join(process.cwd(), "src/app/[locale]/[state]/[district]");

describe("apiUrl and apiQuery", () => {
  it("gives one address whatever the order, without empty parameters", () => {
    expect(apiUrl("/api/x", { b: 2, a: "1", c: "", d: null })).toBe("/api/x?a=1&b=2");
    expect(apiUrl("/api/x")).toBe("/api/x");
  });
  it("uses the address as the key, and the named part when only a part is kept", () => {
    expect(apiQuery("/api/x").queryKey).toEqual(["api", "/api/x"]);
    expect(apiKey({ url: "/api/x", part: "names" })).toEqual(["api", "/api/x", "names"]);
  });
  it("fails on a missing file and on a page of HTML, so a page never says 'no data' for them", async () => {
    const answer = (body: string, status: number, type: string) =>
      vi.stubGlobal("fetch", async () => new Response(body, { status, headers: { "Content-Type": type } }));
    answer("{}", 404, "application/json");
    await expect(fetchJson("/api/x")).rejects.toThrow("HTTP 404");
    answer("<html>", 200, "text/html");
    await expect(fetchJson("/api/x")).rejects.toThrow("not JSON");
    answer('{"a":1}', 200, "application/json");
    await expect(fetchJson("/api/x")).resolves.toEqual({ a: 1 });
    vi.unstubAllGlobals();
  });
});

describe("page data lists", () => {
  const all = [
    ...districtQueries(PLACE),
    ...Object.values(overviewQueries({ ...PLACE, name: "Mandya" })),
    ...TOPIC_PAGES.flatMap((t) => topicQueries(t, PLACE)),
    stateRequests("Karnataka"),
    ...[howTendersWorkUrl, tenderRulesUrl("karnataka"), tendersUrl("mysuru", "cmx1"), tendersUrl("mysuru", "transparency")].map((url) => ({ url })),
    ...[allSupportersUrl, districtRequestsUrl, featuresUrl, stateSupportersUrl("karnataka"), supportersByDistrictUrl, supportersUrl("kerala", "kochi"), topSupportersUrl].map((url) => ({ url })),
  ];

  it("names only addresses that a route answers and the static site has a file for", () => {
    for (const q of all) {
      expect(routeFor(q.url), q.url).not.toBeNull();
      const u = new URL(q.url, "http://x");
      expect(dataFile(u.pathname, u.search), q.url).toMatch(/^\/_data\/.+\.json$/);
    }
  });

  it("sends the language only where the answer depends on it", () => {
    expect(topicQueries("crops", PLACE)[0].url).not.toContain("locale");
    expect(topicQueries("news", PLACE)[0].url).toContain("locale=kn");
  });

  it("is used by the layout of every topic page, under the topic's own name", () => {
    const missing: string[] = [];
    for (const dir of readdirSync(DISTRICT)) {
      const file = join(DISTRICT, dir, "layout.tsx");
      if (!existsSync(file)) continue;
      const topic = /<TopicPageData topic="([^"]+)"|topicQueries\("([^"]+)"/.exec(readFileSync(file, "utf8") + readFileSync(join(DISTRICT, dir, "page.tsx"), "utf8"))?.slice(1).find(Boolean);
      if (!topic || !TOPIC_PAGES.includes(topic) || topic !== dir.replace(/^\[(.*)\]$/, "$1")) missing.push(dir);
    }
    expect(missing).toEqual([]);
  });
});

// The page says which analysis and which related news it shows; the list must say the same.
describe("analysis and related news", () => {
  const shown = (dir: string, tags: string) => {
    const file = join(DISTRICT, dir, "page.tsx");
    const source = existsSync(file) ? readFileSync(file, "utf8") : "";
    return new RegExp(`<(?:${tags})\\s[^>]*?module="([^"]+)"`).exec(source)?.[1] ?? null;
  };
  const listed = (topic: string, find: (q: { url: string; part?: string }) => string | undefined) =>
    topicQueries(topic, PLACE).map(find).find(Boolean) ?? null;

  it.each(TOPIC_PAGES.filter((t) => t !== "taluk"))("%s", (topic) => {
    expect(listed(topic, (q) => /\/insight\?.*module=([^&]+)/.exec(q.url)?.[1])).toBe(shown(topic, "AIInsightCard"));
    expect(listed(topic, (q) => /^related:([^:]+)/.exec(q.part ?? "")?.[1])).toBe(shown(topic, "ModuleNews|PageEnd"));
  });
});

describe("parts kept for a page", () => {
  const story = (id: string, more = {}) => ({ id, headline: id, source: "s", summary: "long", publishedAt: "2026-12-01", targetModule: "crops", related: true, ...more });

  it("keeps related stories of the topic only, without their summaries", () => {
    const rows = relatedNews("crops", "karnataka", "mandya", "en", 2).pick!({
      data: [story("a"), story("b", { related: false }), story("c", { targetModule: "water" }), story("d"), story("e")],
    } as never);
    expect(rows.map((r) => r.id)).toEqual(["a", "d"]);
    expect(rows[0]).not.toHaveProperty("summary");
  });

  it("keeps the staffing rows of one kind of office", () => {
    const row = (module: string, sanctionedPosts: number) => ({ id: "x", module, sanctionedPosts, workingStrength: 1, note: "n" });
    const rows = staffing("police", "karnataka", "mandya").pick!({ data: { staffing: [row("police", 10), row("health", 5), row("police", 0)] } } as never);
    expect(rows).toEqual([{ id: "x", module: "police", sanctionedPosts: 10, workingStrength: 1 }]);
  });

  it("keeps the votes of one state, without ids and dates", () => {
    const vote = (stateName: string, districtName: string) => ({ id: "x", stateName, districtName, requestCount: 3, createdAt: "2026-04-07" });
    const rows = stateRequests("Kerala").pick!({ all: [vote("Kerala", "Ernakulam"), vote("Tamil Nadu", "Salem")] } as never);
    expect(rows).toEqual([{ stateName: "Kerala", districtName: "Ernakulam", requestCount: 3 }]);
  });
});
