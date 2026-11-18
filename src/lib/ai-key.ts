/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// "The AI key was rejected" — pure helpers (no DB, no Redis, no fetch).
//
// 22 Oct 2026: every OpenRouter call answered 401 {"message":"User not found."}
// (the account behind OPENROUTER_API_KEY is gone). A 401 is about the KEY,
// not the model, so trying the other models of the chain only repeats it:
// the insights run made 24 × 4 failing calls and the news run 10 × 4, and
// each model's error was logged as if it were a separate problem.
// src/lib/ai-provider.ts now stops at the first 401, remembers it for a
// while (keyed to this exact key, so a replaced key is tried at once), and
// every AI job reports ONE message: AI_KEY_REJECTED_MESSAGE.
// ═══════════════════════════════════════════════════════════
import { createHash } from "node:crypto";

/** What every job writes to ScraperLog.error / the admin alert when the key is rejected. */
export const AI_KEY_REJECTED_MESSAGE =
  "AI key rejected — owner action needed: OpenRouter answered 401 (User not found). " +
  "Replace OPENROUTER_API_KEY in Vercel and redeploy; AI cards stay hidden until then.";

/** How long a rejection is remembered (the next job run after that tries the key again). */
export const AI_KEY_REJECTED_TTL_S = 30 * 60;

/** True for the HTTP status that means "this key is not accepted" (not "this model is missing"). */
export function isAuthRejectionStatus(status: number): boolean {
  return status === 401;
}

/**
 * A short, non-reversible tag for a key (first 10 hex chars of its SHA-256),
 * stored with the rejection so a replaced key is not blocked by the old one's
 * failure. Never the key itself.
 */
export function keyFingerprint(key: string | undefined | null): string {
  if (!key) return "";
  return createHash("sha256").update(key).digest("hex").slice(0, 10);
}

/** Is a stored rejection about the key that is configured now? */
export function rejectionAppliesTo(stored: unknown, currentKey: string | undefined | null): boolean {
  return typeof stored === "string" && stored.length > 0 && stored === keyFingerprint(currentKey);
}
