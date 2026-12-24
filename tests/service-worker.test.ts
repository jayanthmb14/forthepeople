/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// public/sw.js, run with a small stand-in for the browser's worker.
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";

type Fetching = { request: Partial<Request>; respondWith: (r: Promise<Response>) => void };
let onFetch: (e: Fetching) => void = () => {};
let kept: string[] = [];
let inCache: string[] = [];
let answer: () => Promise<Response>;

const cache = { put: async (r: Request) => void kept.push(r.url), addAll: async () => {} };
const caches = { open: async () => cache, match: async (key: Request | string) => (inCache.includes(String(key)) ? new Response(String(key)) : undefined), keys: async () => [], delete: async () => true };
const self = {
  addEventListener: (name: string, run: (e: Fetching) => void) => {
    if (name === "fetch") onFetch = run;
  },
};
new Function("self", "caches", "fetch", readFileSync("public/sw.js", "utf8"))(self, caches, () => answer());

const ask = async (path: string, more: Partial<Request> = {}): Promise<Response | null> => {
  let reply: Promise<Response> | null = null;
  onFetch({ request: { url: `https://forthepeople.in${path}`, method: "GET", ...more }, respondWith: (r) => (reply = r) });
  return reply as Promise<Response> | null;
};
beforeEach(() => {
  kept = [];
  inCache = [];
});

describe("service worker", () => {
  it("leaves our data and form calls alone, so an offline form fails instead of saying it was sent", async () => {
    answer = async () => Promise.reject(new Error("offline"));
    expect(await ask("/api/feedback", { method: "POST" })).toBeNull();
    expect(await ask("/api/data/prices")).toBeNull();
  });
  it("shows the offline page in the language of the page asked for", async () => {
    inCache = ["/en/offline", "/hi/offline", "/kn/offline"];
    answer = async () => Promise.reject(new Error("offline"));
    const shown = async (path: string) => (await ask(path, { mode: "navigate" }))?.text();
    expect(await shown("/kn/karnataka/mandya")).toBe("/kn/offline");
    expect(await shown("/hi")).toBe("/hi/offline");
    expect(await shown("/")).toBe("/en/offline");
  });
  it("keeps public pages for offline use and never a private one", async () => {
    answer = async () => new Response("page", { headers: { "Cache-Control": "public, max-age=0" } });
    await ask("/en/about", { mode: "navigate" });
    for (const rule of ["no-store", "private, no-cache"]) {
      answer = async () => new Response("supporters", { headers: { "Cache-Control": rule } });
      await ask("/en/admin/supporters", { mode: "navigate" });
    }
    await new Promise((r) => setTimeout(r));
    expect(kept).toEqual(["https://forthepeople.in/en/about"]);
  });
});
