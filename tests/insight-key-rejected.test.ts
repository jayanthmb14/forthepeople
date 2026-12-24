/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * generateInsightDetailed() on a dead AI key: the outcome is "key-rejected"
 * (so the cron stops its loop), nothing is written, and an ordinary AI
 * failure stays a plain "error" (the loop goes on). db and ai-provider are mocked.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { AI_KEY_REJECTED_MESSAGE } from "@/lib/ai-key";

const upserts: unknown[] = [];
let aiBehaviour: () => Promise<unknown> = async () => ({});

vi.mock("@/lib/db", () => ({ prisma: { aIModuleInsight: { upsert: async (a: unknown) => void upserts.push(a) } } }));
vi.mock("@/lib/ai-provider", async () => {
  class AIKeyRejectedError extends Error {
    constructor() {
      super("AI key rejected — owner action needed: OpenRouter answered 401 (User not found). Replace OPENROUTER_API_KEY in Vercel and redeploy; AI cards stay hidden until then.");
      this.name = "AIKeyRejectedError";
    }
  }
  return { AIKeyRejectedError, callAIJSON: () => aiBehaviour() };
});

import { generateInsightDetailed } from "@/lib/insight-generator";
import { AIKeyRejectedError } from "@/lib/ai-provider";
import { MODULE_INSIGHT_CONFIGS } from "@/lib/insight-config";

afterEach(() => {
  vi.unstubAllGlobals();
  upserts.length = 0;
});

const config = MODULE_INSIGHT_CONFIGS[0];
const run = () => generateInsightDetailed(config, "d1", "mysuru", "Mysuru", "karnataka", "Karnataka");
const withData = () =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: { offices: [{ name: "Taluk office" }] } }), { status: 200 })));

describe("generateInsightDetailed on a dead AI key", () => {
  it("reports key-rejected with the one clear message, and writes nothing", async () => {
    withData();
    aiBehaviour = async () => {
      throw new AIKeyRejectedError();
    };
    const out = await run();
    expect(out).toEqual({ status: "key-rejected", error: AI_KEY_REJECTED_MESSAGE });
    expect(upserts).toHaveLength(0);
  });

  it("an ordinary AI failure is still just an error (the cron carries on)", async () => {
    withData();
    aiBehaviour = async () => {
      throw new Error("All 4 model(s) failed for purpose \"insight\": timeouts");
    };
    const out = await run();
    expect(out.status).toBe("error");
    expect(upserts).toHaveLength(0);
  });

  it("a module with no data makes no AI call at all", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 })));
    const spy = vi.fn(async () => ({}));
    aiBehaviour = spy;
    expect((await run()).status).toBe("empty");
    expect(spy).not.toHaveBeenCalled();
  });
});
