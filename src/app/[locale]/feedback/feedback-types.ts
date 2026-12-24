/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

/** Kinds of message the feedback form offers, in this order. */
export const FEEDBACK_TYPES = ["wrong_data", "bug", "suggestion", "data_source", "translation", "praise", "other"] as const;

/** Longest message POST /api/feedback accepts. */
export const MESSAGE_MAX = 2000;

/** The kind asked for in the address (`?type=…`), or "suggestion" when it is missing or unknown. */
export function feedbackType(asked: string | null): string {
  return asked && (FEEDBACK_TYPES as readonly string[]).includes(asked) ? asked : "suggestion";
}
