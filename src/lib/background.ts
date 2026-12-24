/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Work that must not delay or fail the answer (e-mail alerts, sorting
 * feedback). The Cloudflare Worker swaps this file for one that keeps the
 * work alive after the answer is sent (scripts/static-site/lib).
 */
export function inBackground(work: Promise<unknown>): void {
  void work.catch((err) => console.error("[background]", err instanceof Error ? err.message : err));
}
