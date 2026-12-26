// ── ForThePeople.in — District Dashboard Modules ─────────────
//
// Single source of truth for the topics of a district: the side menu, the
// six tabs and the pills under them, "All topics", the overview and the "See also"
// links (docs/MODULE-MAP.md):
//
//   Today · Who runs it · Money · Daily life · Get help · About
//
// Each topic names its `group`; the order inside a group is the order of
// this array. `priority` (1 = first) is derived from that order, so adding a
// topic is one line in the right place. Routes (slugs) never change.
//
// `label`, `description` and the group `label` are the English fallback
// only. Every language reads them from the `moduleNames`,
// `moduleDescriptions` and `moduleGroups` messages (useModuleText).

import {
  LayoutDashboard, Map, Users, Waves, Factory,
  PiggyBank, Wheat, BarChart3, Cloud, Shield,
  ScrollText, FileText, Vote, Bus, Droplets,
  Home, Zap, GraduationCap, Tractor,
  ClipboardList, FilePen, Building, Scale, Heart,
  AlertTriangle, Building2, Handshake, Newspaper,
  Database, Flame, Star, BookOpen, History, HardHat, Gavel,
  CalendarDays, IndianRupee, Landmark, LifeBuoy, MapPinned,
  CalendarHeart, Gauge, Coins, ShoppingBasket, Droplet, Baby, TrafficCone, BriefcaseBusiness, TreePine, Thermometer, Castle, Puzzle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Hue } from "@/lib/design/hues";

// ── Groups ─────────────────────────────────────────────────

/** Message key of a topic group (`moduleGroups.<key>`), in tab order. */
export type ModuleGroupKey = "today" | "whoRuns" | "money" | "dailyLife" | "getHelp" | "about";

export interface ModuleGroup {
  key: ModuleGroupKey;
  /** English fallback; the shown text comes from `moduleGroups.<key>`. */
  label: string;
  /** Its tab's line icon and colour. Topics have emoji, groups have these. */
  icon: LucideIcon;
  hue: Hue;
  /** The question the group answers (docs/MODULE-MAP.md). English, for docs and tooling. */
  question: string;
}

/** The six groups of a district (docs/DESIGN-SYSTEM.md). */
export const MODULE_GROUPS: readonly ModuleGroup[] = [
  { key: "today",     label: "Today",       icon: CalendarDays, hue: "blue",   question: "What is happening in my district today?" },
  { key: "whoRuns",   label: "Who runs it", icon: Landmark,     hue: "indigo", question: "Who is in charge, and are they doing their job?" },
  { key: "money",     label: "Money",       icon: IndianRupee,  hue: "amber",  question: "Where does the money go?" },
  { key: "dailyLife", label: "Daily life",  icon: Home,         hue: "teal",   question: "Do I have water, power, a bus, a doctor, a school, a fair crop price?" },
  { key: "getHelp",   label: "Get help",    icon: LifeBuoy,     hue: "rose",   question: "What can I get, who do I call, and how do I apply?" },
  { key: "about",     label: "About",       icon: MapPinned,    hue: "green",  question: "What is my district like, and can I trust these figures?" },
];

// ── Modules ────────────────────────────────────────────────

export interface SidebarModule {
  slug: string;
  /** English fallback; the shown text comes from `moduleNames.<slug>`. */
  label: string;
  /** One emoji per module, unique across the registry. */
  emoji: string;
  icon: LucideIcon;
  /** English fallback; the shown text comes from `moduleDescriptions.<slug>`. */
  description: string;
  group: ModuleGroupKey;
  /**
   * Modules people mix up with this one (docs/MODULE-MAP.md "Pairs that
   * used to be confusing"). Rendered as "See also" at the end of the page.
   */
  related?: readonly string[];
  /** 1 = first. Derived from the array order below. */
  priority: number;
  /**
   * v5: how old this module's main dataset may get before the page says so
   * (StaleDataNotice), how often its source publishes, and how the data
   * reaches us (VerifyPanel). Undefined for pages that show no dataset of
   * their own (overview, supporters, data sources, update log).
   */
  freshness?: FreshnessRule;
}

// ── Freshness rules (v5) ───────────────────────────────────
//
// One rule per module for its MAIN dataset. /api/data/freshness compares the
// newest date it finds in the database with `maxAgeHours`; when the data is
// older, the line under the title says how old it is (StaleDataNotice) and
// "How we know this" marks it late. Thresholds follow how often the SOURCE
// publishes, with some slack — not how often we would like it to.

