/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The "Where the data comes from" list on the About page. It must name the
// sources our data really comes from, and only those:
//   - read by a scheduled collector (vercel.json crons): AGMARKNET (crops),
//     the Karnataka Water Resources Department (dams), OpenWeatherMap and
//     Open-Meteo (weather, forecast), NJDG (courts), the JJM dashboard,
//     UDISE+ (schools), NREGASoft (MGNREGA), NDMA SACHET (alerts), the state
//     GePNIC e-procurement portals (tenders), PPAC / BPCL (fuel), Google News;
//   - read live when a page asks: IBJA and Yahoo Finance (/prices);
//   - typed in by hand with the source linked: ECI results, myScheme.
// Sept 2026 review: removed eGramSwaraj / PFMS (nothing reads them; budgets
// have no collector and panchayat figures come from NREGASoft) and
// PMAY-G / PMAY-U (no collector). Earlier removals: India-WRIS, IMD, the
// National Scholarship Portal. Names are proper nouns; each `key` has a
// one-line description `src_<key>` in page_about.json (en, hi, kn).

export interface AboutSource {
  name: string;
  key: string;
  /** The source's own site; omitted when the name covers several portals. */
  url?: string;
}

export const ABOUT_DATA_SOURCES: AboutSource[] = [
  { name: "AGMARKNET", key: "agmarknet", url: "https://agmarknet.gov.in" },
  { name: "Karnataka Water Resources Department", key: "kwrd", url: "https://waterresources.karnataka.gov.in" },
  { name: "OpenWeatherMap", key: "owm", url: "https://openweathermap.org" },
  { name: "Open-Meteo", key: "openmeteo", url: "https://open-meteo.com" },
  { name: "NDMA SACHET", key: "sachet", url: "https://sachet.ndma.gov.in" },
  { name: "NJDG", key: "njdg", url: "https://njdg.ecourts.gov.in" },
  { name: "Jal Jeevan Mission dashboard", key: "jjm", url: "https://ejalshakti.gov.in/jjmreport/JJMIndia.aspx" },
  { name: "UDISE+", key: "udise", url: "https://udiseplus.gov.in" },
  { name: "NREGASoft (MGNREGA)", key: "nrega", url: "https://nrega.dord.gov.in" },
  { name: "GePNIC e-procurement portals", key: "tenders" },
  { name: "Election Commission of India", key: "eci", url: "https://eci.gov.in" },
  { name: "myScheme", key: "myscheme", url: "https://www.myscheme.gov.in" },
  { name: "IBJA", key: "ibja", url: "https://www.ibjarates.com" },
  { name: "PPAC / BPCL", key: "fuel", url: "https://ppac.gov.in" },
  { name: "Yahoo Finance", key: "yahoo", url: "https://finance.yahoo.com" },
  { name: "Google News", key: "news", url: "https://news.google.com" },
];
