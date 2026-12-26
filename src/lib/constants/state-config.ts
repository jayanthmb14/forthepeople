/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// SINGLE SOURCE OF TRUTH — Per-State Configuration
// When adding a new state, ONLY add a new entry here.
// ═══════════════════════════════════════════════════════════
import { tenderPortalFor, tenderSourcesFor } from "./tender-portals";

export interface StateConfig {
  slug: string;
  name: string;
  nameLocal: string;

  // Electricity
  discomName: string;
  discomFullName: string;
  discomPortalUrl: string | null;

  // Water
  waterPortalName: string;
  waterPortalUrl: string | null;

  // Transport
  stateTransportName: string;
  stateTransportFullName: string;
  stateTransportUrl: string | null;

  // Education
  boardExamName: string;
  boardName: string;

  // RTI
  stateInformationCommission: string;
  rtiPortalUrl: string | null;

  // Weather / Geography
  agroClimaticZone: string;

  // Governance terminology
  districtHeadTitle: string;
  subDistrictUnit: string;
  subDistrictUnitPlural: string;

  // State police
  policeSystemType: "commissionerate" | "sp";

  // Urban district handling
  healthSubLabel: string;
  villageLabel: string;
  showVillages: boolean;
  gramPanchayatApplicable: boolean;
  jjmApplicable: boolean;
  municipalBody?: string;
  /** Set when a district is split between several local bodies (New Delhi:
   *  NDMC, MCD, Delhi Cantonment Board): the rights card names them all. */
  municipalBodies?: string[];
  /**
   * Usual working days and hours of state government offices, for offices
   * that list no hours of their own (offices page). Set ONLY from an official
   * order or a reputed report of one, with the source in a comment. Absent →
   * the offices page makes no claim about usual hours ("call first").
   * days / someDays: 0 = Sunday … 6 = Saturday; someDays = open on some of
   * these days only (e.g. not the 2nd and 4th Saturdays).
   */
  officeHours?: { days: number[]; someDays: number[]; open: string; close: string };
  waterBoard?: string;
  stateHealthScheme?: string;
  lastElectionYear?: number;
  lastElectionType?: string;

}

// ── Karnataka ──────────────────────────────────────────────
const KARNATAKA: StateConfig = {
  slug: "karnataka",
  name: "Karnataka",
  nameLocal: "ಕರ್ನಾಟಕ",
  discomName: "BESCOM",
  discomFullName: "Bangalore Electricity Supply Company Limited (BESCOM)",
  discomPortalUrl: "https://bescom.karnataka.gov.in",
  waterPortalName: "Karnataka Water Resources Department",
  waterPortalUrl: "https://waterresources.karnataka.gov.in",
  stateTransportName: "KSRTC",
  stateTransportFullName: "Karnataka State Road Transport Corporation (KSRTC)",
  stateTransportUrl: "https://ksrtc.in",
  boardExamName: "SSLC",
  boardName: "Karnataka SSLC Board",
  stateInformationCommission: "Karnataka Information Commission",
  rtiPortalUrl: "https://kic.karnataka.gov.in",
  agroClimaticZone: "Southern Plateau and Hills / South Interior Karnataka",
  districtHeadTitle: "Deputy Commissioner",
  subDistrictUnit: "Taluk",
  subDistrictUnitPlural: "Taluks",
  policeSystemType: "sp",
  healthSubLabel: "Taluk Hospitals",
  villageLabel: "Villages",
  showVillages: true,
  gramPanchayatApplicable: true,
  jjmApplicable: true,
  stateHealthScheme: "Arogya Karnataka",
  // 10:00–17:30 Mon–Sat; 2nd and 4th Saturdays are holidays (Govt of
  // Karnataka holiday notification DPAR 16 HHL 2024, lists "All Second
  // Saturdays, Fourth Saturdays, Sundays"; hours per Deccan Herald on the
  // summer-hours order: "changed from 10 am-5.30 pm"). Checked 28 Sep 2026.
  officeHours: { days: [1, 2, 3, 4, 5], someDays: [6], open: "10:00", close: "17:30" },
  lastElectionYear: 2023,
  lastElectionType: "Karnataka assembly",
};

