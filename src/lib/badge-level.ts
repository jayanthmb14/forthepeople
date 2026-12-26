/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

export function calculateBadgeLevel(activatedAt: Date | null, tier?: string): string | null {
  // Founding Builders get platinum immediately
  if (tier === "founder") return "platinum";
  if (!activatedAt) return null;
  const months = Math.floor(
    (Date.now() - activatedAt.getTime()) / (30 * 24 * 60 * 60 * 1000)
  );
  if (months >= 24) return "platinum";
  if (months >= 12) return "gold";
  if (months >= 6) return "silver";
  if (months >= 3) return "bronze";
  return null;
}

export function getMonthsActive(activatedAt: Date | null): number {
  if (!activatedAt) return 0;
  return Math.floor(
    (Date.now() - activatedAt.getTime()) / (30 * 24 * 60 * 60 * 1000)
  );
}
