/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The topics of the India pages: names, groups and official sources.
 *
 * Numbers never live here. Every figure comes from IndiaIndicator (and
 * IndiaTimeSeries / IndiaStateBreakdown); a topic with no published figure is
 * listed by name only, without a link (src/lib/india/topics.ts).
 * Titles are the English fallback; the words shown come from page_india
 * "mod.<slug>".
 */

export type IndiaModuleCategory =
  | "snapshot"
  | "demographics"
  | "economy"
  | "budget"
  | "agriculture"
  | "livestock"
  | "wildlife"
  | "infrastructure"
  | "energy"
  | "health"
  | "education"
  | "defence"
  | "justice"
  | "elections"
  | "science"
  | "trade"
  | "tourism"
  | "sports"
  | "custom";

export type IndiaModuleStatus = "live" | "beta" | "coming_soon" | "planned";

export interface IndiaModuleSource {
  /** Key into INDIA_SOURCES (src/lib/india/india-sources.ts). */
  sourceKey: string;
  type: "API" | "Static" | "Collected" | "RSS" | "Institutional";
  refresh: "Daily" | "Weekly" | "Monthly" | "Quarterly" | "Annual" | "Event-driven" | "Manual";
}

export interface IndiaModuleDef {
  /** URL-safe slug; also the moduleSlug stored in IndiaIndicator. */
  slug: string;
  category: IndiaModuleCategory;
  /** Slug of the group this topic belongs to (india-super-categories.ts). */
  superCategory: string;
  /** "data" = figures; "editorial" = an explainer. */
  contentType: "data" | "editorial";
  /** Heading inside a group page (ALL CAPS), e.g. "JUSTICE". */
  subGroup?: string;
  title: string;
  /** The topic's one picture, the same in the bar, on its card and in its title. */
  emoji: string;
  /**
   * "live" only when the topic has at least one published figure. Check after
   * a data change: npx tsx scripts/check-india-module-status.ts (read-only).
   */
  status: IndiaModuleStatus;
  /** Order inside its group. */
  displayOrder: number;
  sources: IndiaModuleSource[];
  /** Key under "india.disclaimers" for sensitive topics (defence, health …). */
  legalNote?: string;
}

