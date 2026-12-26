/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The small line icons of the India pages: one per group, per kind of figure,
 * national symbol, source of power and article. Topics have an emoji instead
 * (`emoji` in src/lib/india/india-modules.ts).
 */

import {
  Atom,
  Baby,
  Bird,
  BookOpenText,
  Briefcase,
  Building,
  Building2,
  Calendar,
  CreditCard,
  Factory,
  Flower2,
  Globe2,
  HandCoins,
  HeartPulse,
  Hospital,
  IndianRupee,
  Landmark,
  Languages,
  Layers,
  Map,
  MapPin,
  Megaphone,
  PawPrint,
  Plane,
  Rocket,
  Route,
  Ruler,
  Scale,
  School,
  Smartphone,
  Sprout,
  Sun,
  Target,
  Theater,
  TreeDeciduous,
  TrendingUp,
  Trophy,
  Users,
  Waves,
  Wheat,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Hue } from "@/lib/design/hues";

/** Group slug → icon (every group in INDIA_SUPER_CATEGORIES; tests/india-look.test.ts). */
export const GROUP_ICON: Record<string, LucideIcon> = {
  "macro-snapshot": TrendingUp,
  "know-india": BookOpenText,
  "living-standards": HeartPulse,
  "wildlife-forests": PawPrint,
  "agriculture-livestock": Wheat,
  "natural-resources-energy": Zap,
  infrastructure: Building,
  governance: Scale,
  innovation: Rocket,
  culture: Theater,
};

export const SYMBOL_ICON = {
  capital: Building2,
  currency: IndianRupee,
  animal: PawPrint,
  bird: Bird,
  flower: Flower2,
  tree: TreeDeciduous,
} as const;

/** Sources of power in the energy mix. */
export const PART_ICON: Record<string, LucideIcon> = { coal: Factory, renewables: Sun, hydro: Waves, nuclear: Atom, other: Layers };

/** Their colours: coal grey, sun yellow, water blue. */
export const PART_HUE: Record<string, Hue> = { coal: "slate", renewables: "yellow", hydro: "sky", nuclear: "violet", other: "pink" };

export const ARTICLE_ICON = { "14": Scale, "19": Megaphone, "21": HeartPulse, "32": Landmark, "370": MapPin } as const;

/** What a figure counts, by the words in its key; the first match wins. */
const METRIC_ICON: readonly [RegExp, LucideIcon][] = [
  [/^school/, School], // before /tea/, which is in "teacher"
  [/rank/, Trophy],
  [/target|goal/, Target],
  [/^unesco_.+_year$|year$/, Calendar],
  [/change|growth|added/, TrendingUp],
  [/infant|imr/, Baby],
  [/life_exp/, HeartPulse],
  [/hosp|doctor|imm_cov|doses/, Hospital],
  [/language/, Languages],
  [/smartphone|aadhaar|digilocker|upi|subscribers/, Smartphone],
  [/card/, CreditCard],
  [/density/, Users],
  [/remittances/, HandCoins],
  [/gdp_ppp|usd/, Globe2],
  [/inr|budget|allocation|exports|inflation/, IndianRupee],
  [/nh_|expressway|route|fastag/, Route],
  [/airport/, Plane],
  [/tree|forest/, TreeDeciduous],
  [/area|km2|sqkm/, Ruler],
  [/tiger|elephant|rhino|livestock|fish/, PawPrint],
  [/rice|wheat|foodgrain|tea/, Wheat],
  [/farmer|soil|insured/, Sprout],
  [/capacity|gw/, Zap],
  [/unicorn|startup|dpiit|satellite/, Rocket],
  [/seats|states|uts|sites|monument|museum/, Landmark],
  [/cases|police|prison|conviction/, Scale],
  [/dpsu/, Factory],
  [/medal/, Trophy],
  [/^workers|unemployed/, Briefcase],
  [/population|people|workforce|voters|enrol|trained|athlete|arrivals/, Users],
];

/** The icon of one figure; without a match, a plain map. */
export function metricIcon(metricKey: string): LucideIcon {
  return METRIC_ICON.find(([words]) => words.test(metricKey))?.[1] ?? Map;
}