/** How often the source publishes new data (VerifyPanel "Should update"). */
export type UpdateEvery =
  | "hourly"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "election"
  | "census"
  | "onChange";

/**
 * How the data reaches ForThePeople.in (VerifyPanel "How we get it"):
 *   auto      — an automatic feed from the source (weather, mandi, dams, news)
 *   manual    — entered by hand from a named document or portal
 *   news      — picked from news reports
 *   reference — written by our team (guides, templates, maps); no data date
 */
export type CollectMethod = "auto" | "manual" | "news" | "reference";

export interface FreshnessRule {
  /** Older than this = "late". null = reference content that never goes stale. */
  maxAgeHours: number | null;
  every: UpdateEvery;
  method: CollectMethod;
  /** An official portal where a visitor can check the figures themselves. */
  portal?: string;
}

type ModuleEntry = Omit<SidebarModule, "priority">;

// Order = the order in the tabs and in "All topics". Keep each group together.
const MODULES: readonly ModuleEntry[] = [
  // Today
  { group: "today", slug: "overview",   label: "Overview",          emoji: "📊", icon: LayoutDashboard, description: "Your district on one page" },
  { group: "today", slug: "news",       label: "News",              emoji: "📰", icon: Newspaper,       description: "What the local papers are saying", related: ["alerts"] },
  { group: "today", slug: "alerts",     label: "Alerts & warnings", emoji: "⚠️", icon: AlertTriangle,   description: "Official warnings to act on", related: ["news", "weather"] },
  { group: "today", slug: "weather",    label: "Weather & rain",    emoji: "🌦️", icon: Cloud,           description: "Today's weather and the days ahead" },
  { group: "today", slug: "holidays", label: "Holidays 2027", emoji: "📅", icon: CalendarHeart, description: "Days when government offices are closed", related: ["find-work"] },

  // Who runs it
  { group: "whoRuns", slug: "leadership",     label: "Leaders & officers", emoji: "👥", icon: Users,    description: "Your MP, MLAs and district officers", related: ["elections"] },
  { group: "whoRuns", slug: "elections",      label: "Elections",          emoji: "🗳️", icon: Vote,     description: "When you vote next, and where your polling booth is", related: ["leadership"] },
  { group: "whoRuns", slug: "gram-panchayat", label: "Village councils",   emoji: "🏘️", icon: Building, description: "Village councils and the village jobs scheme" },
  { group: "whoRuns", slug: "courts",         label: "Courts",             emoji: "⚖️", icon: Scale,    description: "How many court cases are waiting, and how fast they finish" },
  { group: "whoRuns", slug: "police",         label: "Police & safety",    emoji: "👮", icon: Shield,   description: "Police stations, and how to report a crime" },
  { group: "whoRuns", slug: "scorecard", label: "How is my district doing?", emoji: "🧭", icon: Gauge, description: "Your district next to the state and India", related: ["family-health", "income"] },

  // Money
  { group: "money", slug: "finance",        label: "Budget",                   emoji: "💰", icon: PiggyBank, description: "Government money for the district" },
  { group: "money", slug: "infrastructure", label: "Government projects",      emoji: "🏗️", icon: HardHat,   description: "Roads, bridges and buildings, and how far along they are" },
  { group: "money", slug: "tenders",        label: "Govt contracts (tenders)", emoji: "📑", icon: Gavel,     description: "Where to find government contracts, and how to bid" },
  { group: "money", slug: "industries",     label: "Local industries",         emoji: "🏭", icon: Factory,   description: "The main industry here, and the companies in it" },
  { group: "money", slug: "income", label: "Income & banks", emoji: "🪙", icon: Coins, description: "What people earn on average, and what banks lend here", related: ["find-work", "finance"] },
  { group: "money", slug: "made-here", label: "Made here", emoji: "🧺", icon: ShoppingBasket, description: "What your district is known for making and growing", related: ["industries", "places"] },

  // Daily life
  { group: "dailyLife", slug: "jjm",       label: "Tap water",          emoji: "🚰", icon: Droplets,      description: "How many homes have a tap connection", related: ["water"] },
  { group: "dailyLife", slug: "water",     label: "Dams & rivers",      emoji: "🌊", icon: Waves,        description: "How full the dams are", related: ["jjm", "weather"] },
  { group: "dailyLife", slug: "groundwater", label: "Water under the ground", emoji: "💧", icon: Droplet, description: "Is more taken out than the rain puts back?", related: ["water", "jjm"] },
  { group: "dailyLife", slug: "power",     label: "Power cuts",         emoji: "⚡", icon: Zap,           description: "Planned power cuts and who to call" },
  { group: "dailyLife", slug: "transport", label: "Buses & trains",     emoji: "🚌", icon: Bus,           description: "Bus routes and trains" },
  { group: "dailyLife", slug: "road-safety", label: "Road safety", emoji: "🚦", icon: TrafficCone, description: "How many people die on our roads", related: ["transport", "police"] },
  { group: "dailyLife", slug: "health",    label: "Hospitals & health", emoji: "🏥", icon: Heart,         description: "Hospitals, health centres and numbers to call" },
  { group: "dailyLife", slug: "family-health", label: "Family health", emoji: "👶", icon: Baby, description: "How mothers, children and homes are doing", related: ["health", "schools"] },
  { group: "dailyLife", slug: "schools",   label: "Schools",            emoji: "🎓", icon: GraduationCap, description: "Schools, students and teachers" },
  { group: "dailyLife", slug: "crops", label: "Crop prices",         emoji: "🌾", icon: Wheat,   description: "Farmers' market prices for your crops, with dates", related: ["farm"] },
  { group: "dailyLife", slug: "farm",  label: "Farm & soil advice",  emoji: "🚜", icon: Tractor, description: "Soil health and advice to grow better crops", related: ["crops", "weather"] },

  // Get help
  { group: "getHelp", slug: "citizen-corner", label: "Helplines & your rights",   emoji: "📞", icon: Handshake,     description: "Numbers to call and rights you have", related: ["responsibility", "file-rti"] },
  { group: "getHelp", slug: "services", label: "How to get certificates", emoji: "🧾", icon: FileText,   description: "Steps and documents for certificates and land records", related: ["offices", "schemes"] },
  { group: "getHelp", slug: "offices",  label: "Govt offices near you",   emoji: "🏢", icon: Building2,  description: "Where each office is, and when it is open", related: ["services"] },
  { group: "getHelp", slug: "schemes",  label: "Govt schemes",            emoji: "📋", icon: ScrollText, description: "Schemes you may get, and how to apply", related: ["housing", "services"] },
  { group: "getHelp", slug: "housing",  label: "Housing schemes",         emoji: "🏠", icon: Home,       description: "Government homes (PMAY), and how to apply", related: ["schemes"] },
  { group: "getHelp", slug: "exams",    label: "Exams & jobs",            emoji: "📝", icon: BookOpen,   description: "Government exams and jobs you can apply for" },
  { group: "getHelp", slug: "find-work", label: "Find work", emoji: "💼", icon: BriefcaseBusiness, description: "Free government sites for jobs and skills", related: ["exams", "income"] },
  { group: "getHelp", slug: "responsibility", label: "What you can do",           emoji: "🌱", icon: Flame,         description: "Small things you can do for your district", related: ["citizen-corner"] },
  { group: "getHelp", slug: "file-rti",       label: "Ask the government (RTI)",  emoji: "📜", icon: FilePen,       description: "Write an RTI request, step by step", related: ["rti"] },
  { group: "getHelp", slug: "rti",            label: "RTI replies tracker",       emoji: "🏛️", icon: ClipboardList, description: "How many RTI requests get answered, and how fast", related: ["file-rti"] },

  // About
  { group: "about", slug: "population",           label: "People (census)", emoji: "📈", icon: BarChart3, description: "How many people live here, and who they are" },
  { group: "about", slug: "trees", label: "Trees & forest", emoji: "🌳", icon: TreePine, description: "How much of your district is green", related: ["climate", "groundwater"] },
  { group: "about", slug: "climate", label: "Is it getting hotter?", emoji: "🌡️", icon: Thermometer, description: "Heat and rain since the 1960s", related: ["trees", "weather"] },
  { group: "about", slug: "map",                  label: "Map",             emoji: "🗺️", icon: Map,       description: "Where the district is, and its taluks" },
  { group: "about", slug: "places", label: "Old places to see", emoji: "🏰", icon: Castle, description: "Forts, temples and tombs the country protects", related: ["made-here", "famous-personalities"] },
  { group: "about", slug: "famous-personalities", label: "Famous people",   emoji: "🌟", icon: Star,      description: "Well-known people from this district" },
  { group: "about", slug: "quiz", label: "Quiz: know your district", emoji: "🧩", icon: Puzzle, description: "A few quick questions, with the answers", related: ["scorecard", "places"] },
  { group: "about", slug: "contributors",         label: "Supporters",      emoji: "🤝", icon: Heart,     description: "People who support this district's page" },
  { group: "about", slug: "data-sources", label: "Where our data comes from", emoji: "🔗", icon: Database, description: "Every official source, and when it was last updated" },
  { group: "about", slug: "update-log",   label: "What changed and when",     emoji: "🕒", icon: History,  description: "Every data change, with its date" },
];