export const INDIA_MODULES: IndiaModuleDef[] = [
  // ── Snapshot & Demographics ────────────────────────────────
  {
    slug: "national-snapshot",
    emoji: "🇮🇳",
    category: "snapshot",
    superCategory: "macro-snapshot",
    contentType: "data",
    title: "National Snapshot",
    status: "live",
    displayOrder: 7,
    sources: [
      { sourceKey: "MHA", type: "Static", refresh: "Annual" },
      { sourceKey: "CONSTITUTION", type: "Static", refresh: "Annual" },
      { sourceKey: "SOI", type: "Static", refresh: "Annual" },
      { sourceKey: "LGD", type: "Collected", refresh: "Monthly" },
    ],
  },
  {
    slug: "demographics-population",
    emoji: "👥",
    category: "demographics",
    superCategory: "macro-snapshot",
    contentType: "data",
    title: "Population & Demographics",
    status: "live",
    displayOrder: 4,
    sources: [
      { sourceKey: "CENSUS", type: "Collected", refresh: "Annual" },
      { sourceKey: "MoSPI", type: "Collected", refresh: "Annual" },
    ],
  },

  // ── Economy ────────────────────────────────────────────────
  {
    slug: "economy-gdp",
    emoji: "📈",
    category: "economy",
    superCategory: "macro-snapshot",
    contentType: "data",
    title: "Economy & GDP",
    status: "live",
    displayOrder: 1,
    sources: [
      { sourceKey: "MoSPI", type: "Collected", refresh: "Quarterly" },
      { sourceKey: "RBI", type: "Collected", refresh: "Quarterly" },
    ],
  },
  {
    slug: "economy-inflation",
    emoji: "🛒",
    category: "economy",
    superCategory: "macro-snapshot",
    contentType: "data",
    title: "Inflation & Prices",
    status: "live",
    displayOrder: 2,
    sources: [
      { sourceKey: "MoSPI", type: "Collected", refresh: "Monthly" },
      { sourceKey: "EAINDUSTRY_WPI", type: "Collected", refresh: "Monthly" },
    ],
  },
  {
    slug: "economy-employment",
    emoji: "💼",
    category: "economy",
    superCategory: "macro-snapshot",
    contentType: "data",
    title: "Employment (PLFS)",
    status: "coming_soon",
    displayOrder: 3,
    sources: [{ sourceKey: "MoSPI", type: "Collected", refresh: "Monthly" }],
  },

  // ── Budget ────────────────────────────────────────────────
  {
    slug: "budget-union",
    emoji: "💰",
    category: "budget",
    superCategory: "macro-snapshot",
    contentType: "data",
    title: "Union Budget",
    status: "live",
    displayOrder: 5,
    sources: [
      { sourceKey: "MoF_BUDGET", type: "Collected", refresh: "Annual" },
      { sourceKey: "CGA", type: "Collected", refresh: "Monthly" },
    ],
  },
  {
    slug: "budget-gst",
    emoji: "🧾",
    category: "budget",
    superCategory: "macro-snapshot",
    contentType: "data",
    title: "GST Collections",
    status: "live",
    displayOrder: 6,
    sources: [{ sourceKey: "GST_COUNCIL", type: "Collected", refresh: "Monthly" }],
  },

  // ── Agriculture ───────────────────────────────────────────
  {
    slug: "agriculture-production",
    emoji: "🌾",
    category: "agriculture",
    superCategory: "agriculture-livestock",
    contentType: "data",
    subGroup: "AGRICULTURE",
    title: "Crop Production",
    status: "live",
    displayOrder: 1,
    sources: [
      { sourceKey: "DAFW", type: "Collected", refresh: "Quarterly" },
      { sourceKey: "AGMARKNET", type: "Collected", refresh: "Monthly" },
    ],
  },
  {
    slug: "agriculture-plantation",
    emoji: "🍃",
    category: "agriculture",
    superCategory: "agriculture-livestock",
    contentType: "data",
    subGroup: "AGRICULTURE",
    title: "Plantation Crops",
    status: "coming_soon",
    displayOrder: 3,
    sources: [{ sourceKey: "COMMERCE", type: "Collected", refresh: "Annual" }],
  },
  {
    slug: "agriculture-pmkisan",
    emoji: "👨‍🌾",
    category: "agriculture",
    superCategory: "agriculture-livestock",
    contentType: "data",
    subGroup: "AGRICULTURE",
    title: "PM-KISAN",
    status: "live",
    displayOrder: 2,
    sources: [{ sourceKey: "PMKISAN", type: "Collected", refresh: "Monthly" }],
  },

  // ── Livestock ─────────────────────────────────────────────
  {
    slug: "livestock-census",
    emoji: "🐄",
    category: "livestock",
    superCategory: "agriculture-livestock",
    contentType: "data",
    subGroup: "LIVESTOCK",
    title: "Livestock & Dairy",
    status: "coming_soon",
    displayOrder: 4,
    sources: [{ sourceKey: "DAHD", type: "Collected", refresh: "Annual" }],
  },
  {
    slug: "livestock-fisheries",
    emoji: "🐟",
    category: "livestock",
    superCategory: "agriculture-livestock",
    contentType: "data",
    subGroup: "LIVESTOCK",
    title: "Fisheries",
    status: "live",
    displayOrder: 5,
    sources: [{ sourceKey: "DAFW", type: "Collected", refresh: "Annual" }],
  },

  // ── Wildlife ──────────────────────────────────────────────
  {
    slug: "wildlife-forests",
    emoji: "🌳",
    category: "wildlife",
    superCategory: "wildlife-forests",
    contentType: "data",
    title: "Forests & Wildlife",
    status: "live",
    displayOrder: 1,
    sources: [{ sourceKey: "FSI", type: "Collected", refresh: "Annual" }],
  },
  {
    slug: "wildlife-tigers",
    emoji: "🐅",
    category: "wildlife",
    superCategory: "wildlife-forests",
    contentType: "data",
    title: "Tiger Conservation",
    status: "live",
    displayOrder: 2,
    sources: [
      { sourceKey: "NTCA", type: "Institutional", refresh: "Annual" },
      { sourceKey: "PROJECT_TIGER", type: "Institutional", refresh: "Annual" },
      { sourceKey: "WII", type: "Institutional", refresh: "Annual" },
      { sourceKey: "FSI", type: "Institutional", refresh: "Annual" },
    ],
  },
  {
    slug: "wildlife-protected-areas",
    emoji: "🦁",
    category: "wildlife",
    superCategory: "wildlife-forests",
    contentType: "data",
    title: "National Parks & Sanctuaries",
    status: "coming_soon",
    displayOrder: 3,
    sources: [{ sourceKey: "WII", type: "Collected", refresh: "Quarterly" }],
  },

  // ── Infrastructure ────────────────────────────────────────
  {
    slug: "infra-roads",
    emoji: "🛣️",
    category: "infrastructure",
    superCategory: "infrastructure",
    contentType: "data",
    subGroup: "TRANSPORT",
    title: "Roads & Highways",
    status: "live",
    displayOrder: 1,
    sources: [{ sourceKey: "MORTH", type: "Collected", refresh: "Quarterly" }],
  },
  {
    slug: "infra-railways",
    emoji: "🚆",
    category: "infrastructure",
    superCategory: "infrastructure",
    contentType: "data",
    subGroup: "TRANSPORT",
    title: "Railways",
    status: "coming_soon",
    displayOrder: 2,
    sources: [{ sourceKey: "RAILWAYS", type: "Collected", refresh: "Annual" }],
  },
  {
    slug: "infra-aviation",
    emoji: "✈️",
    category: "infrastructure",
    superCategory: "infrastructure",
    contentType: "data",
    subGroup: "TRANSPORT",
    title: "Aviation",
    status: "live",
    displayOrder: 3,
    sources: [{ sourceKey: "DGCA", type: "Collected", refresh: "Monthly" }],
  },
  {
    slug: "infra-ports",
    emoji: "🚢",
    category: "infrastructure",
    superCategory: "infrastructure",
    contentType: "data",
    subGroup: "TRANSPORT",
    title: "Ports & Shipping",
    status: "coming_soon",
    displayOrder: 7,
    sources: [{ sourceKey: "SHIPMIN", type: "Collected", refresh: "Monthly" }],
  },
  {
    slug: "infra-telecom",
    emoji: "📡",
    category: "infrastructure",
    superCategory: "infrastructure",
    contentType: "data",
    subGroup: "DIGITAL",
    title: "Telecom & Internet",
    status: "live",
    displayOrder: 4,
    sources: [{ sourceKey: "TRAI", type: "Collected", refresh: "Monthly" }],
  },
  {
    slug: "infra-smart-cities",
    emoji: "🏙️",
    category: "infrastructure",
    superCategory: "infrastructure",
    contentType: "data",
    subGroup: "URBAN",
    title: "Smart Cities Mission",
    status: "coming_soon",
    displayOrder: 8,
    sources: [{ sourceKey: "MOHUA", type: "Collected", refresh: "Monthly" }],
  },

  // ── Energy ────────────────────────────────────────────────
  {
    slug: "energy-power",
    emoji: "⚡",
    category: "energy",
    superCategory: "natural-resources-energy",
    contentType: "data",
    subGroup: "POWER",
    title: "Power Generation",
    status: "live",
    displayOrder: 5,
    sources: [{ sourceKey: "CEA", type: "Collected", refresh: "Monthly" }],
  },
  {
    slug: "energy-renewables",
    emoji: "☀️",
    category: "energy",
    superCategory: "natural-resources-energy",
    contentType: "data",
    subGroup: "POWER",
    title: "Renewable Energy",
    status: "live",
    displayOrder: 6,
    sources: [{ sourceKey: "MNRE", type: "Collected", refresh: "Monthly" }],
  },
  {
    slug: "energy-fuels",
    emoji: "🛢️",
    category: "energy",
    superCategory: "natural-resources-energy",
    contentType: "data",
    title: "Petroleum & Fuels",
    status: "coming_soon",
    displayOrder: 1,
    sources: [{ sourceKey: "PPAC", type: "Collected", refresh: "Monthly" }],
  },
  {
    slug: "energy-coal",
    emoji: "⛏️",
    category: "energy",
    superCategory: "natural-resources-energy",
    contentType: "data",
    title: "Coal",
    status: "coming_soon",
    displayOrder: 2,
    sources: [{ sourceKey: "MOCOAL", type: "Collected", refresh: "Monthly" }],
  },

  // ── Health ────────────────────────────────────────────────
  {
    slug: "health-overview",
    emoji: "🏥",
    category: "health",
    superCategory: "living-standards",
    contentType: "data",
    subGroup: "HEALTH",
    title: "Health Indicators",
    status: "live",
    displayOrder: 1,
    sources: [
      { sourceKey: "MOHFW", type: "Collected", refresh: "Annual" },
      { sourceKey: "RCHIIPS_NFHS", type: "Collected", refresh: "Annual" },
    ],
    legalNote: "health",
  },
  {
    slug: "health-pmjay",
    emoji: "🩺",
    category: "health",
    superCategory: "living-standards",
    contentType: "data",
    subGroup: "HEALTH",
    title: "Ayushman Bharat (PM-JAY)",
    status: "live",
    displayOrder: 2,
    sources: [{ sourceKey: "NHA_PMJAY", type: "Collected", refresh: "Monthly" }],
    legalNote: "health",
  },
  {
    slug: "health-immunisation",
    emoji: "💉",
    category: "health",
    superCategory: "living-standards",
    contentType: "data",
    subGroup: "HEALTH",
    title: "Vaccination & U-WIN",
    status: "coming_soon",
    displayOrder: 3,
    sources: [{ sourceKey: "UWIN", type: "Collected", refresh: "Monthly" }],
    legalNote: "health",
  },

  // ── Education ─────────────────────────────────────────────
  {
    slug: "education-schools",
    emoji: "🏫",
    category: "education",
    superCategory: "living-standards",
    contentType: "data",
    subGroup: "EDUCATION",
    title: "Schools (UDISE+)",
    status: "coming_soon",
    displayOrder: 4,
    sources: [{ sourceKey: "UDISE", type: "Collected", refresh: "Annual" }],
  },
  {
    slug: "education-higher",
    emoji: "🎓",
    category: "education",
    superCategory: "living-standards",
    contentType: "data",
    subGroup: "EDUCATION",
    title: "Higher Education",
    status: "live",
    displayOrder: 5,
    sources: [
      { sourceKey: "AISHE", type: "Collected", refresh: "Annual" },
      { sourceKey: "UGC", type: "Collected", refresh: "Annual" },
      { sourceKey: "AICTE", type: "Collected", refresh: "Annual" },
    ],
  },
  {
    slug: "education-skills",
    emoji: "🛠️",
    category: "education",
    superCategory: "living-standards",
    contentType: "data",
    subGroup: "EDUCATION",
    title: "Skill India",
    status: "coming_soon",
    displayOrder: 6,
    sources: [{ sourceKey: "MSDE", type: "Collected", refresh: "Annual" }],
  },

  // ── Defence ───────────────────────────────────────────────
  {
    slug: "defence-budget",
    emoji: "🛡️",
    category: "defence",
    superCategory: "governance",
    contentType: "data",
    subGroup: "DEFENCE",
    title: "Defence Budget (Public)",
    status: "live",
    displayOrder: 8,
    sources: [
      { sourceKey: "MOD", type: "Collected", refresh: "Annual" },
      { sourceKey: "MoF_BUDGET", type: "Collected", refresh: "Annual" },
    ],
    legalNote: "defence",
  },
  {
    slug: "defence-exports",
    emoji: "📦",
    category: "defence",
    superCategory: "governance",
    contentType: "data",
    subGroup: "DEFENCE",
    title: "Defence Exports",
    status: "live",
    displayOrder: 9,
    sources: [
      { sourceKey: "MOD", type: "Collected", refresh: "Quarterly" },
      { sourceKey: "PIB", type: "Collected", refresh: "Quarterly" },
    ],
    legalNote: "defence",
  },
  {
    slug: "defence-dpsu",
    emoji: "🏭",
    category: "defence",
    superCategory: "governance",
    contentType: "data",
    subGroup: "DEFENCE",
    title: "DPSU Performance",
    status: "live",
    displayOrder: 10,
    sources: [{ sourceKey: "MOD", type: "Collected", refresh: "Annual" }],
    legalNote: "defence",
  },

  // ── Justice ───────────────────────────────────────────────
  {
    slug: "justice-pendency",
    emoji: "⚖️",
    category: "justice",
    superCategory: "governance",
    contentType: "data",
    subGroup: "JUSTICE",
    title: "Court Pendency",
    status: "live",
    displayOrder: 1,
    sources: [{ sourceKey: "NJDG", type: "Collected", refresh: "Weekly" }],
    legalNote: "justice",
  },
  {
    slug: "justice-crime",
    emoji: "🚔",
    category: "justice",
    superCategory: "governance",
    contentType: "data",
    subGroup: "JUSTICE",
    title: "NCRB Crime Statistics",
    status: "coming_soon",
    displayOrder: 2,
    sources: [{ sourceKey: "NCRB", type: "Collected", refresh: "Annual" }],
    legalNote: "justice",
  },
  {
    slug: "justice-police",
    emoji: "👮",
    category: "justice",
    superCategory: "governance",
    contentType: "data",
    subGroup: "JUSTICE",
    title: "Police Strength (BPRD)",
    status: "coming_soon",
    displayOrder: 3,
    sources: [{ sourceKey: "BPRD", type: "Collected", refresh: "Annual" }],
    legalNote: "justice",
  },
  {
    slug: "justice-prisons",
    emoji: "🔒",
    category: "justice",
    superCategory: "governance",
    contentType: "data",
    subGroup: "JUSTICE",
    title: "Prison Statistics",
    status: "coming_soon",
    displayOrder: 4,
    sources: [{ sourceKey: "NCRB", type: "Collected", refresh: "Annual" }],
    legalNote: "justice",
  },

  // ── Elections ─────────────────────────────────────────────
  {
    slug: "elections-loksabha",
    emoji: "🗳️",
    category: "elections",
    superCategory: "governance",
    contentType: "data",
    subGroup: "ELECTIONS",
    title: "Lok Sabha",
    status: "live",
    displayOrder: 5,
    sources: [{ sourceKey: "ECI", type: "Collected", refresh: "Event-driven" }],
    legalNote: "elections",
  },
  {
    slug: "elections-rajyasabha",
    emoji: "🏛️",
    category: "elections",
    superCategory: "governance",
    contentType: "data",
    subGroup: "ELECTIONS",
    title: "Rajya Sabha",
    status: "live",
    displayOrder: 6,
    sources: [
      { sourceKey: "RAJYA_SABHA", type: "Collected", refresh: "Monthly" },
    ],
    legalNote: "elections",
  },
  {
    slug: "elections-turnout",
    emoji: "📊",
    category: "elections",
    superCategory: "governance",
    contentType: "data",
    subGroup: "ELECTIONS",
    title: "Voter Turnout Trends",
    status: "coming_soon",
    displayOrder: 7,
    sources: [{ sourceKey: "ECI", type: "Collected", refresh: "Annual" }],
    legalNote: "elections",
  },

  // ── Science ───────────────────────────────────────────────
  {
    slug: "science-isro",
    emoji: "🚀",
    category: "science",
    superCategory: "innovation",
    contentType: "data",
    subGroup: "SCIENCE",
    title: "ISRO Missions",
    status: "coming_soon",
    displayOrder: 2,
    sources: [{ sourceKey: "ISRO", type: "Collected", refresh: "Event-driven" }],
  },
  {
    slug: "science-rd",
    emoji: "🔬",
    category: "science",
    superCategory: "innovation",
    contentType: "data",
    subGroup: "SCIENCE",
    title: "R&D & Patents",
    status: "live",
    displayOrder: 4,
    sources: [
      { sourceKey: "DST", type: "Collected", refresh: "Annual" },
      { sourceKey: "IPINDIA", type: "Collected", refresh: "Annual" },
    ],
  },
  {
    slug: "science-startups",
    emoji: "🦄",
    category: "science",
    superCategory: "innovation",
    contentType: "data",
    subGroup: "INDUSTRY",
    title: "Startups & Unicorns",
    status: "live",
    displayOrder: 1,
    sources: [
      { sourceKey: "STARTUP_INDIA", type: "Collected", refresh: "Monthly" },
      { sourceKey: "DPIIT", type: "Collected", refresh: "Monthly" },
    ],
  },
  {
    slug: "science-digital",
    emoji: "📱",
    category: "science",
    superCategory: "innovation",
    contentType: "data",
    subGroup: "DIGITAL",
    title: "Digital India (UPI, Aadhaar)",
    status: "live",
    displayOrder: 3,
    sources: [
      { sourceKey: "NPCI", type: "Collected", refresh: "Monthly" },
      { sourceKey: "UIDAI", type: "Collected", refresh: "Monthly" },
    ],
  },

  // ── Trade ─────────────────────────────────────────────────
  {
    slug: "trade-overview",
    emoji: "🌐",
    category: "trade",
    superCategory: "innovation",
    contentType: "data",
    subGroup: "TRADE",
    title: "Foreign Trade",
    status: "coming_soon",
    displayOrder: 5,
    sources: [
      { sourceKey: "COMMERCE", type: "Collected", refresh: "Monthly" },
      { sourceKey: "DGFT", type: "Collected", refresh: "Monthly" },
    ],
  },
  {
    slug: "trade-fdi",
    emoji: "🏦",
    category: "trade",
    superCategory: "innovation",
    contentType: "data",
    subGroup: "TRADE",
    title: "FDI & Investment",
    status: "coming_soon",
    displayOrder: 6,
    sources: [{ sourceKey: "DPIIT", type: "Collected", refresh: "Quarterly" }],
  },
  {
    slug: "trade-diaspora",
    emoji: "💸",
    category: "trade",
    superCategory: "innovation",
    contentType: "data",
    subGroup: "TRADE",
    title: "Diaspora & Remittances",
    status: "live",
    displayOrder: 7,
    sources: [{ sourceKey: "RBI", type: "Collected", refresh: "Annual" }],
  },

  // ── Tourism ───────────────────────────────────────────────
  {
    slug: "tourism-overview",
    emoji: "🧳",
    category: "tourism",
    superCategory: "culture",
    contentType: "data",
    subGroup: "HERITAGE",
    title: "Tourism Statistics",
    status: "coming_soon",
    displayOrder: 2,
    sources: [{ sourceKey: "TOURISM", type: "Collected", refresh: "Monthly" }],
  },
  {
    slug: "tourism-heritage",
    emoji: "🕌",
    category: "tourism",
    superCategory: "culture",
    contentType: "data",
    subGroup: "HERITAGE",
    title: "UNESCO & ASI Heritage",
    status: "live",
    displayOrder: 1,
    sources: [{ sourceKey: "ASI", type: "Collected", refresh: "Quarterly" }],
  },
  {
    slug: "tourism-gi-tags",
    emoji: "🏷️",
    category: "tourism",
    superCategory: "culture",
    contentType: "data",
    subGroup: "HERITAGE",
    title: "GI Tags Registry",
    status: "live",
    displayOrder: 5,
    sources: [{ sourceKey: "IPINDIA", type: "Collected", refresh: "Annual" }],
  },

  // ── Sports ────────────────────────────────────────────────
  {
    slug: "sports-olympics",
    emoji: "🏅",
    category: "sports",
    superCategory: "culture",
    contentType: "data",
    subGroup: "SPORTS",
    title: "Olympic Performance",
    status: "live",
    displayOrder: 3,
    sources: [
      { sourceKey: "IOA", type: "Institutional", refresh: "Event-driven" },
      { sourceKey: "SAI", type: "Collected", refresh: "Annual" },
    ],
  },
  {
    slug: "sports-khelo-india",
    emoji: "🏃",
    category: "sports",
    superCategory: "culture",
    contentType: "data",
    subGroup: "SPORTS",
    title: "Khelo India",
    status: "coming_soon",
    displayOrder: 4,
    sources: [{ sourceKey: "SAI", type: "Collected", refresh: "Annual" }],
  },

  // ── Editorial seeds (Know About India, Phase 3A) ───────────
  {
    slug: "know-india-constitution",
    emoji: "📜",
    category: "custom",
    superCategory: "know-india",
    contentType: "editorial",
    title: "How the Indian Constitution Works",
    status: "planned",
    displayOrder: 1,
    sources: [
      { sourceKey: "NCERT", type: "Institutional", refresh: "Annual" },
      { sourceKey: "CONSTITUTION", type: "Institutional", refresh: "Annual" },
    ],
  },
  {
    slug: "know-india-history-timeline",
    emoji: "🏺",
    category: "custom",
    superCategory: "know-india",
    contentType: "editorial",
    title: "History of India — A Timeline",
    status: "planned",
    displayOrder: 2,
    sources: [
      { sourceKey: "NCERT", type: "Institutional", refresh: "Annual" },
      { sourceKey: "ASI", type: "Institutional", refresh: "Annual" },
    ],
  },
  {
    slug: "know-india-geography-physical",
    emoji: "🗺️",
    category: "custom",
    superCategory: "know-india",
    contentType: "editorial",
    title: "Geography of India — Physical Foundation",
    status: "planned",
    displayOrder: 3,
    sources: [
      { sourceKey: "NCERT", type: "Institutional", refresh: "Annual" },
      { sourceKey: "SOI", type: "Institutional", refresh: "Annual" },
    ],
  },
  {
    slug: "know-india-parliament",
    emoji: "🏛️",
    category: "custom",
    superCategory: "know-india",
    contentType: "editorial",
    title: "How Parliament Functions",
    status: "planned",
    displayOrder: 4,
    sources: [
      { sourceKey: "NCERT", type: "Institutional", refresh: "Annual" },
      { sourceKey: "RAJYA_SABHA", type: "Institutional", refresh: "Annual" },
    ],
  },
  {
    slug: "know-india-elections",
    emoji: "🗳️",
    category: "custom",
    superCategory: "know-india",
    contentType: "editorial",
    title: "How Elections Work in India",
    status: "planned",
    displayOrder: 5,
    sources: [
      { sourceKey: "NCERT", type: "Institutional", refresh: "Annual" },
      { sourceKey: "ECI", type: "Institutional", refresh: "Annual" },
    ],
  },
  {
    slug: "know-india-budget",
    emoji: "📒",
    category: "custom",
    superCategory: "know-india",
    contentType: "editorial",
    title: "How the Union Budget Is Made",
    status: "planned",
    displayOrder: 6,
    sources: [
      { sourceKey: "NCERT", type: "Institutional", refresh: "Annual" },
      { sourceKey: "MoF_BUDGET", type: "Institutional", refresh: "Annual" },
      { sourceKey: "CGA", type: "Institutional", refresh: "Monthly" },
    ],
  },
];

export function getIndiaModuleBySlug(slug: string): IndiaModuleDef | undefined {
  return INDIA_MODULES.find((m) => m.slug === slug);
}
