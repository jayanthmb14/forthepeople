/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The India relay (scripts/india-fetch/worker.js): a closed list that covers
// every address the collectors ask for, passes session cookies both ways and
// marks its own refusals. And fetchSource() sends those hosts through it.
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import worker, { findTarget, isAllowed } from "../scripts/india-fetch/worker.js";
import { needsIndia } from "@/scraper/lib/india-fetch";
import { fetchSource, fetchSourceBytes } from "@/scraper/lib/source-fetch";
import { NREGA_GLANCE_URL, glanceIframeUrl } from "@/scraper/lib/nrega";
import { UDISE_API } from "@/scraper/lib/udise";
import { SSC_LIVE_EXAMS_URL, UPSC_ACTIVE_EXAMS_URL } from "@/scraper/lib/exam-sources";
import { KEA_BASE, KEA_RECRUITMENTS, KPSC_HOME_URL, TNPSC_HOME_URL, TNPSC_ROOT_URL } from "@/scraper/lib/exam-feeds";

const figures = glanceIframeUrl('<iframe id="iframenregabullten" src="all_lvl_details_new.aspx?district_code=1521&page=d&Digest=x">')!;
const WANTED: Array<[string, string]> = [
  ["GET", NREGA_GLANCE_URL],
  ["POST", NREGA_GLANCE_URL],
  ["GET", figures],
  ["GET", `${UDISE_API}acad-year-master/public`],
  ["GET", `${UDISE_API}states/11`],
  ["GET", `${UDISE_API}districts/29/11`],
  ["POST", `${UDISE_API}kpi/edu-highlights`],
  ["GET", SSC_LIVE_EXAMS_URL],
  ["GET", TNPSC_HOME_URL],
  ["GET", TNPSC_ROOT_URL],
  ["GET", "https://tnpsc.gov.in/document/english/group_english.pdf"],
  ["GET", KPSC_HOME_URL],
  ...KEA_RECRUITMENTS.map((r): [string, string] => ["GET", `${KEA_BASE}/${r.page}.aspx`]),
  ...["ssc.gov.in", "tnpsc.gov.in", "kpsc.karnataka.gov.in", "cetonline.karnataka.gov.in"].map((h): [string, string] => ["GET", `https://${h}/robots.txt`]),
];

describe("relay allowlist", () => {
  it.each(WANTED)("allows %s %s, and fetchSource routes that host", (method, url) => {
    expect(isAllowed(method, url)).toBe(true);
    expect(needsIndia(url)).toBe(true);
  });

  it.each<[string, string]>([
    ["GET", "https://example.com/"],
    ["GET", UPSC_ACTIVE_EXAMS_URL],
    ["GET", "https://ssc.gov.in/api/admin/5.1/other"],
    ["GET", "https://ssc.gov.in.evil.example/robots.txt"],
    ["GET", "http://ssc.gov.in/robots.txt"],
    ["GET", "https://ssc.gov.in:8443/robots.txt"],
    ["GET", "https://a@ssc.gov.in/robots.txt"],
    ["POST", SSC_LIVE_EXAMS_URL],
    ["DELETE", NREGA_GLANCE_URL],
    ["GET", "https://mnregaweb4.dord.gov.in/netnrega/MISreport4.aspx"],
    ["GET", "https://tnpsc.gov.in/document/english/..%2f..%2fadmin.pdf"],
    ["GET", "https://tnpsc.gov.in/document/english/../../admin.aspx"],
    ["GET", "not a url"],
  ])("refuses %s %s", (method, url) => {
    expect(isAllowed(method, url)).toBe(false);
  });

  it("waits longer for MGNREGA than for the rest", () => {
    expect(findTarget("GET", figures)?.timeoutMs).toBeGreaterThanOrEqual(55_000);
    expect(findTarget("GET", SSC_LIVE_EXAMS_URL)?.timeoutMs).toBeUndefined();
  });
});

