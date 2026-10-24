/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * A dead OpenRouter key (every call answers 401 "User not found", seen from
 * 22 Oct 2026): callAI() must stop at the FIRST 401 instead of trying every
 * model, remember it for the rest of the run, raise one admin alert, and throw
 * AIKeyRejectedError so the insight and news jobs stop their loops.
 * db, redis, the alert mailer and fetch are mocked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, unknown>();
const alerts: Array<{ title: string; level: string }> = [];
const usageRows: Array<{ success: boolean; errorMsg?: string }> = [];

vi.mock("@/lib/redis", () => ({
  redis: {
    get: async (k: string) => store.get(k) ?? null,
    mget: async (...ks: string[]) => ks.map((k) => store.get(k) ?? null),
    set: async (k: string, v: unknown, o?: { nx?: boolean }) => {
      if (o?.nx && store.has(k)) return null;
      store.set(k, v);
      return "OK";
    },
    del: async (k: string) => {
      store.delete(k);
      return 1;
    },
  },
}));
vi.mock("@/lib/db", () => ({
  prisma: {
    aIUsageLog: { create: async ({ data }: { data: { success: boolean; errorMsg?: string } }) => void usageRows.push(data) },
    aIProviderSettings: { findUnique: async () => null, update: async () => ({}) },
  },
}));
vi.mock("@/lib/admin-alerts", () => ({
  sendAdminAlert: async (p: { title: string; level: string }) => {
    alerts.push(p);
    return true;
  },
}));

import { AI_KEY_REJECTED_MESSAGE } from "@/lib/ai-key";

// ai-provider keeps "this key was rejected" in module memory (so a warm lambda
// skips even the Redis read): load a fresh copy for every test.
type Provider = typeof import("@/lib/ai-provider");
let AIKeyRejectedError: Provider["AIKeyRejectedError"];
let callAI: Provider["callAI"];
let callAIJSON: Provider["callAIJSON"];
let isAIKeyRejected: Provider["isAIKeyRejected"];

/** Model discovery (GET /models) answers a list; chat completions answer `chat`. */
function stubOpenRouter(chat: () => Response) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (String(url).endsWith("/models")) {
        const ids = ["typesafe/jev-router", "google/gemma-4-26b-a4b-it:free", "openrouter/free", "openai/gpt-5.6-luna", "google/gemini-3.1-flash-lite"];
        return new Response(JSON.stringify({ data: ids.map((id) => ({ id })) }), { status: 200 });
      }
      calls.push(String(url));
      return chat();
    }),
  );
  return calls;
}

const dead = () => new Response(JSON.stringify({ error: { message: "User not found.", code: 401 } }), { status: 401 });
const REQ = { systemPrompt: "s", userPrompt: "u", purpose: "insight", timeoutMs: 5_000 };

beforeEach(async () => {
  vi.resetModules();
  ({ AIKeyRejectedError, callAI, callAIJSON, isAIKeyRejected } = await import("@/lib/ai-provider"));
  store.clear();
  alerts.length = 0;
  usageRows.length = 0;
  vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test-dead-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("a 401 from OpenRouter", () => {
  it("stops at the first model: one request, not one per model in the chain", async () => {
    const calls = stubOpenRouter(dead);
    await expect(callAI(REQ)).rejects.toBeInstanceOf(AIKeyRejectedError);
    expect(calls).toHaveLength(1);
  });

  it("throws the one clear message the jobs record", async () => {
    stubOpenRouter(dead);
    await expect(callAIJSON({ ...REQ, jsonShape: "object" })).rejects.toThrow(/^AI key rejected — owner action needed/);
    await expect(callAI(REQ)).rejects.toThrow(AI_KEY_REJECTED_MESSAGE);
  });

  it("writes one usage-log row and raises one admin alert, however many calls follow", async () => {
    stubOpenRouter(dead);
    for (let i = 0; i < 5; i++) await callAI(REQ).catch(() => {});
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ level: "critical", title: "AI key rejected — owner action needed" });
    expect(usageRows).toHaveLength(1);
    expect(usageRows[0]).toMatchObject({ success: false, errorMsg: AI_KEY_REJECTED_MESSAGE });
  });

  it("makes no further request while the rejection is remembered", async () => {
    const calls = stubOpenRouter(dead);
    await callAI(REQ).catch(() => {});
    await callAI({ ...REQ, purpose: "news-analysis" }).catch(() => {});
    await callAI({ ...REQ, purpose: "classify" }).catch(() => {});
    expect(calls).toHaveLength(1);
    expect(await isAIKeyRejected()).toBe(true);
  });

  it("marks the AI degraded for /api/health", async () => {
    stubOpenRouter(dead);
    await callAI(REQ).catch(() => {});
    expect(JSON.stringify([...store.entries()])).toContain("AI key rejected");
  });

  it("tries again at once when the key has been replaced", async () => {
    stubOpenRouter(dead);
    await callAI(REQ).catch(() => {});
    expect(await isAIKeyRejected()).toBe(true);

    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test-new-key");
    expect(await isAIKeyRejected()).toBe(false);
    const calls = stubOpenRouter(() => new Response(JSON.stringify({ model: "openai/gpt-5.6-luna", choices: [{ message: { content: "ok" } }] }), { status: 200 }));
    const res = await callAI(REQ);
    expect(res.text).toBe("ok");
    expect(calls).toHaveLength(1);
  });

  it("does not treat other failures as a dead key (a 404 still moves on to the next model)", async () => {
    let n = 0;
    const calls = stubOpenRouter(() =>
      ++n === 1
        ? new Response(JSON.stringify({ error: { message: "model not found" } }), { status: 404 })
        : new Response(JSON.stringify({ model: "google/gemini-3.1-flash-lite", choices: [{ message: { content: "fine" } }] }), { status: 200 }),
    );
    const res = await callAI(REQ);
    expect(res.text).toBe("fine");
    expect(calls).toHaveLength(2);
    expect(await isAIKeyRejected()).toBe(false);
    expect(alerts).toHaveLength(0);
  });
});