// ── Telangana ──────────────────────────────────────────────
const TELANGANA: StateConfig = {
  slug: "telangana",
  name: "Telangana",
  nameLocal: "తెలంగాణ",
  discomName: "TGSPDCL",
  discomFullName: "Telangana State Southern Power Distribution Company Limited (TGSPDCL)",
  discomPortalUrl: "https://tgsouthernpower.org",
  waterPortalName: "Telangana Irrigation Department",
  waterPortalUrl: "https://irrigation.telangana.gov.in",
  stateTransportName: "TSRTC",
  stateTransportFullName: "Telangana State Road Transport Corporation (TSRTC)",
  stateTransportUrl: "https://tsrtconline.in",
  boardExamName: "SSC",
  boardName: "Telangana Board of Secondary Education (BSE Telangana)",
  stateInformationCommission: "Telangana State Information Commission",
  rtiPortalUrl: "https://tgic.telangana.gov.in",
  agroClimaticZone: "Southern Plateau and Hills",
  districtHeadTitle: "Collector & District Magistrate",
  subDistrictUnit: "Mandal",
  subDistrictUnitPlural: "Mandals",
  policeSystemType: "commissionerate",
  healthSubLabel: "Area Hospitals",
  villageLabel: "Localities",
  showVillages: false,
  gramPanchayatApplicable: false,
  jjmApplicable: false,
  municipalBody: "GHMC",
  waterBoard: "HMWSSB",
  stateHealthScheme: "Aarogyasri",
  lastElectionYear: 2023,
  lastElectionType: "Telangana assembly",
};

// ── Delhi ──────────────────────────────────────────────────
const DELHI: StateConfig = {
  slug: "delhi",
  name: "Delhi",
  nameLocal: "दिल्ली",
  discomName: "BSES / TPDDL",
  discomFullName: "BSES Rajdhani / BSES Yamuna / Tata Power Delhi Distribution Limited",
  discomPortalUrl: "https://www.bsesdelhi.com",
  waterPortalName: "Delhi Jal Board",
  waterPortalUrl: "https://delhijalboard.delhi.gov.in",
  stateTransportName: "DTC / DMRC",
  stateTransportFullName: "Delhi Transport Corporation (DTC) / Delhi Metro Rail Corporation (DMRC)",
  stateTransportUrl: "https://dtc.delhi.gov.in",
  boardExamName: "CBSE",
  boardName: "Central Board of Secondary Education (CBSE)",
  stateInformationCommission: "Central Information Commission",
  rtiPortalUrl: "https://cic.gov.in",
  agroClimaticZone: "Trans-Gangetic Plains",
  districtHeadTitle: "District Magistrate",
  subDistrictUnit: "Tehsil",
  subDistrictUnitPlural: "Tehsils",
  policeSystemType: "commissionerate",
  healthSubLabel: "Zonal Hospitals",
  villageLabel: "Wards",
  showVillages: false,
  gramPanchayatApplicable: false,
  jjmApplicable: false,
  municipalBody: "MCD",
  waterBoard: "DJB",
  stateHealthScheme: "Delhi Arogya Kosh",
  lastElectionYear: 2025,
  lastElectionType: "Delhi assembly",
};

