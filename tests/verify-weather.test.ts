/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The weather double-check asks Open-Meteo once for every district, retries
// once, and records "not checked" (no run error) when it refuses.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const NOW = new Date("2026-12-24T06:00:00Z");
vi.mock("@/lib/db", () => ({
  prisma: {
    weatherReading: {
      findFirst: vi.fn(async ({ where }: { where: { districtId: string } }) => ({ id: `r-${where.districtId}`, temperature: 27, source: "OpenWeatherMap", recordedAt: NOW })),
    },
  },
}));

import { verifyWeather } from "@/lib/verification/verify-weather";

const districts = [
  { id: "1", slug: "mandya", name: "Mandya", stateId: "k", stateSlug: "karnataka", stateName: "Karnataka" },
  { id: "2", slug: "mysuru", name: "Mysuru", stateId: "k", stateSlug: "karnataka", stateName: "Karnataka" },
];
const run = () => verifyWeather({ districts, now: NOW, deadlineMs: Date.now() + 40_000, log: () => {} });
const reply = (t: number) => ({ current: { temperature_2m: t, time: NOW.getTime() / 1000 } });

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function withFetch(responses: Array<() => Response>) {
  const urls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    urls.push(url);
    return responses[Math.min(urls.length, responses.length) - 1]();
  }));
  const pending = run();
  await vi.advanceTimersByTimeAsync(30_000);
  return { out: await pending, urls };
}

describe("verifyWeather with Open-Meteo", () => {
  it("asks for all districts in one request and matches replies by order", async () => {
    const { out, urls } = await withFetch([() => Response.json([reply(27.5), reply(35)])]);
    expect(urls).toHaveLength(1);
    expect(new URL(urls[0]).searchParams.get("latitude")!.split(",")).toHaveLength(2);
    expect(out.records.map((r) => r.status)).toEqual(["verified", "disagreement"]);
    expect(out.errors).toEqual([]);
  });

  it("retries once after a 429", async () => {
    const { out, urls } = await withFetch([() => new Response("", { status: 429 }), () => Response.json([reply(27), reply(27)])]);
    expect(urls).toHaveLength(2);
    expect(out.records.map((r) => r.status)).toEqual(["verified", "verified"]);
  });

  it("records 'not checked', not a problem, when it keeps refusing", async () => {
    const { out, urls } = await withFetch([() => new Response("", { status: 429 })]);
    expect(urls).toHaveLength(2);
    expect(out.records.map((r) => [r.status, r.reason])).toEqual([["unchecked", "second-source-failed"], ["unchecked", "second-source-failed"]]);
    expect(out.errors).toEqual([]);
  });

  it("still reports a request the source calls wrong", async () => {
    const { out, urls } = await withFetch([() => new Response("", { status: 400 })]);
    expect(urls).toHaveLength(1);
    expect(out.errors).toEqual(["weather/open-meteo: HTTP 400 from api.open-meteo.com"]);
  });
});
