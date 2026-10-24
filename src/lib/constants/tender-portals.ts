/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What the tender collector reads (/api/cron/scrape-tenders →
// src/scraper/jobs/gepnic-tenders.ts and institution-tenders.ts). Three
// kinds of source, all public pages that need no login and no captcha:
//
//   1. State GePNIC portals (GEPNIC_PORTALS): one per state; per district
//      the bodies whose whole area is that district (GEPNIC_ORGS).
//   2. Central-government GePNIC portals (CENTRAL_PORTALS: etenders.gov.in,
//      eprocure.gov.in, defproc.gov.in, eprocurebel.co.in). One portal for
//      the whole country, so a tender belongs to a district only through
//      CENTRAL_RULES (which unit of which body) and the PIN code on the
//      tender's own page. A tender whose district cannot be told is left out.
//   3. Institution pages (INSTITUTION_SOURCES): a body's own notice page
//      (CSIR-CFTRI Mysuru, BRBNMPL Mysuru).
//
// Pure data with no imports, so the "Check this data" panel, the stale
// notice, the tender page and the tender switch can use it without pulling
// in the parsers (src/scraper/lib/gepnic.ts, which re-exports these).
//
// A state missing from GEPNIC_PORTALS has no state or city tender collector
// (Karnataka's KPPP and Telangana run other software and KPPP's robots.txt
// refuses automated reading): its district pages show only what the central
// portals and institution pages give, and say so (tenderCoverageFor).
// A district with no source of any kind is not collected, so its tender
// pages stay locked whatever District.tendersActive says (tendersCollectedFor).

export interface PortalTuning {
  /** Timeout of the "Tenders by Organisation" page. Default 30 s. */
  listTimeoutMs?: number;
  /** Timeout of one organisation's list of tenders. Default 45 s. */
  orgTimeoutMs?: number;
  /** Timeout of one tender page. Default 30 s. */
  detailTimeoutMs?: number;
  /** Retries after a timeout or 5xx, each after a longer pause. Default 1. */
  retries?: number;
  /** Pause before the first retry (grows by this much per retry). Default 2 s. */
  retryDelayMs?: number;
}

export interface GepnicPortal {
  /** Stored as Tender.sourcePortal; shown to readers as the source. */
  host: string;
  /** …/nicgep/app */
  app: string;
  /** TenderScraperConfig.portalCode of this portal's run log. */
  code: string;
  /** Name shown to readers. */
  name: string;
  tuning?: PortalTuning;
}

export const GEPNIC_PORTALS: Record<string, GepnicPortal> = {
  maharashtra: { host: "mahatenders.gov.in", app: "https://mahatenders.gov.in/nicgep/app", code: "MAHATENDERS", name: "Maharashtra e-Tendering (mahatenders.gov.in)" },
  "tamil-nadu": { host: "tntenders.gov.in", app: "https://tntenders.gov.in/nicgep/app", code: "TNTENDERS", name: "Tamil Nadu Tenders (tntenders.gov.in)" },
  // wbtenders.gov.in answered slower than 30 s on some runs (Oct 2026): it
  // gets longer timeouts and two retries, and a failure only drops its own run.
  "west-bengal": {
    host: "wbtenders.gov.in",
    app: "https://wbtenders.gov.in/nicgep/app",
    code: "WBTENDERS",
    name: "West Bengal e-Tenders (wbtenders.gov.in)",
    tuning: { listTimeoutMs: 90_000, orgTimeoutMs: 120_000, detailTimeoutMs: 60_000, retries: 2, retryDelayMs: 4_000 },
  },
  delhi: { host: "govtprocurement.delhi.gov.in", app: "https://govtprocurement.delhi.gov.in/nicgep/app", code: "DELHI_GEPNIC", name: "Delhi Government e-Procurement (govtprocurement.delhi.gov.in)" },
  // Uttar Pradesh (Lucknow): robots.txt answers 404 (no rules); organisation list and tender pages need no login or captcha (checked 24 Oct 2026).
  "uttar-pradesh": { host: "etender.up.nic.in", app: "https://etender.up.nic.in/nicgep/app", code: "UP_ETENDER", name: "UP e-Tender (etender.up.nic.in)" },
};

/** Central-government GePNIC portals (one for the whole country each; checked 24 Oct 2026: no robots rules, no login, no captcha on "Tenders by Organisation"). */
export type CentralPortalKey = "etenders" | "cppp" | "defproc" | "bel";

export const CENTRAL_PORTALS: Record<CentralPortalKey, GepnicPortal> = {
  etenders: { host: "etenders.gov.in", app: "https://etenders.gov.in/eprocure/app", code: "ETENDERS", name: "Central PSU e-Tenders (etenders.gov.in)" },
  cppp: { host: "eprocure.gov.in", app: "https://eprocure.gov.in/eprocure/app", code: "CPPP", name: "Central Public Procurement Portal (eprocure.gov.in)" },
  // The Military Engineer Services page is ~9 MB and takes 35-60 s to send: it gets a long timeout.
  defproc: {
    host: "defproc.gov.in",
    app: "https://defproc.gov.in/nicgep/app",
    code: "DEFPROC",
    name: "Defence e-Procurement (defproc.gov.in)",
    tuning: { orgTimeoutMs: 150_000, retries: 1, retryDelayMs: 5_000 },
  },
  bel: { host: "eprocurebel.co.in", app: "https://eprocurebel.co.in/nicgep/app", code: "BEL_NIC", name: "BEL / BEML / shipyards e-Procurement (eprocurebel.co.in)" },
};

// Which organisations count for a district is a short, hand-checked list:
// the bodies whose whole area is that district (city corporation, zilla
// parishad, city police, city bus/power undertaking). Regional bodies that
// also cover other districts (e.g. a metropolitan region authority, a PWD
// region) are left out rather than guessed.

export interface FollowedOrg {
  /** The organisation's name exactly as the portal lists it. */
  org: string;
  /** TenderAuthority.shortCode */
  shortCode: string;
  authorityType: "ULB" | "PANCHAYAT" | "PARASTATAL" | "STATE_DEPT" | "CENTRAL_MINISTRY" | "PSU" | "DEFENCE_PSU";
  /** TenderAuthority.name when it is not the organisation's own name (a unit or lab of a larger body). */
  name?: string;
  /**
   * Central portals only: a case-insensitive regular expression tested on the
   * organisation chain below the organisation ("CFTRI-Mysore - CSIR || Purchase-CFTRI - CSIR").
   * No `unit` = every tender of the organisation.
   */
  unit?: string;
  /**
   * Central portals only. "unit": the unit is wholly inside the district, so
   * a tender is kept unless its PIN code is given and lies outside the
   * district's wider PIN ranges. "pincode": the unit only hints at the place;
   * a tender is kept only when its own page gives a PIN code inside the
   * district's strict PIN ranges.
   */
  mode?: "unit" | "pincode";
}

/** District slug → the organisations whose tenders are that district's. */
export const GEPNIC_ORGS: Record<string, FollowedOrg[]> = {
  pune: [
    { org: "Pune Municipal Corporation", shortCode: "MH_PMC", authorityType: "ULB" },
    { org: "Pimpri Chinchwad Municipal Corporation", shortCode: "MH_PCMC", authorityType: "ULB" },
    // Zilla Parishad Pune (Rural Development Department, CEO Pune).
    { org: "RDD-CEO-PUNE", shortCode: "MH_ZP_PUNE", authorityType: "PANCHAYAT" },
  ],
  mumbai: [
    { org: "Municipal Corporation of Greater Mumbai", shortCode: "MH_MCGM", authorityType: "ULB" },
    { org: "Brihanmumbai Electric Supply and Transport Undertaking", shortCode: "MH_BEST", authorityType: "PARASTATAL" },
  ],
  chennai: [
    { org: "Corporation of Chennai", shortCode: "TN_GCC", authorityType: "ULB" },
    { org: "Metropolitan Transport Corporation(Chennai) Ltd.", shortCode: "TN_MTC", authorityType: "PARASTATAL" },
  ],
  kolkata: [
    { org: "KOLKATA MUNICIPAL CORPORATION", shortCode: "WB_KMC", authorityType: "ULB" },
    { org: "KOLKATA POLICE", shortCode: "WB_KOLKATA_POLICE", authorityType: "STATE_DEPT" },
  ],
  "new-delhi": [{ org: "New Delhi Municipal Council", shortCode: "DL_NDMC", authorityType: "ULB" }],
  // Lucknow Municipal Corporation is not on the UP portal's list (checked 24 Oct 2026).
  lucknow: [
    { org: "Lucknow Development Authority", shortCode: "UP_LDA", authorityType: "STATE_DEPT" },
    { org: "Sanjay Gandhi Post Graduate Institute of Medical Sciences Lucknow", shortCode: "UP_SGPGIMS", authorityType: "PARASTATAL" },
    { org: "Dr. Ram Manohar Lohia Institute of Medical Sciences", shortCode: "UP_RMLIMS", authorityType: "PARASTATAL" },
  ],
};

// ── Central portals: which unit of which body belongs to which district ──
//
// Checked against the four portals' organisation lists and tender lists on
// 24 Oct 2026 (research: scratch-audit/tenders-sources-research.md). Rules
// are hand-written; each names the organisation exactly as the portal lists
// it. An organisation that has no active tender today simply is not on the
// list that day, which is not an error.

export interface CentralRule extends FollowedOrg {
  portal: CentralPortalKey;
  district: string;
}

const rule = (
  mode: "unit" | "pincode",
  portal: CentralPortalKey,
  org: string,
  district: string,
  shortCode: string,
  name: string,
  authorityType: FollowedOrg["authorityType"],
  unit?: string,
): CentralRule => ({ mode, portal, org, district, shortCode, name, authorityType, ...(unit ? { unit } : {}) });
/** The unit is wholly inside the district. */
const U = (...a: [CentralPortalKey, string, string, string, string, FollowedOrg["authorityType"], string?]) => rule("unit", ...a);
/** The unit only hints at the place; the tender's PIN code decides. */
const P = (...a: [CentralPortalKey, string, string, string, string, FollowedOrg["authorityType"], string?]) => rule("pincode", ...a);

const MES = "E-IN-C BRANCH - MILITARY ENGINEER SERVICES";
const CSIR = "Council of Scientific and Industrial Research";
const AAI = "Airports Authority of India";
const BSNL = "Bharat Sanchar Nigam Limited (Govt of India Enterprise)";
const RBI = "Reserve Bank Of India";
const DRDO = "Defence Research and Development Organisation";
const DAE = "Department of Atomic Energy";
const DARE = "Department of Agricultural Research and Education";
const POSTS = "Department of Posts";
const MORTH = "Ministry of Road Transport and Highways";
const CWC = "Central Water Commission- DoWR RD and GR";

export const CENTRAL_RULES: CentralRule[] = [
  // ── Mysuru ──
  U("etenders", CSIR, "mysuru", "KA_CSIR_CFTRI", "CSIR - Central Food Technological Research Institute, Mysuru", "PARASTATAL", "CFTRI-Mysore"),
  U("etenders", AAI, "mysuru", "KA_AAI_MYSURU", "Airports Authority of India - Mysuru Airport", "PSU", "MYSORE - AAI"),
  U("bel", "BEML Limited", "mysuru", "KA_BEML_MYSURU", "BEML Limited - Mysuru Complex", "PSU", "Mysore Complex"),
  P("etenders", BSNL, "mysuru", "KA_BSNL_MYSURU", "BSNL - Mysuru", "PSU", "Mysore|Mysuru"),
  P("cppp", DRDO, "mysuru", "KA_DRDO_MYSURU", "DRDO - Mysuru", "CENTRAL_MINISTRY", "Mysore|Mysuru|DFRL"),
  P("cppp", POSTS, "mysuru", "KA_POSTS_MYSURU", "Department of Posts - Mysuru", "CENTRAL_MINISTRY", "Mysore|Mysuru"),
  P("defproc", MES, "mysuru", "KA_MES_MYSURU", "Military Engineer Services - Mysuru", "CENTRAL_MINISTRY", "MYSORE|MYSURU"),
  P("cppp", MORTH, "mysuru", "KA_MORTH_MYSURU", "Ministry of Road Transport and Highways - works in Mysuru", "CENTRAL_MINISTRY", "RO Bangalore"),
  P("etenders", "National Highways Authority of India", "mysuru", "KA_NHAI_MYSURU", "National Highways Authority of India - works in Mysuru", "PSU", "RO-Bangalore"),

  // ── Mandya: no portal of its own is readable; these central bodies buy for works that sit there (decided by the tender's PIN code) ──
  P("cppp", MORTH, "mandya", "KA_MORTH_MANDYA", "Ministry of Road Transport and Highways - works in Mandya", "CENTRAL_MINISTRY", "RO Bangalore"),
  P("etenders", "National Highways Authority of India", "mandya", "KA_NHAI_MANDYA", "National Highways Authority of India - works in Mandya", "PSU", "RO-Bangalore"),
  P("cppp", CWC, "mandya", "KA_CWC_MANDYA", "Central Water Commission - Cauvery Division (works in Mandya)", "CENTRAL_MINISTRY", "Cauvery Division"),

  // ── Bengaluru Urban ──
  U("etenders", "Bangalore Metro Rail Corporation Limited", "bengaluru-urban", "KA_BMRCL", "Bangalore Metro Rail Corporation Limited", "PARASTATAL"),
  U("etenders", "Rail Infrastructure Development Company (Karnataka) Limited - K-RIDE", "bengaluru-urban", "KA_KRIDE", "Rail Infrastructure Development Company (Karnataka) Limited (K-RIDE)", "PARASTATAL"),
  U("etenders", "NewSpace India Limited", "bengaluru-urban", "KA_NSIL", "NewSpace India Limited - Bengaluru", "PSU", "Bangalore"),
  U("etenders", RBI, "bengaluru-urban", "KA_RBI_BENGALURU", "Reserve Bank of India - Bengaluru Regional Office", "CENTRAL_MINISTRY", "Bengaluru - RO"),
  P("etenders", CSIR, "bengaluru-urban", "KA_CSIR_BENGALURU", "CSIR laboratories, Bengaluru", "PARASTATAL", "Bangalore|Bengaluru|\\bNAL\\b|\\b4PI\\b"),
  P("etenders", "GAIL Gas Limited", "bengaluru-urban", "KA_GAILGAS_BENGALURU", "GAIL Gas Limited - Bengaluru", "PSU", "Bengaluru"),
  P("etenders", "RITES Ltd.", "bengaluru-urban", "KA_RITES_BENGALURU", "RITES Ltd - Bengaluru", "PSU", "Bangalore"),
  P("etenders", BSNL, "bengaluru-urban", "KA_BSNL_BENGALURU", "BSNL - Bengaluru", "PSU", "Bangalore|Bengaluru"),
  P("etenders", AAI, "bengaluru-urban", "KA_AAI_BENGALURU", "Airports Authority of India - Bengaluru", "PSU", "Bangalore|Bengaluru"),
  U("bel", "Bharat Electronics Limited", "bengaluru-urban", "KA_BEL_BENGALURU", "Bharat Electronics Limited - Bengaluru Unit", "DEFENCE_PSU", "Bangalore Unit"),
  U("bel", "BEML Limited", "bengaluru-urban", "KA_BEML_BENGALURU", "BEML Limited - Bengaluru", "PSU", "Bangalore (Complex|HQ)"),
  U("cppp", "Indian Institute of Science - Bangalore", "bengaluru-urban", "KA_IISC", "Indian Institute of Science, Bengaluru", "PARASTATAL"),
  U("cppp", "Indian Institute of Management Bangalore", "bengaluru-urban", "KA_IIMB", "Indian Institute of Management Bangalore", "PARASTATAL"),
  U("cppp", DAE, "bengaluru-urban", "KA_NCBS", "National Centre for Biological Sciences (TIFR), Bengaluru", "PARASTATAL", "NCBS\\(Bangalore\\)"),
  U("cppp", "National Institute of Unani Medicine", "bengaluru-urban", "KA_NIUM", "National Institute of Unani Medicine, Bengaluru", "PARASTATAL", "Bangalore"),
  U("cppp", DARE, "bengaluru-urban", "KA_ICAR_IIHR", "ICAR - Indian Institute of Horticultural Research, Bengaluru", "PARASTATAL", "IIHR-Karnataka"),
  P("cppp", DRDO, "bengaluru-urban", "KA_DRDO_BENGALURU", "DRDO - Bengaluru", "CENTRAL_MINISTRY", "Bengaluru|Bangalore"),
  P("cppp", POSTS, "bengaluru-urban", "KA_POSTS_BENGALURU", "Department of Posts - Bengaluru", "CENTRAL_MINISTRY", "Bangalore|Bengaluru"),
  P("cppp", "DG,BSF,MHA", "bengaluru-urban", "KA_BSF_BENGALURU", "Border Security Force - Bengaluru", "CENTRAL_MINISTRY", "Bangalore"),
  P("cppp", "Geological Survey of India", "bengaluru-urban", "KA_GSI_BENGALURU", "Geological Survey of India - Bengaluru", "CENTRAL_MINISTRY", "Bangalore"),
  P("cppp", CWC, "bengaluru-urban", "KA_CWC_BENGALURU", "Central Water Commission - Bengaluru", "CENTRAL_MINISTRY", "Bangalore"),
  P("cppp", MORTH, "bengaluru-urban", "KA_MORTH_BENGALURU", "Ministry of Road Transport and Highways - works in Bengaluru", "CENTRAL_MINISTRY", "RO Bangalore"),
  P("etenders", "National Highways Authority of India", "bengaluru-urban", "KA_NHAI_BENGALURU", "National Highways Authority of India - works in Bengaluru", "PSU", "RO-Bangalore"),
  P("defproc", MES, "bengaluru-urban", "KA_MES_BENGALURU", "Military Engineer Services - Bengaluru", "CENTRAL_MINISTRY", "BANGALORE|BENGALURU|YELEHANKA|YELAHANKA"),
  P("defproc", "Indian Air Force", "bengaluru-urban", "KA_IAF_BENGALURU", "Indian Air Force - Bengaluru", "CENTRAL_MINISTRY", "BANGALORE"),
  P("defproc", "SITAR", "bengaluru-urban", "KA_SITAR_BENGALURU", "SITAR (DRDO) - Bengaluru", "CENTRAL_MINISTRY", "Bangalore"),

  // ── Pune (the city and rural bodies are read from mahatenders.gov.in) ──
  U("cppp", "Indian Institute of Science Education and Research - Pune", "pune", "MH_IISER_PUNE", "Indian Institute of Science Education and Research, Pune", "PARASTATAL"),
  U("cppp", "Inter-University Centre for Astronomy and Astrophysics", "pune", "MH_IUCAA", "Inter-University Centre for Astronomy and Astrophysics, Pune", "PARASTATAL"),
  U("cppp", "Automotive Research Association of India", "pune", "MH_ARAI", "Automotive Research Association of India, Pune", "PARASTATAL"),
  U("cppp", DAE, "pune", "MH_NCRA", "National Centre for Radio Astrophysics (TIFR), Pune", "PARASTATAL", "NCRA\\(Pune\\)"),
  U("etenders", CSIR, "pune", "MH_CSIR_NCL", "CSIR - National Chemical Laboratory, Pune", "PARASTATAL", "NCL Pune"),
  U("etenders", AAI, "pune", "MH_AAI_PUNE", "Airports Authority of India - Pune Airport", "PSU", "PUNE - AAI"),
  U("etenders", RBI, "pune", "MH_RBI_CAB_PUNE", "Reserve Bank of India - College of Agricultural Banking, Pune", "CENTRAL_MINISTRY", "College of Agricultural Banking"),
  P("etenders", "Munitions India Limited", "pune", "MH_MIL_PUNE", "Munitions India Limited - Pune units", "DEFENCE_PSU", "Khadki|Dehu"),
  P("etenders", "Maharashtra Natural Gas Ltd.", "pune", "MH_MNGL_PUNE", "Maharashtra Natural Gas Ltd - Pune", "PSU", "Pune"),
  P("cppp", DRDO, "pune", "MH_DRDO_PUNE", "DRDO - Pune", "CENTRAL_MINISTRY", "Pune"),
  P("defproc", MES, "pune", "MH_MES_PUNE", "Military Engineer Services - Pune", "CENTRAL_MINISTRY", "PUNE|PASHAN|KHADKI|KIRKEE"),
  P("defproc", "Indian Air Force", "pune", "MH_IAF_PUNE", "Indian Air Force - Pune", "CENTRAL_MINISTRY", "PUNE"),

  // ── Mumbai (MCGM and BEST are read from mahatenders.gov.in) ──
  U("cppp", "Mumbai Port Trust", "mumbai", "MH_MBPT", "Mumbai Port Trust", "PARASTATAL"),
  U("cppp", "Indian Institute of Management Mumbai", "mumbai", "MH_IIM_MUMBAI", "Indian Institute of Management Mumbai", "PARASTATAL"),
  U("cppp", "Santacruz Electronics Export Processing Zone Special Economic Zone Mumbai", "mumbai", "MH_SEEPZ", "Santacruz Electronics Export Processing Zone, Mumbai", "PARASTATAL"),
  U("cppp", "Ali Yavar Jung National Institute For Hearing Handicapped - Mumbai", "mumbai", "MH_AYJNISHD", "Ali Yavar Jung National Institute for Hearing Handicapped, Mumbai", "PARASTATAL"),
  U("cppp", DAE, "mumbai", "MH_TIFR", "Tata Institute of Fundamental Research, Colaba, Mumbai", "PARASTATAL", "Tata Institute of Fundamental Research-Colaba-Mumbai"),
  U("cppp", "Tata Memorial Centre", "mumbai", "MH_TMH", "Tata Memorial Hospital, Mumbai", "PARASTATAL", "Tata Memorial Hospital Mumbai"),
  U("cppp", "National Council of Science Museums", "mumbai", "MH_NSC_MUMBAI", "Nehru Science Centre, Mumbai", "PARASTATAL", "Nehru Science Centre-Mumbai"),
  P("cppp", "Bhabha Atomic Research Centre", "mumbai", "MH_BARC", "Bhabha Atomic Research Centre, Mumbai", "CENTRAL_MINISTRY", "Mumbai"),
  U("bel", "Mazagon Dock Shipbuilders Limited", "mumbai", "MH_MDL", "Mazagon Dock Shipbuilders Limited, Mumbai", "DEFENCE_PSU"),
  U("etenders", "Mumbai Metro Rail Corporation Limited", "mumbai", "MH_MMRCL", "Mumbai Metro Rail Corporation Limited", "PARASTATAL"),
  U("etenders", RBI, "mumbai", "MH_RBI_MUMBAI", "Reserve Bank of India - Mumbai Regional Office", "CENTRAL_MINISTRY", "Mumbai - RO"),
  U("etenders", "AI Engineering Services Limited (AIESL)", "mumbai", "MH_AIESL_MUMBAI", "AI Engineering Services Limited - Mumbai", "PSU", "AIESL MUMBAI"),
  P("defproc", MES, "mumbai", "MH_MES_MUMBAI", "Military Engineer Services - Mumbai", "CENTRAL_MINISTRY", "MUMBAI"),

  // ── Chennai (Corporation of Chennai and MTC are read from tntenders.gov.in) ──
  U("cppp", "Chennai Metro Rail Limited", "chennai", "TN_CMRL", "Chennai Metro Rail Limited", "PARASTATAL"),
  U("cppp", "Chennai Port Trust", "chennai", "TN_CPT", "Chennai Port Trust", "PARASTATAL"),
  U("cppp", "National Institute of Ocean Technology", "chennai", "TN_NIOT", "National Institute of Ocean Technology, Chennai", "PARASTATAL"),
  U("cppp", "NITTTR Chennai", "chennai", "TN_NITTTR", "NITTTR Chennai", "PARASTATAL"),
  U("etenders", "Indian Institute of Technology Madras", "chennai", "TN_IITM", "Indian Institute of Technology Madras", "PARASTATAL"),
  U("etenders", CSIR, "chennai", "TN_CSIR_CHENNAI", "CSIR laboratories, Chennai", "PARASTATAL", "CLRI-Chennai|SERC-Chennai"),
  U("etenders", AAI, "chennai", "TN_AAI_CHENNAI", "Airports Authority of India - Chennai Airport", "PSU", "CHENNAI-AIRPORT"),

  // ── Kolkata (KMC and Kolkata Police are read from wbtenders.gov.in) ──
  U("cppp", "Kolkata Port Trust", "kolkata", "WB_KOPT", "Kolkata Port Trust", "PARASTATAL"),
  U("cppp", "INDIAN INSTITUTE OF MANAGEMENT CALCUTTA", "kolkata", "WB_IIMC", "Indian Institute of Management Calcutta", "PARASTATAL"),
  U("bel", "Garden Reach Shipbuilders and Engineers Ltd.", "kolkata", "WB_GRSE", "Garden Reach Shipbuilders and Engineers Ltd, Kolkata", "DEFENCE_PSU"),
  U("etenders", CSIR, "kolkata", "WB_CSIR_IICB", "CSIR - Indian Institute of Chemical Biology, Kolkata", "PARASTATAL", "IICB-Koolkatta"),
  U("etenders", "Damodar Valley Corporation", "kolkata", "WB_DVC", "Damodar Valley Corporation - Kolkata headquarters", "PSU", "HQ Kolkata"),
  U("etenders", AAI, "kolkata", "WB_AAI_KOLKATA", "Airports Authority of India - Kolkata Airport", "PSU", "KOLKATA AIRPORT"),

  // ── Lucknow (LDA and SGPGIMS are read from etender.up.nic.in) ──
  U("cppp", "Indian Institute of Management Lucknow", "lucknow", "UP_IIM_LUCKNOW", "Indian Institute of Management Lucknow", "PARASTATAL"),
  U("cppp", "Babasaheb Bhimrao Ambedkar University - Lucknow", "lucknow", "UP_BBAU", "Babasaheb Bhimrao Ambedkar University, Lucknow", "PARASTATAL"),
  U("cppp", "Regional Centre for Urban and Environmental Studies-Lucknow", "lucknow", "UP_RCUES", "Regional Centre for Urban and Environmental Studies, Lucknow", "PARASTATAL"),
  U("cppp", DARE, "lucknow", "UP_ICAR_IISR", "ICAR - Indian Institute of Sugarcane Research, Lucknow", "PARASTATAL", "IISR-Lucknow"),
  U("etenders", CSIR, "lucknow", "UP_CSIR_LUCKNOW", "CSIR laboratories, Lucknow", "PARASTATAL", "CDRI-Lucknow|IITR-Lucknow|NBRI-Lucknow|CIMAP-Lucknow"),

  // ── Hyderabad (Telangana's own portal is not read) ──
  U("etenders", CSIR, "hyderabad", "TS_CSIR_HYDERABAD", "CSIR laboratories, Hyderabad", "PARASTATAL", "NGRI-Hyderabad|IICT-Hyderabad|CCMB-Hyderabad"),
  U("cppp", "Nuclear Fuel Complex", "hyderabad", "TS_NFC", "Nuclear Fuel Complex, Hyderabad", "CENTRAL_MINISTRY"),
  U("cppp", "National Institute of Rural Development-MoRD", "hyderabad", "TS_NIRD", "National Institute of Rural Development, Hyderabad", "PARASTATAL"),
  U("bel", "Bharat Electronics Limited", "hyderabad", "TS_BEL_HYDERABAD", "Bharat Electronics Limited - Hyderabad Unit", "DEFENCE_PSU", "Hyderabad Unit"),
];

/**
 * PIN code ranges (inclusive, six digits as numbers) per district.
 *   strict: the district proper; a "pincode" rule needs the tender's PIN in here.
 *   loose:  the district and its edges; a "unit" rule drops a tender only
 *           when it gives a PIN outside this (CSIR-CLRI Chennai also buys for
 *           its Kolkata centre; Kolkata Port Trust for Haldia).
 * A district missing here has no "pincode" rules. Ranges are the postal
 * ranges of the city or district; where a suburb of the next district shares
 * the range (Salt Lake) the unit rules above only name bodies that sit in the
 * city, so that edge does not matter.
 */
export const DISTRICT_PINCODES: Record<string, { strict: [number, number][]; loose: [number, number][] }> = {
  // Bengaluru Urban: the 5600xx postal circle. Bengaluru Rural (Devanahalli 562110, Hoskote 562114, Doddaballapur 561203) is a different district.
  "bengaluru-urban": { strict: [[560001, 560110]], loose: [[560001, 560110]] },
  // Mysuru city; the district's towns (Nanjangud 571301, Hunsur 571105) are left out on purpose.
  mysuru: { strict: [[570001, 570034]], loose: [[570001, 570034]] },
  // Mandya: 571401-571438 (Mandya, Maddur, Malavalli, Nagamangala, K R Pete, Pandavapura, Srirangapatna) and the four codes in src/lib/constants/districts.ts above it
  // (571441, 571443, 571448, 571453). 571439-571440 (Hanur, Kollegal) are Chamarajanagar's and are left out.
  mandya: {
    strict: [[571401, 571438], [571441, 571441], [571443, 571443], [571448, 571448], [571453, 571453]],
    loose: [[571401, 571438], [571441, 571441], [571443, 571443], [571448, 571448], [571453, 571453]],
  },
  pune: { strict: [[411001, 411062]], loose: [[410501, 412412]] },
  mumbai: { strict: [[400001, 400104]], loose: [[400001, 400104]] },
  chennai: { strict: [], loose: [[600001, 600130]] },
  kolkata: { strict: [], loose: [[700001, 700160]] },
  lucknow: { strict: [], loose: [[226001, 226031]] },
  hyderabad: { strict: [], loose: [[500001, 500100]] },
};

/** The state each district with a central rule belongs to (so a district slug under the wrong state gets no source). */
export const DISTRICT_STATE: Record<string, string> = {
  "bengaluru-urban": "karnataka",
  mysuru: "karnataka",
  mandya: "karnataka",
  pune: "maharashtra",
  mumbai: "maharashtra",
  chennai: "tamil-nadu",
  kolkata: "west-bengal",
  lucknow: "uttar-pradesh",
  hyderabad: "telangana",
};

// ── Institution pages (a body's own notice page) ──

export interface InstitutionSource {
  /** TenderScraperConfig.portalCode and the key of the adapter. */
  code: "CFTRI" | "BRBNMPL";
  /** Stored as Tender.sourcePortal. */
  host: string;
  /** The page read (no login, no captcha; robots.txt allows it, checked 24 Oct 2026). */
  pageUrl: string;
  /** Name shown to readers. */
  name: string;
  district: string;
  stateSlug: string;
  authority: { shortCode: string; name: string; authorityType: FollowedOrg["authorityType"] };
}

export const INSTITUTION_SOURCES: InstitutionSource[] = [
  {
    code: "CFTRI",
    host: "www.cftri.res.in",
    pageUrl: "https://www.cftri.res.in/tenders",
    name: "CSIR-CFTRI tender notifications (cftri.res.in)",
    district: "mysuru",
    stateSlug: "karnataka",
    authority: { shortCode: "KA_CFTRI_NOTICE", name: "CSIR - Central Food Technological Research Institute, Mysuru", authorityType: "PARASTATAL" },
  },
  {
    code: "BRBNMPL",
    host: "www.brbnmpl.co.in",
    pageUrl: "https://www.brbnmpl.co.in/tender/",
    name: "BRBNMPL tenders (brbnmpl.co.in)",
    district: "mysuru",
    stateSlug: "karnataka",
    authority: { shortCode: "KA_BRBNMPL", name: "Bharatiya Reserve Bank Note Mudran Pvt. Ltd., Mysuru", authorityType: "PSU" },
  },
];

// ── What a district's tender pages can say about their source ──

export interface TenderSourceInfo {
  /** Stored as Tender.sourcePortal (the host). */
  host: string;
  name: string;
  url: string;
  kind: "state" | "central" | "institution";
}

/** The sources that give a district its tenders, state portal first. */
export function tenderSourcesFor(stateSlug: string, districtSlug: string): TenderSourceInfo[] {
  const out: TenderSourceInfo[] = [];
  const state = GEPNIC_PORTALS[stateSlug];
  if (state && (GEPNIC_ORGS[districtSlug]?.length ?? 0) > 0) out.push({ host: state.host, name: state.name, url: state.app, kind: "state" });
  if (DISTRICT_STATE[districtSlug] !== undefined && DISTRICT_STATE[districtSlug] !== stateSlug) return out;
  const keys = new Set(CENTRAL_RULES.filter((r) => r.district === districtSlug).map((r) => r.portal));
  for (const key of Object.keys(CENTRAL_PORTALS) as CentralPortalKey[]) {
    if (keys.has(key)) out.push({ host: CENTRAL_PORTALS[key].host, name: CENTRAL_PORTALS[key].name, url: CENTRAL_PORTALS[key].app, kind: "central" });
  }
  for (const i of INSTITUTION_SOURCES) {
    if (i.district === districtSlug && i.stateSlug === stateSlug) out.push({ host: i.host, name: i.name, url: i.pageUrl, kind: "institution" });
  }
  return out;
}

/**
 * What a district's tender page covers:
 *   "full"    city/state bodies from the state portal AND central bodies
 *   "central" only central-government bodies and institutions located there
 *             (state and city tenders are on a portal we cannot read yet)
 *   "none"    no source at all
 */
export function tenderCoverageFor(stateSlug: string, districtSlug: string): "full" | "central" | "none" {
  const s = tenderSourcesFor(stateSlug, districtSlug);
  if (s.length === 0) return "none";
  return s.some((x) => x.kind === "state") ? "full" : "central";
}

/** The portal the tender collector reads for a state's own bodies, or null when none does. */
export function tenderPortalFor(stateSlug: string): GepnicPortal | null {
  return GEPNIC_PORTALS[stateSlug] ?? null;
}

/**
 * True when a tender collector reads this district: its state portal with a
 * followed body, a central-portal rule, or an institution page. The tender
 * pages, the overview snippet and the freshness panel treat a district as
 * switched on only when this AND District.tendersActive hold (Sept 2026: the
 * three Karnataka districts were switched on with no collector and showed an
 * empty dashboard).
 */
export function tendersCollectedFor(stateSlug: string, districtSlug: string): boolean {
  return tenderCoverageFor(stateSlug, districtSlug) !== "none";
}