const HOUR = 1;
const DAY = 24 * HOUR;
const YEAR = 365 * DAY;

/**
 * Expected maximum age per module (main dataset). Periods are measured from
 * the START of a financial year (budget, housing) and from the END of a
 * calendar year (yearly statistics, the census), so "FY 2026-27" is current
 * until May 2027 and "2024 crime statistics" until the end of 2026.
 */
export const MODULE_FRESHNESS: Readonly<Record<string, FreshnessRule>> = {
  news:                   { maxAgeHours: 24 * HOUR, every: "daily",    method: "auto" },
  alerts:                 { maxAgeHours: 24 * HOUR, every: "onChange", method: "auto",      portal: "https://sachet.ndma.gov.in" },
  // Same as STORED_FRESH_HOURS (src/lib/weather/forecast.ts): two publishing runs.
  weather:                { maxAgeHours: 9 * HOUR,  every: "hourly",   method: "auto",      portal: "https://mausam.imd.gov.in" },
  // Written guidance; the news part of the page carries its own dates.
  responsibility:         { maxAgeHours: null,      every: "onChange", method: "reference" },
  "citizen-corner":       { maxAgeHours: null,      every: "onChange", method: "reference" },
  "file-rti":             { maxAgeHours: null,      every: "onChange", method: "reference", portal: "https://rtionline.gov.in" },
  rti:                    { maxAgeHours: 2 * YEAR,  every: "yearly",   method: "manual" },
  leadership:             { maxAgeHours: 90 * DAY,  every: "onChange", method: "manual" },
  elections:              { maxAgeHours: 6 * YEAR,  every: "election", method: "manual",    portal: "https://results.eci.gov.in" },
  // District MGNREGA figures, read daily by /api/cron/scrape-mgnrega (PORTAL_COLLECTORS).
  "gram-panchayat":       { maxAgeHours: 3 * DAY,   every: "daily",    method: "auto",      portal: "https://nrega.dord.gov.in" },
  // Read from NJDG twice a day by /api/cron/scrape-courts (each district at least daily).
  courts:                 { maxAgeHours: 3 * DAY,   every: "daily",    method: "auto",      portal: "https://njdg.ecourts.gov.in/njdg_v3/" },
  // No "check it yourself" link: the station list is typed in from each
  // state's police website, not NCRB (which publishes crime counts only).
  police:                 { maxAgeHours: 2 * YEAR,  every: "yearly",   method: "manual" },
  finance:                { maxAgeHours: 400 * DAY, every: "yearly",   method: "manual" },
  // A month between updates, and one more before it counts as late.
  infrastructure:         { maxAgeHours: 60 * DAY,  every: "monthly",  method: "news" },
  // Portal link per state: modulePortal() in components/district/shell/sources.ts.
  tenders:                { maxAgeHours: 7 * DAY,   every: "daily",    method: "auto" },
  industries:             { maxAgeHours: YEAR,      every: "yearly",   method: "manual" },
  schemes:                { maxAgeHours: 180 * DAY, every: "onChange", method: "manual",    portal: "https://www.myscheme.gov.in" },
  housing:                { maxAgeHours: 400 * DAY, every: "monthly",  method: "manual",    portal: "https://pmayg.dord.gov.in" },
  services:               { maxAgeHours: YEAR,      every: "onChange", method: "manual" },
  offices:                { maxAgeHours: YEAR,      every: "onChange", method: "manual" },
  exams:                  { maxAgeHours: 14 * DAY,  every: "daily",    method: "auto" },
  // District total, read daily by /api/cron/scrape-jjm (PORTAL_COLLECTORS).
  jjm:                    { maxAgeHours: 3 * DAY,   every: "daily",    method: "auto",      portal: "https://ejalshakti.gov.in/jjmreport/JJMIndia.aspx" },
  water:                  { maxAgeHours: 3 * DAY,   every: "daily",    method: "auto" },
  power:                  { maxAgeHours: 7 * DAY,   every: "onChange", method: "auto" },
  transport:              { maxAgeHours: YEAR,      every: "onChange", method: "manual" },
  health:                 { maxAgeHours: YEAR,      every: "monthly",  method: "manual" },
  // UDISE+ district totals, read weekly by /api/cron/scrape-schools (PORTAL_COLLECTORS).
  schools:                { maxAgeHours: 15 * DAY,  every: "weekly",   method: "auto",      portal: "https://dashboard.udiseplus.gov.in/" },
  crops:                  { maxAgeHours: 7 * DAY,   every: "daily",    method: "auto",      portal: "https://agmarknet.gov.in" },
  farm:                   { maxAgeHours: 30 * DAY,  every: "weekly",   method: "manual",    portal: "https://soilhealth.dac.gov.in" },
  population:             { maxAgeHours: 20 * YEAR, every: "census",   method: "manual",    portal: "https://censusindia.gov.in" },
  map:                    { maxAgeHours: null,      every: "onChange", method: "reference" },
  // Checked facts kept in the repository (src/lib/facts); each page gives its own period.
  holidays:                { maxAgeHours: null,      every: "yearly",   method: "reference" },
  scorecard:               { maxAgeHours: null,      every: "yearly",   method: "reference" },
  income:                  { maxAgeHours: null,      every: "yearly",   method: "reference" },
  "made-here":             { maxAgeHours: null,      every: "yearly",   method: "reference", portal: "https://www.investindia.gov.in/one-district-one-product" },
  groundwater:             { maxAgeHours: null,      every: "yearly",   method: "reference", portal: "https://cgwb.gov.in/en/ground-water-resource-assessment-0" },
  "family-health":         { maxAgeHours: null,      every: "yearly",   method: "reference", portal: "https://www.nfhsiips.in/nfhsuser/index.php" },
  "road-safety":           { maxAgeHours: null,      every: "yearly",   method: "reference" },
  "find-work":             { maxAgeHours: null,      every: "yearly",   method: "reference", portal: "https://www.ncs.gov.in" },
  trees:                   { maxAgeHours: null,      every: "yearly",   method: "reference", portal: "https://fsi.nic.in/forest-report-2023" },
  climate:                 { maxAgeHours: null,      every: "yearly",   method: "reference", portal: "https://open-meteo.com/en/docs/historical-weather-api" },
  places:                  { maxAgeHours: null,      every: "yearly",   method: "reference", portal: "https://asi.nic.in" },
  quiz:                    { maxAgeHours: null,      every: "yearly",   method: "reference" },
  "famous-personalities": { maxAgeHours: null,      every: "onChange", method: "reference" },
};