// ── Maharashtra ────────────────────────────────────────────
// State-wide values. Mumbai (BEST/Adani power, BMC, no village councils)
// is an exception and lives in DISTRICT_OVERRIDES below, so Pune and every
// other Maharashtra district no longer inherit Mumbai's settings.
const MAHARASHTRA: StateConfig = {
  slug: "maharashtra",
  name: "Maharashtra",
  nameLocal: "महाराष्ट्र",
  discomName: "MSEDCL (Mahavitaran)",
  discomFullName: "Maharashtra State Electricity Distribution Company Limited (MSEDCL / Mahavitaran)",
  discomPortalUrl: "https://www.mahadiscom.in",
  waterPortalName: "Maharashtra Water Resources Department",
  waterPortalUrl: "https://wrd.maharashtra.gov.in",
  stateTransportName: "MSRTC",
  stateTransportFullName: "Maharashtra State Road Transport Corporation (MSRTC)",
  stateTransportUrl: "https://msrtc.maharashtra.gov.in",
  boardExamName: "SSC",
  boardName: "Maharashtra State Board of Secondary Education",
  stateInformationCommission: "Maharashtra State Information Commission",
  rtiPortalUrl: "https://sic.maharashtra.gov.in",
  agroClimaticZone: "Western Plateau and Hills",
  districtHeadTitle: "Collector & District Magistrate",
  subDistrictUnit: "Taluka",
  subDistrictUnitPlural: "Talukas",
  policeSystemType: "commissionerate",
  healthSubLabel: "Sub-District Hospitals",
  villageLabel: "Villages",
  showVillages: true,
  gramPanchayatApplicable: true,
  jjmApplicable: true,
  stateHealthScheme: "MJPJAY",
  // Five-day week since 29 Feb 2020: Mon–Fri 9:45 am – 6:15 pm, closed on
  // Saturdays (state cabinet decision, Feb 2020; Free Press Journal, "New
  // working hours for govt employees across the state: 9.45am to 6.15pm").
  // Checked 28 Sep 2026.
  officeHours: { days: [1, 2, 3, 4, 5], someDays: [], open: "09:45", close: "18:15" },
  lastElectionYear: 2024,
  lastElectionType: "Maharashtra assembly",
};

// ── West Bengal ────────────────────────────────────────────
const WEST_BENGAL: StateConfig = {
  slug: "west-bengal",
  name: "West Bengal",
  nameLocal: "পশ্চিমবঙ্গ",
  discomName: "CESC / WBSEDCL",
  discomFullName: "CESC Limited (Kolkata) / West Bengal State Electricity Distribution Company Limited",
  discomPortalUrl: "https://www.cesc.co.in",
  waterPortalName: "West Bengal Irrigation & Waterways Department",
  waterPortalUrl: "https://wbiwd.gov.in",
  stateTransportName: "SBSTC / Kolkata Metro",
  stateTransportFullName: "South Bengal State Transport Corporation (SBSTC) / Kolkata Metro",
  stateTransportUrl: null,
  boardExamName: "Madhyamik",
  boardName: "West Bengal Board of Secondary Education (WBBSE)",
  stateInformationCommission: "West Bengal Information Commission",
  rtiPortalUrl: "https://wbic.gov.in",
  agroClimaticZone: "Lower Gangetic Plain",
  districtHeadTitle: "District Magistrate",
  subDistrictUnit: "Block",
  subDistrictUnitPlural: "Blocks",
  policeSystemType: "commissionerate",
  healthSubLabel: "Block Hospitals",
  villageLabel: "Wards",
  showVillages: false,
  gramPanchayatApplicable: false,
  jjmApplicable: false,
  municipalBody: "KMC",
  waterBoard: "KMC Water Supply",
  stateHealthScheme: "Swasthya Sathi",
  lastElectionYear: 2021,
  lastElectionType: "West Bengal assembly",
};

