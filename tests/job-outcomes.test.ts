/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A data job that did nothing useful must say so: alerts, news, crops,
// translation, courts and tender runs (no network, no database).
import { afterEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  newsItem: { findMany: async () => [], deleteMany: async () => ({ count: 0 }) },
  cropPrice: { findFirst: vi.fn() },
  localAlert: { updateMany: async () => ({ count: 0 }) },
  courtStat: { findFirst: async () => null, create: vi.fn(async () => ({})) },
}));
const courtStore = vi.hoisted(() => ({ stored: false }));
vi.mock("@/lib/courts/store", () => ({
  HIGH_COURT_REUSE_MS: 0,
  readHighCourt: async () => null,
  writeHighCourt: async () => {},
  writeCourtsSnapshot: async () => courtStore.stored,
}));
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/redis", () => ({ redis: null, default: null }));
vi.mock("@/lib/update-log", () => ({ logUpdate: async () => {} }));
vi.mock("@/lib/news-action-engine", () => ({ classifyArticleWithAI: async () => null, executeNewsAction: async () => {} }));

import { collectSachetAlerts } from "@/scraper/jobs/alerts";
import { scrapeNews } from "@/scraper/jobs/news";
import { scrapeCourtsNjdg, type NjdgClient } from "@/scraper/jobs/courts-njdg";
import { staleWarning } from "@/scraper/jobs/crops";
import { translationOutcome, type TranslateRunResult } from "@/lib/translation/job";

const ctx = {
  districtSlug: "mandya",
  districtId: "d1",
  districtName: "Mandya",
  stateSlug: "karnataka",
  stateName: "Karnataka",
  log: () => {},
};

afterEach(() => vi.unstubAllGlobals());

describe("alerts run", () => {
  const run = () => collectSachetAlerts([], { deadlineMs: Date.now() + 30_000, log: () => {} });

  it("fails when the feed is a page without alerts", async () => {
    vi.stubGlobal("fetch", async () => new Response("<html><body>Maintenance</body></html>", { status: 200 }));
    await expect(run()).rejects.toThrow(/feed unreadable/);
  });

  it("counts a message that is not CAP as failed, not as checked", async () => {
    const feed = `<html><body><dl><dd><a href="https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=1">x</a></dd>
      <dt><span class="comments">${new Date().toUTCString()}</span></dt></dl></body></html>`;
    vi.stubGlobal("fetch", async (url: string) => new Response(url.includes("rss_india") ? feed : "Request Rejected"));
    const r = await run();
    expect(r).toMatchObject({ itemsInFeed: 1, capFetched: 0, capFailed: 1 });
  });

  const entry = (id: number, date: string) =>
    `<dd><a href="https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=${id}">x</a></dd><dt><span class="comments">${date}</span></dt>`;
  const serve = (...entries: string[]) =>
    vi.stubGlobal("fetch", async (url: string) => new Response(url.includes("rss_india") ? `<html><body><dl>${entries.join("")}</dl></body></html>` : "x"));

  it("fails when the feed has stopped: old messages are not 'no warnings'", async () => {
    serve(entry(1, new Date(Date.now() - 5 * 86_400_000).toUTCString()));
    await expect(run()).rejects.toThrow(/no message in the last 48 h/);
  });

  it("counts entries without a readable date", async () => {
    serve(entry(1, new Date().toUTCString()), entry(2, "soon"));
    expect(await run()).toMatchObject({ undated: 1 });
  });
});

describe("news run", () => {
  it("fails when every source fails", async () => {
    vi.stubGlobal("fetch", async () => new Response("no", { status: 503 }));
    const r = await scrapeNews(ctx);
    expect(r.success).toBe(false);
    expect(r.sourcesFailed).toBe(r.sourcesTried);
    expect(r.error).toMatch(/news sources failed: HTTP 503/);
  });

  it("treats a page that is not a feed as a failed source", async () => {
    vi.stubGlobal("fetch", async () => new Response("<html><body>blocked</body></html>"));
    expect((await scrapeNews(ctx)).success).toBe(false);
  });

  it("is a success with no items when the feeds are simply empty, and counts partial failures", async () => {
    let n = 0;
    vi.stubGlobal("fetch", async () =>
      n++ === 0 ? new Response("no", { status: 500 }) : new Response("<rss><channel></channel></rss>"),
    );
    const r = await scrapeNews(ctx);
    expect(r).toMatchObject({ success: true, recordsNew: 0, sourcesFailed: 1 });
  });
});

describe("crop staleness", () => {
  const now = Date.parse("2026-12-24T06:00:00Z");
  const day = (d: string) => new Date(`${d}T00:00:00Z`);

  it("warns about old or missing prices, not about districts that never had any", () => {
    expect(staleWarning(day("2026-12-23"), 10, 0, now)).toBeUndefined();
    expect(staleWarning(day("2026-10-24"), 5, 5, now)).toBe("newest price is 2026-10-24 (5 fetched, 5 rejected)");
    expect(staleWarning(day("2026-12-23"), 0, 0, now)).toBe("no records from the source; newest stored is 2026-12-23");
    expect(staleWarning(undefined, 0, 0, now)).toBeUndefined();
  });
});

describe("translation outcome", () => {
  const base: TranslateRunResult = {
    enabled: true, locales: ["hi"], pending: 0, pendingChars: 0, translated: 0, failed: 0, chars: 0, errors: [],
  };
  const status = (r: Partial<TranslateRunResult>) => translationOutcome({ ...base, ...r }).status;

  it("does not call an idle or failing run a success", () => {
    expect(translationOutcome({ ...base, enabled: false, reason: "No key" })).toEqual({ status: "skipped", error: "No key" });
    expect(status({ enabled: false, readFailed: true })).toBe("error");
    expect(status({ pending: 4, failed: 4, errors: ["hi: 401"] })).toBe("error");
    expect(status({ pending: 4, failed: 2, translated: 2, errors: ["hi: 429"] })).toBe("partial");
    expect(status({ pending: 4, translated: 1, stoppedBy: "time" })).toBe("partial");
    expect(status({ pending: 4, stoppedBy: "monthly-cap" })).toBe("skipped");
    expect(status({})).toBe("ok");
    expect(status({ pending: 4, translated: 4 })).toBe("ok");
  });
});

describe("courts run", () => {
  // Just enough of NJDG's Mandya page: the pending totals.
  const client = {
    requests: 0,
    reset: () => {},
    page: async () => "charts('24073','25715','49788','41201','42905','84106','','','','')",
    json: async () => ({}),
  } as unknown as NjdgClient;

  it("fails when the snapshot is not stored, although CourtStat rows were written", async () => {
    courtStore.stored = false;
    const r = await scrapeCourtsNjdg({ ...ctx, stateSlug: "none" }, { client });
    expect(r.success).toBe(false);
    expect(r.error).toMatch(/snapshot not stored/);
  });

  it("succeeds when it is stored", async () => {
    courtStore.stored = true;
    expect((await scrapeCourtsNjdg({ ...ctx, stateSlug: "none" }, { client })).success).toBe(true);
  });
});
