/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Who an AI analysis is credited to (src/lib/ai-credit.ts). The Mysuru offices
 * card said "Written by Gemini AI (poolside/laguna-s-2.1:free)": the family
 * name was hard-coded for every non-Claude model.
 */
import { describe, expect, it } from "vitest";
import { aiCreditModel, aiCreditName } from "@/lib/ai-credit";

describe("aiCreditName", () => {
  it("never says Gemini for a model that is not Gemini (the Mysuru offices card)", () => {
    expect(aiCreditName("openrouter", "poolside/laguna-s-2.1:free")).toBe("AI");
    expect(aiCreditName("openrouter", "nvidia/nemotron-3-ultra-550b-a55b:free")).toBe("AI");
    expect(aiCreditName("openrouter", "minimax/minimax-m3.1-flash:free")).toBe("AI");
    expect(aiCreditName("openrouter", "z-ai/glm-5.3-flash")).toBe("AI");
  });

  it("names a family only when the model id shows it", () => {
    expect(aiCreditName("openrouter", "google/gemini-3.1-flash-lite")).toBe("Gemini AI");
    expect(aiCreditName("openrouter", "google/gemma-4-26b-a4b-it:free")).toBe("Gemma AI");
    expect(aiCreditName("openrouter", "openai/gpt-5.6-luna")).toBe("OpenAI");
    expect(aiCreditName("openrouter", "anthropic/claude-sonnet-5")).toBe("Claude AI");
    expect(aiCreditName("anthropic", "claude-haiku-4-5-20251001")).toBe("Claude AI");
  });

  it("handles a row with no stored model", () => {
    expect(aiCreditName("anthropic", null)).toBe("Claude AI");
    expect(aiCreditName("openrouter", undefined)).toBe("AI");
    expect(aiCreditName(undefined, "")).toBe("AI");
  });
});

describe("aiCreditModel", () => {
  it("shows the exact stored model id in brackets, or nothing", () => {
    expect(aiCreditModel("poolside/laguna-s-2.1:free")).toBe(" (poolside/laguna-s-2.1:free)");
    expect(aiCreditModel(null)).toBe("");
    expect(aiCreditModel("  ")).toBe("");
  });
});