// ── Tamil Nadu ─────────────────────────────────────────────
const TAMIL_NADU: StateConfig = {
  slug: "tamil-nadu",
  name: "Tamil Nadu",
  nameLocal: "தமிழ்நாடு",
  // TANGEDCO was split up and its distribution arm renamed Tamil Nadu Power
  // Distribution Corporation Limited (TNPDCL); the Registrar of Companies
  // approved the new name on 27 June 2024 (DT Next, "Union govt approves
  // TANGEDCO renaming to TNPDCL"). Site checked 2026-09-28: www.tnpdcl.org
  // ("Welcome to TNPDCL"); www.tangedco.gov.in no longer resolves.
  discomName: "TNPDCL",
  discomFullName: "Tamil Nadu Power Distribution Corporation Limited (TNPDCL)",
  discomPortalUrl: "https://www.tnpdcl.org",
  waterPortalName: "Tamil Nadu Public Works Department (Water Resources)",
  waterPortalUrl: "https://www.tn.gov.in/department/38",
  stateTransportName: "TNSTC / Chennai Metro",
  stateTransportFullName: "Tamil Nadu State Transport Corporation (TNSTC) / Chennai Metro Rail",
  stateTransportUrl: "https://www.tnstc.in",
  boardExamName: "SSLC",
  boardName: "Tamil Nadu Directorate of Government Examinations",
  stateInformationCommission: "Tamil Nadu Information Commission",
  rtiPortalUrl: "https://tnsic.gov.in",
  agroClimaticZone: "East Coast Plains and Hills",
  districtHeadTitle: "Collector",
  subDistrictUnit: "Taluk",
  subDistrictUnitPlural: "Taluks",
  policeSystemType: "commissionerate",
  healthSubLabel: "Taluk Hospitals",
  villageLabel: "Villages",
  showVillages: false,
  gramPanchayatApplicable: false,
  jjmApplicable: false,
  municipalBody: "GCC",
  waterBoard: "CMWSSB",
  stateHealthScheme: "CMCHIS",
  lastElectionYear: 2021,
  lastElectionType: "Tamil Nadu assembly",
};

// ── Uttar Pradesh ─────────────────────────────────────────
const UTTAR_PRADESH: StateConfig = {
  slug: "uttar-pradesh",
  name: "Uttar Pradesh",
  nameLocal: "उत्तर प्रदेश",
  discomName: "UPPCL / LESA",
  discomFullName: "Uttar Pradesh Power Corporation Limited / Lucknow Electricity Supply Administration",
  discomPortalUrl: "https://www.uppcl.org",
  waterPortalName: "UP Jal Nigam / Jal Kal Vibhag",
  waterPortalUrl: "https://jn.upsdc.gov.in",
  stateTransportName: "UPSRTC / LMRC",
  stateTransportFullName: "Uttar Pradesh State Road Transport Corporation (UPSRTC) / Lucknow Metro Rail Corporation",
  stateTransportUrl: "https://www.upsrtc.com",
  boardExamName: "UP Board",
  boardName: "Uttar Pradesh Madhyamik Shiksha Parishad",
  stateInformationCommission: "UP State Information Commission",
  rtiPortalUrl: "https://upsic.up.gov.in",
  agroClimaticZone: "Upper Gangetic Plains",
  districtHeadTitle: "District Magistrate",
  subDistrictUnit: "Tehsil",
  subDistrictUnitPlural: "Tehsils",
  policeSystemType: "commissionerate",
  healthSubLabel: "Community Health Centres",
  villageLabel: "Villages",
  showVillages: true,
  gramPanchayatApplicable: true,
  jjmApplicable: true,
  municipalBody: "LMC",
  waterBoard: "Jal Kal Vibhag",
  stateHealthScheme: "Ayushman Bharat UP",
  lastElectionYear: 2022,
  lastElectionType: "Uttar Pradesh assembly",
};

// ── Config registry ────────────────────────────────────────
// NOTE: Telangana, Delhi, West Bengal and Tamil Nadu have one live district
// each (Hyderabad, New Delhi, Kolkata, Chennai), all fully urban, so their
// state entries above still carry metro values (no village councils, city
// water board). When a rural district of one of these states goes live,
// move the metro values into DISTRICT_OVERRIDES and make the state entry
// state-wide, as was done for Maharashtra.
const STATE_CONFIGS: Record<string, StateConfig> = {
  karnataka: KARNATAKA,
  telangana: TELANGANA,
  delhi: DELHI,
  maharashtra: MAHARASHTRA,
  "west-bengal": WEST_BENGAL,
  "tamil-nadu": TAMIL_NADU,
  "uttar-pradesh": UTTAR_PRADESH,
};

// ── Per-district overrides ─────────────────────────────────
// Only what differs from the state entry. Keyed "<state>/<district>".
// Read through getStateConfig(state, district): pages under
// /[state]/[district]/ should always pass the district.
type DistrictOverride = Partial<Omit<StateConfig, "slug" | "name" | "nameLocal">>;