describe("relay requests", () => {
  beforeAll(() => {
    // Cloudflare's runtime has timingSafeEqual; Node's Web Crypto does not.
    Object.defineProperty(crypto.subtle, "timingSafeEqual", {
      configurable: true,
      value: (a: ArrayBuffer, b: ArrayBuffer) => Buffer.from(a).equals(Buffer.from(b)),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const ask = (target: string, headers: Record<string, string> = {}, token = "s") =>
    worker.fetch(new Request("https://relay.example", { headers: { authorization: `Bearer ${token}`, "x-target-url": target, ...headers } }), { CRON_SECRET: "s" });

  it("passes Cookie and Accept-Language in and every Set-Cookie out, without the token", async () => {
    let sent: Headers | undefined;
    vi.stubGlobal("fetch", vi.fn(async (_u: string, init: RequestInit) => {
      sent = new Headers(init.headers);
      expect(init.redirect).toBe("manual");
      return new Response("page", { headers: [["set-cookie", "a=1; path=/"], ["set-cookie", "b=2; HttpOnly"]] });
    }));
    const res = await ask(NREGA_GLANCE_URL, { cookie: "s=1", "accept-language": "en-IN" });
    expect(sent?.get("cookie")).toBe("s=1");
    expect(sent?.get("accept-language")).toBe("en-IN");
    expect(sent?.get("authorization")).toBeNull();
    expect(sent?.get("x-target-url")).toBeNull();
    expect(res.headers.getSetCookie()).toEqual(["a=1; path=/", "b=2; HttpOnly"]);
    expect(await res.text()).toBe("page");
  });

  it("refuses a wrong token or an unlisted address without calling anything", async () => {
    const upstream = vi.fn();
    vi.stubGlobal("fetch", upstream);
    const bad = await ask(NREGA_GLANCE_URL, {}, "wrong");
    const unlisted = await ask("https://example.com/");
    expect([bad.status, unlisted.status]).toEqual([401, 403]);
    expect(unlisted.headers.get("x-relay-refused")).toBe("target not allowed");
    expect(upstream).not.toHaveBeenCalled();
  });

  it("takes only its own key once it has one", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));
    const status = async (token: string) =>
      (await worker.fetch(new Request("https://relay.example", { headers: { authorization: `Bearer ${token}`, "x-target-url": NREGA_GLANCE_URL } }), { INDIA_FETCH_SECRET: "own", CRON_SECRET: "s" })).status;
    expect([await status("own"), await status("s")]).toEqual([200, 401]);
  });
});

describe("fetchSource india option", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  function stub(response = () => new Response("ok")) {
    const calls: Array<{ url: string; target: string | null }> = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, target: new Headers(init.headers).get("x-target-url") });
      return response();
    }));
    vi.stubEnv("INDIA_FETCH_URL", "https://relay.example");
    vi.stubEnv("CRON_SECRET", "s");
    return calls;
  }

  it("sends listed hosts through the relay and leaves the others direct", async () => {
    const calls = stub();
    await fetchSource("https://ssc.gov.in/robots.txt", { minGapMs: 0 });
    await fetchSourceBytes("https://tnpsc.gov.in/document/english/a.pdf", { minGapMs: 0 });
    await fetchSource("https://nta.ac.in/", { minGapMs: 0 });
    await fetchSource("https://x.example.gov.in/", { minGapMs: 0, india: true });
    expect(calls.map((c) => c.url)).toEqual(["https://relay.example", "https://relay.example", "https://nta.ac.in/", "https://relay.example"]);
    expect(calls[0].target).toBe("https://ssc.gov.in/robots.txt");
  });

  it("goes direct when no relay is configured", async () => {
    const calls = stub();
    vi.stubEnv("INDIA_FETCH_URL", "");
    await fetchSource("https://api.udiseplus.gov.in/open-services/v1.1/states/11", { minGapMs: 0 });
    expect(calls[0]).toEqual({ url: "https://api.udiseplus.gov.in/open-services/v1.1/states/11", target: null });
  });

  it("does not report the relay's own refusal as the publisher's 403", async () => {
    const calls = stub(() => new Response("x", { status: 403, headers: { "x-relay-refused": "target not allowed" } }));
    const res = await fetchSource("https://ssc.gov.in/unlisted", { minGapMs: 0, retries: 2, retryDelayMs: 1 });
    expect(res).toMatchObject({ ok: false, status: 0, error: "India relay: target not allowed" });
    expect(calls).toHaveLength(1);
  });
});

describe("set-secrets.mjs relay", () => {
  it("never hands the relay CRON_SECRET as its own key", () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "relay-")), "secrets.env");
    writeFileSync(file, "CRON_SECRET=test-cron\n");
    // An empty PATH: were it to go on, npx would not be found and nothing would be sent.
    const res = spawnSync(process.execPath, ["scripts/static-site/set-secrets.mjs", "relay"], { env: { ...process.env, SECRETS_FILE: file, PATH: "" }, encoding: "utf8" });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain("INDIA_FETCH_SECRET");
    expect(res.stderr).not.toContain("npx failed");
  });
});
