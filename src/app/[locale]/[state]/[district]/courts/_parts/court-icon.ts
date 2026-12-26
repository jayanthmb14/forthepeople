/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The icon for a court, from its kind and NJDG's own (English) name for it.
import { Building2, CarFront, Coins, Gavel, Landmark, Scale, type LucideIcon } from "lucide-react";

export function courtIcon(unit: { name: string; kind: string }): LucideIcon {
  if (unit.kind === "high-court") return Landmark;
  if (/motor|accident/i.test(unit.name)) return CarFront;
  if (/small caus/i.test(unit.name)) return Coins;
  if (/magistrate|\bcmm\b/i.test(unit.name)) return Gavel;
  if (/civil|\bccc\b/i.test(unit.name)) return Scale;
  return Building2;
}