const DISTRICT_OVERRIDES: Record<string, DistrictOverride> = {
  // Mumbai city + suburbs: BEST (island city) and Adani Electricity
  // (suburbs); BMC runs water; no village councils or JJM (fully urban).
  "maharashtra/mumbai": {
    discomName: "BEST / Adani",
    discomFullName: "BEST Undertaking / Adani Electricity Mumbai Limited",
    discomPortalUrl: "https://www.bestundertaking.com",
    stateTransportName: "MSRTC / BEST",
    stateTransportFullName: "Maharashtra State Road Transport Corporation (MSRTC) / BEST",
    agroClimaticZone: "West Coast Plains and Ghats",
    showVillages: false,
    gramPanchayatApplicable: false,
    jjmApplicable: false,
    municipalBody: "BMC",
    waterBoard: "BMC Water Dept",
  },
  // Kolkata has no blocks; the city corporation is divided into boroughs.
  "west-bengal/kolkata": {
    subDistrictUnit: "Borough",
    subDistrictUnitPlural: "Boroughs",
  },
  // Pune: two city corporations (PMC, PCMC) plus about 1,400 gram
  // panchayats in the rural talukas; MSEDCL supplies power; PMPML runs
  // city buses. Village councils and JJM apply (state defaults).
  "maharashtra/pune": {
    stateTransportName: "MSRTC / PMPML",
    stateTransportFullName: "Maharashtra State Road Transport Corporation (MSRTC) / Pune Mahanagar Parivahan Mahamandal (PMPML)",
    municipalBody: "PMC / PCMC",
    waterBoard: "PMC / PCMC Water Supply Departments",
  },
  // Mandya and Mysuru get power from CESC (Chamundeshwari Electricity
  // Supply Corporation), not BESCOM.
  "karnataka/mandya": {
    discomName: "CESC",
    discomFullName: "Chamundeshwari Electricity Supply Corporation Limited (CESC Mysore)",
    discomPortalUrl: "https://cescmysore.karnataka.gov.in",
    municipalBody: "Mandya City Municipal Council",
  },
  "karnataka/mysuru": {
    discomName: "CESC",
    discomFullName: "Chamundeshwari Electricity Supply Corporation Limited (CESC Mysore)",
    discomPortalUrl: "https://cescmysore.karnataka.gov.in",
    municipalBody: "Mysuru City Corporation",
  },
  // BBMP was dissolved on 2 Sep 2025: the Greater Bengaluru Authority (GBA)
  // and five city corporations (Central, North, South, East, West) replaced
  // it (Greater Bengaluru Governance Act, 2024; final notification 2 Sep
  // 2025). Checked 28 Sep 2026.
  "karnataka/bengaluru-urban": {
    municipalBody: "Greater Bengaluru Authority (GBA)",
  },
  // New Delhi district spans three local bodies: the New Delhi Municipal
  // Council, parts of the Municipal Corporation of Delhi, and the Delhi
  // Cantonment Board (en.wikipedia.org/wiki/New_Delhi_district). "MCD" alone
  // was wrong for most of the district (Sept 2026 audit).
  // New Delhi district: the New Delhi Municipal Council (NDMC) is the
  // electricity licensee and water supplier in the NDMC area (Lutyens'
  // Delhi, Connaught Place, Chanakyapuri — https://ndmc.gov.in/departments/power.aspx,
  // read 2026-09-28); BSES Rajdhani serves the rest of the district (south
  // and west Delhi). BSES Yamuna (east) and Tata Power-DDL (north) do not.
  // The Vasant Vihar area is under MCD with Delhi Jal Board water.
  "delhi/new-delhi": {
    municipalBody: "NDMC / MCD / Delhi Cantonment Board",
    municipalBodies: ["New Delhi Municipal Council (NDMC)", "Municipal Corporation of Delhi (MCD)", "Delhi Cantonment Board"],
    discomName: "NDMC / BSES Rajdhani",
    discomFullName: "New Delhi Municipal Council (NDMC) / BSES Rajdhani Power Limited",
    discomPortalUrl: "https://ndmc.gov.in",
    waterBoard: "NDMC / DJB",
  },
};

