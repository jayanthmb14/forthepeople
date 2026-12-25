/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Kinds and levels of a warning: which "what to do" list fits it, and the
// icon and colour it is drawn with. The words are always written too.
import {
  Bell, CircleCheck, CloudLightning, Droplets, Eye, Flame, Info, Mountain, OctagonAlert, Snowflake, Stethoscope, ThermometerSun,
  TrafficCone, TriangleAlert, Waves, ZapOff, type LucideIcon,
} from "lucide-react";
import type { Hue } from "@/lib/design/hues";

export type Level = "critical" | "high" | "medium" | "low" | "info" | "other";

/** The colours follow the IMD idea: red, orange, yellow, green; blue is only information. */
export const LEVEL_LOOK: Record<Level, { icon: LucideIcon; hue: Hue }> = {
  critical: { icon: OctagonAlert, hue: "rose" },
  high: { icon: TriangleAlert, hue: "orange" },
  medium: { icon: Eye, hue: "yellow" },
  low: { icon: CircleCheck, hue: "green" },
  info: { icon: Info, hue: "blue" },
  other: { icon: Bell, hue: "slate" },
};

export type TodoGroup = "flood" | "heat" | "cold" | "storm" | "quake" | "fire" | "water" | "power" | "health" | "travel" | "general";

/** Which "what to do" list fits a kind of warning (todo.<group>.*). */
export function todoGroup(type: string, title: string): TodoGroup {
  const s = `${type} ${title}`.toLowerCase();
  if (/flood|cyclone|inundat/.test(s)) return "flood";
  if (/heat/.test(s)) return "heat";
  if (/cold wave|cold/.test(s)) return "cold";
  if (/rain|storm|thunder|lightning|weather/.test(s)) return "storm";
  if (/land ?slide|earth ?quake|natural_disaster|disaster/.test(s)) return "quake";
  if (/fire|emergency|collapse/.test(s)) return "fire";
  if (/water/.test(s)) return "water";
  if (/power|electric/.test(s)) return "power";
  if (/health|disease|outbreak|dengue|malaria|cholera|covid/.test(s)) return "health";
  if (/road|traffic|transport|strike|bandh|shutdown/.test(s)) return "travel";
  return "general";
}

export const GROUP_ICON: Record<TodoGroup, LucideIcon> = {
  flood: Waves,
  heat: ThermometerSun,
  cold: Snowflake,
  storm: CloudLightning,
  quake: Mountain,
  fire: Flame,
  water: Droplets,
  power: ZapOff,
  health: Stethoscope,
  travel: TrafficCone,
  general: Bell,
};
