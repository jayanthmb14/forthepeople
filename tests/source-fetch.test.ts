/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The shared polite fetcher (src/scraper/lib/source-fetch.ts): at most one
// request per `minGapMs` per host — also when callers start together — and
// the redirect mode passed through (the exams collector must not follow
// upsc.gov.in's redirect to its home page). Global fetch is mocked.
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSource, retryPause } from "@/scraper/lib/source-fetch";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function stubFetch(status = 200) {
  const calls: Array<{ url: string; at: number; init: RequestInit }> = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, at: Date.now(), init });
      return new Response("ok", { status });
    }),
  );
  return calls;
}

describe("fetchSource politeness", () => {
  it("keeps sequential requests to one host at least minGapMs apart", async () => {
    const calls = stubFetch();
    await fetchSource("https://seq.example.gov.in/a", { minGapMs: 80 });
    await fetchSource("https://seq.example.gov.in/b", { minGapMs: 80 });
    expect(calls).toHaveLength(2);
    expect(calls[1].at - calls[0].at).toBeGreaterThanOrEqual(75);
  });

  it("queues callers that start together instead of letting them burst", async () => {
    // A simulated clock: on a busy computer real timers fire late and squeeze the gap.
    vi.useFakeTimers();
    const calls = stubFetch();
    const all = Promise.all(["a", "b", "c"].map((p) => fetchSource(`https://burst.example.gov.in/${p}`, { minGapMs: 80 })));
    await vi.advanceTimersByTimeAsync(1_000);
    await all;
    const times = calls.map((c) => c.at).sort((x, y) => x - y);
    expect(times.map((t) => t - times[0])).toEqual([0, 80, 160]);
  });

  it("does not make different hosts wait for each other", async () => {
    const calls = stubFetch();
    const t0 = Date.now();
    await Promise.all([
      fetchSource("https://one.example.gov.in/x", { minGapMs: 5_000 }),
      fetchSource("https://two.example.gov.in/x", { minGapMs: 5_000 }),
    ]);
    expect(calls).toHaveLength(2);
    expect(Date.now() - t0).toBeLessThan(1_000);
  });
});

describe("fetchSource redirect mode", () => {
  it("follows redirects by default and passes 'manual' through", async () => {
    const calls = stubFetch();
    await fetchSource("https://r1.example.gov.in/", { minGapMs: 0 });
    await fetchSource("https://r2.example.gov.in/", { minGapMs: 0, redirect: "manual" });
    expect(calls[0].init.redirect).toBe("follow");
    expect(calls[1].init.redirect).toBe("manual");
  });

  it("reports a 3xx under 'manual' as a failure, without retrying", async () => {
    const calls = stubFetch(301);
    const res = await fetchSource("https://r3.example.gov.in/moved", { minGapMs: 0, redirect: "manual" });
    expect(res.ok).toBe(false);
    expect(res.error).toBe("HTTP 301");
    expect(calls).toHaveLength(1);
  });
});

describe("fetchSource retry with backoff", () => {
  /** A fetch that answers the given statuses in turn, then the last one for ever. */
  function stubSequence(statuses: number[]) {
    const calls: number[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls.push(Date.now());
        return new Response("body", { status: statuses[Math.min(calls.length - 1, statuses.length - 1)] });
      }),
    );
    return calls;
  }

  it("doubles the pause for each retry and caps it", () => {
    expect([1, 2, 3, 4].map((a) => retryPause(a, 5_000))).toEqual([5_000, 10_000, 20_000, 40_000]);
    expect(retryPause(1)).toBe(2_000);
    expect(retryPause(9, 5_000)).toBe(60_000);
  });

  it("retries a 502 and succeeds when the portal comes back (At_a_glance.aspx)", async () => {
    const calls = stubSequence([502, 502, 200]);
    const res = await fetchSource("https://retry1.example.gov.in/At_a_glance.aspx", { minGapMs: 0, retries: 3, retryDelayMs: 10 });
    expect(res.ok).toBe(true);
    expect(calls).toHaveLength(3);
    // 10 ms, then 20 ms between the attempts.
    expect(calls[2] - calls[1]).toBeGreaterThanOrEqual(15);
  });

  it("gives up after the retries it was given and reports the status", async () => {
    const calls = stubSequence([502]);
    const res = await fetchSource("https://retry2.example.gov.in/", { minGapMs: 0, retries: 2, retryDelayMs: 5 });
    expect(res.ok).toBe(false);
    expect(res.error).toBe("HTTP 502");
    expect(calls).toHaveLength(3);
  });

  it("does not retry a 404, and keeps the default of one retry", async () => {
    const c404 = stubSequence([404]);
    await fetchSource("https://retry3.example.gov.in/", { minGapMs: 0, retries: 3, retryDelayMs: 5 });
    expect(c404).toHaveLength(1);
    const c502 = stubSequence([502]);
    await fetchSource("https://retry4.example.gov.in/", { minGapMs: 0, retryDelayMs: 5 });
    expect(c502).toHaveLength(2);
  });

  it("never sleeps past the run's time budget", async () => {
    const calls = stubSequence([502]);
    const t0 = Date.now();
    const res = await fetchSource("https://retry5.example.gov.in/", { minGapMs: 0, retries: 3, retryDelayMs: 60_000, deadlineMs: Date.now() + 500 });
    expect(res.ok).toBe(false);
    expect(calls).toHaveLength(1);
    expect(Date.now() - t0).toBeLessThan(2_000);
  });
});