// ── Module → source mapping for DataSourceBanner ───────────
export interface ModuleSourceInfo {
  sources: string[];
  frequency: string;
  isLive?: boolean;
  /** Official website for a source name in `sources`, when there is one (for the verification panel). */
  links?: Record<string, string>;
}

/** Official websites for source names used in getModuleSources(). */
const SOURCE_LINKS: Record<string, string> = {
  "PFMS (Public Financial Management System)": "https://pfms.nic.in",
  "State Treasury / eGramSwaraj": "https://egramswaraj.gov.in",
  "NCRB (National Crime Records Bureau)": "https://ncrb.gov.in",
  "data.gov.in": "https://data.gov.in",
  "Election Commission of India (ECI)": "https://eci.gov.in",
  "NJDG (National Judicial Data Grid)": "https://njdg.ecourts.gov.in",
  "MyScheme.gov.in": "https://www.myscheme.gov.in",
  "AwaasSoft (PMAY Dashboard)": "https://pmayg.dord.gov.in",
  eGramSwaraj: "https://egramswaraj.gov.in",
  "NREGA.nic.in": "https://nrega.dord.gov.in",
  UPSC: "https://upsc.gov.in",
  SSC: "https://ssc.gov.in",
  "Jal Jeevan Mission National Dashboard (eJalShakti)": "https://ejalshakti.gov.in/jjmreport",
  "UDISE+ (Unified District Information System for Education)": "https://dashboard.udiseplus.gov.in/",
  "AGMARKNET (Agricultural Marketing Information Network)": "https://agmarknet.gov.in",
  "India Meteorological Department (IMD)": "https://mausam.imd.gov.in",
  OpenWeatherMap: "https://openweathermap.org",
  "Open-Meteo": "https://open-meteo.com",
};