export const SIDEBAR_MODULES: SidebarModule[] = MODULES.map((m, i) => ({
  ...m,
  priority: i + 1,
  freshness: MODULE_FRESHNESS[m.slug],
}));

const BY_SLUG: Record<string, SidebarModule> = Object.fromEntries(SIDEBAR_MODULES.map((m) => [m.slug, m]));
const GROUP_BY_KEY = Object.fromEntries(MODULE_GROUPS.map((g) => [g.key, g])) as Record<ModuleGroupKey, ModuleGroup>;

/** The registry entry for a slug, or null. */
export function getModule(slug: string | null | undefined): SidebarModule | null {
  return (slug && BY_SLUG[slug]) || null;
}

/** The group a module belongs to, or null for unknown slugs. */
export function getModuleGroup(slug: string | null | undefined): ModuleGroup | null {
  const m = getModule(slug);
  return m ? GROUP_BY_KEY[m.group] : null;
}

/** The freshness rule of a module's main dataset, or null (meta pages, unknown slugs). */
export function getFreshnessRule(slug: string | null | undefined): FreshnessRule | null {
  return (slug && MODULE_FRESHNESS[slug]) || null;
}

/**
 * Topics made from checked facts in the repository (src/lib/facts). Each page
 * says itself where its figures come from (FactNotes), so the district layout
 * adds no "How we know this" under it.
 */
export const FACT_TOPICS: ReadonlySet<string> = new Set([
  "holidays", "scorecard", "income", "made-here", "groundwater", "family-health",
  "road-safety", "find-work", "trees", "climate", "places", "quiz",
]);

/** Related modules ("See also") for a slug, in the order listed. */
export function getRelatedModules(slug: string | null | undefined): SidebarModule[] {
  const m = getModule(slug);
  return (m?.related ?? []).map((s) => BY_SLUG[s]).filter((x): x is SidebarModule => Boolean(x));
}

export type GroupedModules = ModuleGroup & { modules: SidebarModule[] };

/** Modules grouped in MODULE_GROUPS order; empty groups are left out. */
export function getGroupedModules(): GroupedModules[] {
  return MODULE_GROUPS.map((g) => ({ ...g, modules: SIDEBAR_MODULES.filter((m) => m.group === g.key) })).filter(
    (g) => g.modules.length > 0,
  );
}
