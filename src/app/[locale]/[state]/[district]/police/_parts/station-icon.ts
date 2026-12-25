/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The icon for a police station, from its own (English) name.
import { Anchor, Building2, Laptop, Plane, Shield, TrafficCone, TrainFront, Users, type LucideIcon } from "lucide-react";

const RULES: [RegExp, LucideIcon][] = [
  [/\brailway|\bgrp\b/i, TrainFront],
  [/\bcyber/i, Laptop],
  [/\bwom[ae]n|\bmahila/i, Users],
  [/\btraffic/i, TrafficCone],
  [/\bairport/i, Plane],
  [/\bcoastal|\bharbou?r|\bport\b/i, Anchor],
  [/\bhq\b|headquarter|commissioner|\bsp office/i, Building2],
];

export function stationIcon(name: string): LucideIcon {
  return RULES.find(([re]) => re.test(name))?.[1] ?? Shield;
}