// Honesty rule (Sept 2026 audit): `isLive` is true ONLY for modules that a
// Vercel cron in vercel.json actually refreshes — weather, dams/water,
// schools (UDISE+), courts (NJDG), jjm and gram-panchayat (NREGA). Every other
// `frequency` describes when the upstream source publishes, not a poller we
// run. Update this when vercel.json changes.
export function getModuleSources(moduleName: string, stateSlug: string, districtSlug?: string): ModuleSourceInfo {
  const config = getStateConfig(stateSlug, districtSlug);
  // Tenders: the portals and pages that actually give this district its rows (state portal, central portals, institution pages).
  const tenderSources = districtSlug ? tenderSourcesFor(stateSlug, districtSlug) : [];
  const tenderPortal = tenderPortalFor(stateSlug);
  const tenderHosts = districtSlug ? tenderSources.map((x) => x.host) : tenderPortal ? [tenderPortal.host] : [];
  const map: Record<string, ModuleSourceInfo> = {
    // Sept 2026 audit: readings come from OpenWeatherMap and the forecast
    // (and its cross-check) from Open-Meteo (src/scraper/jobs/weather.ts,
    // src/lib/weather/forecast.ts); nothing is read from IMD, so IMD is
    // not named as a source.
    weather:           { sources: ["OpenWeatherMap", "Open-Meteo"], frequency: "Every 4 hours", isLive: true },
    crops:             { sources: ["AGMARKNET (Agricultural Marketing Information Network)"], frequency: "Daily" },
    // Dam levels come only from the state water resources portal
    // (src/scraper/jobs/dams.ts: India-WRIS has no usable public API), so
    // India-WRIS is not named as a source (Sept 2026 audit).
    water:             { sources: [config?.waterPortalName ?? "State Water Resources Department"], frequency: "Every 4 hours", isLive: true },
    power:             { sources: [config?.discomFullName ?? "State Power Distribution Company"], frequency: "When the source publishes" },
    budget:            { sources: ["PFMS (Public Financial Management System)", "State Treasury / eGramSwaraj"], frequency: "When the source publishes" },
    // The police page lists stations typed in by hand from state police
    // websites (scripts/fix-records-2026-09/police.ts cites ksp.karnataka.gov.in,
    // mysurucitypolice…). NCRB publishes crime counts, not station lists or
    // traffic fines, and no NCRB figures are shown today (Sept 2026 audit).
    police:            { sources: ["State police websites"], frequency: "When the source publishes" },
    schools:           { sources: ["UDISE+ (Unified District Information System for Education)"], frequency: "Weekly", isLive: true },
    elections:         { sources: ["Election Commission of India (ECI)"], frequency: "Post-election" },
    // Leadership page (MP, MLAs, DC, SP …). Positions change on elections,
    // transfers and reshuffles, so there is no fixed schedule.
    // Sept 2026 audit: the rows cite Wikipedia, IndiaVotes, news reports and
    // district NIC pages (Leader.source), not ECI or the assemblies, so the
    // panel names those. The page header names the exact outlets per district.
    leadership:        {
      sources: ["Wikipedia", "IndiaVotes", "News reports", "District NIC Portal"],
      frequency: "When the source publishes",
      isLive: false,
    },
    transport:         { sources: [config?.stateTransportFullName ?? "State Transport Corporation", "IRCTC"], frequency: "Monthly" },
    rti:               { sources: [config?.stateInformationCommission ?? "State Information Commission", "RTI Online Portal"], frequency: "When the source publishes" },
    courts:            { sources: ["NJDG (National Judicial Data Grid)"], frequency: "Daily", isLive: true },
    // Only what the population page shows (Sept 2026 audit): the Census
    // figures, and the NITI MPI card where NITI publishes the district. The
    // NFHS-5 rows are empty and no SRS / PLFS / municipal figures are loaded,
    // so they are not listed as sources.
    population:        {
      sources: [
        "Census of India 2011 (Office of the Registrar General & Census Commissioner)",
        "NITI Aayog Multidimensional Poverty Index 2023 (where shown)",
      ],
      frequency: "Census: every ten years (the next is Census 2027).",
      isLive: false,
    },
    health:            { sources: ["National Health Mission", "State Health Department"], frequency: "Monthly" },
    schemes:           { sources: ["MyScheme.gov.in", "State scheme portals"], frequency: "When the source publishes" },
    jjm:               { sources: ["Jal Jeevan Mission National Dashboard (eJalShakti)"], frequency: "Daily", isLive: true },
    housing:           { sources: ["AwaasSoft (PMAY Dashboard)"], frequency: "Monthly" },
    industries:        { sources: ["District Industries Centre", "State Industrial Dev. Corp."], frequency: "Quarterly" },
    infrastructure:    { sources: ["News articles (Google News RSS + regional media)", "Government press releases"], frequency: "Daily" },
    farm:              { sources: ["Soil Health Card Portal", "KVK / ICAR"], frequency: "Seasonal" },
    "gram-panchayat":  { sources: ["NREGA.nic.in"], frequency: "Daily", isLive: true },
    news:              { sources: ["Google News RSS", "Regional news aggregation"], frequency: "Daily" },
    "famous-personalities": { sources: ["Wikipedia (CC-BY-SA licensed)"], frequency: "Static" },
    offices:           { sources: ["District NIC Portal", "State Government Directory"], frequency: "Quarterly" },
    exams:             { sources: ["UPSC", "SSC", "State PSC / Recruitment Boards", "News articles (Google News RSS + regional media)"], frequency: "When the source publishes" },
    "data-sources":    { sources: ["ForThePeople.in transparency page"], frequency: "Updated with each release" },
    "citizen-corner":  { sources: ["District Administration", "Citizen feedback"], frequency: "Weekly" },
    alerts:            { sources: ["IMD", "District Administration", "NDMA"], frequency: "When the source publishes" },
    "responsibility":  { sources: ["District Administration"], frequency: "Quarterly" },
    "update-log":      { sources: ["ForThePeople.in Admin & Data Refresh"], frequency: "When the source publishes" },
    services:          { sources: ["District NIC Portal", "State Government Directory", "MyScheme.gov.in"], frequency: "When the source publishes" },
    // Checked facts kept in the repository (src/lib/facts).
    holidays: { sources: ["State government holiday lists for 2027", "Department of Personnel and Training (DoPT)"], frequency: "When the source publishes" },
    scorecard: { sources: ["National Family Health Survey 5 (2019-21)", "State Economic Surveys", "Central Ground Water Board", "Forest Survey of India"], frequency: "When the source publishes" },
    income: { sources: ["State Economic Surveys", "State Level Bankers' Committee"], frequency: "When the source publishes" },
    "made-here": { sources: ["DPIIT One District One Product list", "Geographical Indications Registry", "Ministry of Food Processing Industries"], frequency: "When the source publishes" },
    groundwater: { sources: ["Central Ground Water Board"], frequency: "When the source publishes" },
    "family-health": { sources: ["National Family Health Survey 5 (2019-21)", "National Family Health Survey 6 (2023-24)"], frequency: "When the source publishes" },
    "road-safety": { sources: ["Ministry of Road Transport and Highways"], frequency: "When the source publishes" },
    "find-work": { sources: ["National Career Service", "Periodic Labour Force Survey 2025"], frequency: "When the source publishes" },
    trees: { sources: ["Forest Survey of India"], frequency: "When the source publishes" },
    climate: { sources: ["Open-Meteo"], frequency: "When the source publishes" },
    places: { sources: ["Archaeological Survey of India"], frequency: "When the source publishes" },
    quiz: { sources: ["The same official sources as the pages it asks about"], frequency: "When the source publishes" },
    // Every Tender row comes from the state's GePNIC portal (Tender.sourcePortal
    // is its host); states without one have no tender collector, so no source
    // is named (Sept 2026: the list named six portals none of which supplied
    // a row).
    tenders:           { sources: tenderHosts, frequency: "When the source publishes" },
  };
  const info = map[moduleName] ?? { sources: ["Government public data portals"], frequency: "Periodic" };
  const links: Record<string, string> = {};
  for (const name of info.sources) if (SOURCE_LINKS[name]) links[name] = SOURCE_LINKS[name];
  // The state's own portals (power company, water department) where the registry names them.
  if (config?.discomPortalUrl && info.sources.includes(config.discomFullName)) links[config.discomFullName] = config.discomPortalUrl;
  if (config?.stateTransportUrl && info.sources.includes(config.stateTransportFullName)) links[config.stateTransportFullName] = config.stateTransportUrl;
  if (tenderPortal && info.sources.includes(tenderPortal.host)) links[tenderPortal.host] = tenderPortal.app;
  for (const x of tenderSources) if (info.sources.includes(x.host)) links[x.host] = x.url;
  return Object.keys(links).length ? { ...info, links } : info;
}

// ── Public API ─────────────────────────────────────────────
/**
 * The configuration for a state, with the district's own values on top
 * when `districtSlug` is given (Pune is not Mumbai; Mandya is not
 * Bengaluru). Pages under /[state]/[district]/ should pass the district.
 */
export function getStateConfig(stateSlug: string, districtSlug?: string): StateConfig | null {
  const base = STATE_CONFIGS[stateSlug] ?? null;
  if (!base || !districtSlug) return base;
  const override = DISTRICT_OVERRIDES[`${stateSlug}/${districtSlug}`];
  return override ? { ...base, ...override } : base;
}

/**
 * False when a topic is about something a fully urban district does not have:
 * village councils, or the rural tap-water mission. The page says so itself,
 * so "no figures yet" would be wrong there.
 */
export function topicApplies(topic: string, stateSlug: string, districtSlug: string): boolean {
  const c = getStateConfig(stateSlug, districtSlug);
  if (topic === "gram-panchayat") return c?.gramPanchayatApplicable !== false;
  if (topic === "jjm") return c?.jjmApplicable !== false;
  return true;
}

