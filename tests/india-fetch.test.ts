/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchFromIndia } from "../src/scraper/lib/india-fetch";

const TARGET = "https://api.data.gov.in/resource/abc?api-key=k123&format=json";
const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}"));

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("fetchFromIndia", () => {
  it("goes straight to the source when no relay is configured", async () => {
    vi.stubEnv("INDIA_FETCH_URL", "");
    vi.stubEnv("CRON_SECRET", "s");
    await fetchFromIndia(TARGET, { method: "GET" });
    expect(fetchMock).toHaveBeenCalledWith(TARGET, { method: "GET" });
  });

  it("never calls the relay without a secret", async () => {
    vi.stubEnv("INDIA_FETCH_URL", "https://relay.example");
    vi.stubEnv("CRON_SECRET", "");
    await fetchFromIndia(TARGET);
    expect(fetchMock.mock.calls[0][0]).toBe(TARGET);
  });

  it("sends the target, method, body and headers through the relay", async () => {
    vi.stubEnv("INDIA_FETCH_URL", "https://relay.example");
    vi.stubEnv("CRON_SECRET", "s3cret");
    const signal = AbortSignal.timeout(1000);
    await fetchFromIndia(TARGET, { method: "POST", body: "{}", headers: { Referer: "https://a.example" }, signal });
    const [url, init] = fetchMock.mock.calls[0];
    const headers = new Headers(init?.headers);
    expect(url).toBe("https://relay.example");
    expect(url).not.toContain("k123");
    expect(headers.get("x-target-url")).toBe(TARGET);
    expect(headers.get("authorization")).toBe("Bearer s3cret");
    expect(headers.get("referer")).toBe("https://a.example");
    expect(init).toMatchObject({ method: "POST", body: "{}", signal });
  });
});
