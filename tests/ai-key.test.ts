/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Pure helpers for "the AI key was rejected" (src/lib/ai-key.ts).
 */
import { describe, expect, it } from "vitest";
import { AI_KEY_REJECTED_MESSAGE, isAuthRejectionStatus, keyFingerprint, rejectionAppliesTo } from "@/lib/ai-key";

describe("ai-key", () => {
  it("only a 401 means the key is rejected (402 is credit, 404 a missing model, 429 a rate limit)", () => {
    expect(isAuthRejectionStatus(401)).toBe(true);
    for (const s of [200, 400, 402, 403, 404, 429, 500, 502]) expect(isAuthRejectionStatus(s)).toBe(false);
  });

  it("fingerprints a key without revealing it, and tells keys apart", () => {
    const a = keyFingerprint("sk-or-aaaa");
    expect(a).toMatch(/^[0-9a-f]{10}$/);
    expect(a).not.toContain("aaaa");
    expect(keyFingerprint("sk-or-aaaa")).toBe(a);
    expect(keyFingerprint("sk-or-bbbb")).not.toBe(a);
    expect(keyFingerprint("")).toBe("");
    expect(keyFingerprint(undefined)).toBe("");
  });

  it("a stored rejection applies only to the key that was rejected", () => {
    const stored = keyFingerprint("old-key");
    expect(rejectionAppliesTo(stored, "old-key")).toBe(true);
    expect(rejectionAppliesTo(stored, "new-key")).toBe(false);
    expect(rejectionAppliesTo(null, "old-key")).toBe(false);
    expect(rejectionAppliesTo("", undefined)).toBe(false);
  });

  it("the message names the action for the owner", () => {
    expect(AI_KEY_REJECTED_MESSAGE.startsWith("AI key rejected — owner action needed")).toBe(true);
    expect(AI_KEY_REJECTED_MESSAGE).toContain("OPENROUTER_API_KEY");
  });
});
