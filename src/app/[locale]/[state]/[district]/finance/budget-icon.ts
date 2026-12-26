/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The icon for a budget department, sector or tax, from its (English) name.
// More exact words come first: "Water Supply" before "Water Resources".
import {
  Baby, Building2, Bus, Camera, Car, CloudRain, Construction, Factory, Flame, Flower2, GraduationCap, HandHeart, HeartPulse, House,
  IndianRupee, Lightbulb, Receipt, Shield, Shovel, Stamp, Trash2, TreePine, Wheat, Waves, Droplets, Zap, type LucideIcon,
} from "lucide-react";

const RULES: [RegExp, LucideIcon][] = [
  [/municipal corporation|city corporation|municipality|municipal council/i, Building2],
  [/educat|school/i, GraduationCap],
  [/health|hospital|medical/i, HeartPulse],
  [/women|child/i, Baby],
  [/social|welfare|empower/i, HandHeart],
  [/police|home affairs|law enforcement/i, Shield],
  [/fire/i, Flame],
  [/storm ?water/i, CloudRain],
  [/water supply|drinking|sanitation|sewer/i, Droplets],
  [/irrigation|water resource/i, Waves],
  [/agricultur|farm|horticultur/i, Wheat],
  [/solid waste|garbage/i, Trash2],
  [/street ?light/i, Lightbulb],
  [/power|electric|energy/i, Zap],
  [/park|garden/i, Flower2],
  [/forest|environment/i, TreePine],
  [/motor|vehicle/i, Car],
  [/transport|\bbus\b/i, Bus],
  [/stamp|registration/i, Stamp],
  [/road|bridge|infrastructure|public works|\bpwd\b/i, Construction],
  [/rural|panchayat/i, Shovel],
  [/housing|property/i, House],
  [/urban/i, Building2],
  [/industr|commerce/i, Factory],
  [/tourism|heritage|culture/i, Camera],
  [/\btax|\bgst\b|excise|revenue|\bfee/i, Receipt],
];

export function budgetIcon(name: string): LucideIcon {
  return RULES.find(([re]) => re.test(name))?.[1] ?? IndianRupee;
}
