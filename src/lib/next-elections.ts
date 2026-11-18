/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "Next elections" — what is due, by when, for each live district. Pure data,
// no DB. The rule: a date appears only when the law or an official source
// fixes it ("due by" = the end of the five-year term, which runs from the
// body's first sitting: Constitution Art. 83(2) for the Lok Sabha, Art. 172(1)
// for a state assembly, Art. 243U(1) for a municipality). A poll that has no
// published schedule says "not yet announced" — never a guessed day.
//
// The wording of each row (name, note) is in src/dictionaries/<locale>/
// page_elections.json under `next.items.<id>`; this file holds only the
// facts that are not words: the kind, the due month/year and the sources.
//
// Local-body news moves quickly. Every status here was checked on
// NEXT_ELECTIONS_CHECKED; re-check (and bump the date) before each release.
// Bodies whose term or status could not be verified are left out on purpose
// (Mandya City Municipal Council) rather than guessed.

/** The day the statuses below were last checked against their sources. */
export const NEXT_ELECTIONS_CHECKED = "2026-10-24";

export type NextElectionLevel = "lokSabha" | "assembly" | "urban" | "rural";

/**
 *  dueBy        — the term ends then (month/year or just the year); the exact
 *                 polling day is set by the Election Commission.
 *  notAnnounced — no schedule has been published.
 *  courtOrder   — a court has directed the poll for that month.
 *  none         — there is no election for this body.
 */
export type NextElectionKind = "dueBy" | "notAnnounced" | "courtOrder" | "none";

export interface ElectionSource {
  label: string;
  href: string;
}

export interface NextElectionItem {
  /** Key of the wording in page_elections.json → next.items.<id>. */
  id: string;
  level: NextElectionLevel;
  kind: NextElectionKind;
  /** For dueBy / courtOrder. `month` is 1–12; omit it when only the year is known. */
  due?: { year: number; month?: number };
  sources: ElectionSource[];
}

const ECI: ElectionSource = { label: "Election Commission of India", href: "https://eci.gov.in" };
const CONSTITUTION: ElectionSource = { label: "Constitution of India", href: "https://legislative.gov.in/constitution-of-india/" };

/** The 18th Lok Sabha first met on 24 June 2024 → its term runs to June 2029. */
const LOK_SABHA: NextElectionItem = {
  id: "lokSabha",
  level: "lokSabha",
  kind: "dueBy",
  due: { year: 2029, month: 6 },
  sources: [
    { label: "First session from 24 June 2024 (The South First)", href: "https://thesouthfirst.com/news/first-session-of-18th-lok-sabha-parliament-proceedings-from-24-june-to-3-july-says-kiren-rijiju" },
    CONSTITUTION,
    ECI,
  ],
};

/** State assembly rows: the term runs five years from the assembly's first sitting. */
const ASSEMBLY: Record<string, NextElectionItem> = {
  karnataka: {
    id: "assemblyKarnataka",
    level: "assembly",
    kind: "dueBy",
    due: { year: 2028, month: 5 },
    sources: [{ label: "First sitting, 22 May 2023 (PTI)", href: "https://udayavani.com/?p=1477335" }, CONSTITUTION, ECI],
  },
  maharashtra: {
    id: "assemblyMaharashtra",
    level: "assembly",
    kind: "dueBy",
    due: { year: 2029, month: 12 },
    sources: [{ label: "First session, 7 December 2024 (AIR)", href: "https://www.newsonair.gov.in/new-maharashtra-assemblys-special-session-begins-today" }, CONSTITUTION, ECI],
  },
  telangana: {
    id: "assemblyTelangana",
    level: "assembly",
    kind: "dueBy",
    due: { year: 2028, month: 12 },
    sources: [
      {
        label: "First session, 9 December 2023 (Deccan Herald)",
        href: "https://www.deccanherald.com/amp/story/india%2Ftelangana%2Fnewly-elected-mlas-take-oath-as-first-session-of-third-telangana-assembly-begins-bjp-lawmakers-stay-away-2804286",
      },
      CONSTITUTION,
      ECI,
    ],
  },
  delhi: {
    id: "assemblyDelhi",
    level: "assembly",
    kind: "dueBy",
    due: { year: 2030, month: 2 },
    sources: [{ label: "First session, 24 February 2025 (AIR)", href: "https://www.newsonair.gov.in/first-session-of-eighth-assembly-of-delhi-will-begin-tomorrow" }, CONSTITUTION, ECI],
  },
  "tamil-nadu": {
    id: "assemblyTamilNadu",
    level: "assembly",
    kind: "dueBy",
    due: { year: 2031, month: 5 },
    sources: [{ label: "2026 State elections (Britannica)", href: "https://www.britannica.com/topic/2026-State-Elections-in-India" }, CONSTITUTION, ECI],
  },
  "west-bengal": {
    id: "assemblyWestBengal",
    level: "assembly",
    kind: "dueBy",
    due: { year: 2031, month: 5 },
    sources: [{ label: "2026 State elections (Britannica)", href: "https://www.britannica.com/topic/2026-State-Elections-in-India" }, CONSTITUTION, ECI],
  },
  "uttar-pradesh": {
    id: "assemblyUttarPradesh",
    level: "assembly",
    kind: "dueBy",
    due: { year: 2027, month: 5 },
    sources: [
      {
        label: "Census schedule moved because assembly terms end by May 2027 (Daily Excelsior)",
        href: "https://www.dailyexcelsior.com/census-population-enumeration-in-4-poll-bound-states-from-dec-1-2026-to-jan-4-2027/",
      },
      CONSTITUTION,
      ECI,
    ],
  },
};

const KARNATAKA_ZP_TP: NextElectionItem = {
  id: "zpTpKarnataka",
  level: "rural",
  kind: "notAnnounced",
  sources: [
    { label: "Seat reservation notified (Samyukta Karnataka)", href: "https://samyuktakarnataka.in/news/karnataka/zilla-panchayat-and-taluk-panchayat-elections-reservation-notification-published/" },
    { label: "Minister on timing (Deccan Herald)", href: "https://www.deccanherald.com/india/karnataka/karnataka-zilla-taluk-panchayat-polls-likely-in-january-first-week-4172920" },
  ],
};

/** Local bodies, by district slug. Only bodies whose status was verified. */
const LOCAL: Record<string, NextElectionItem[]> = {
  mysuru: [
    {
      id: "mysuruCorporation",
      level: "urban",
      kind: "notAnnounced",
      sources: [
        { label: "Mayor elected, Nov 2018 (The News Minute)", href: "https://www.thenewsminute.com/article/congress-pushpalatha-jagannath-elected-new-mysuru-mayor-91727" },
        {
          label: "State Election Commissioner on the pending city corporations (Deccan Herald)",
          href: "https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Felections-for-5-city-corporations-to-be-held-this-year-state-election-commissioner-3460897",
        },
      ],
    },
    KARNATAKA_ZP_TP,
  ],
  // Mandya City Municipal Council: term and status not verified → not shown.
  mandya: [KARNATAKA_ZP_TP],
  "bengaluru-urban": [
    {
      id: "bengaluruCorporations",
      level: "urban",
      kind: "courtOrder",
      due: { year: 2026, month: 12 },
      sources: [
        { label: "Supreme Court order, 17 July 2026 (ThePrint)", href: "https://theprint.in/india/sc-extends-deadline-for-conducting-elections-of-5-city-corporations-in-bengaluru/2989021/" },
        { label: "Supreme Court order (Verdictum)", href: "https://www.verdictum.in/supreme-court/deadline-for-bengaluru-five-city-corporation-election-extended-1617929" },
      ],
    },
  ],
  pune: [
    {
      id: "puneCorporation",
      level: "urban",
      kind: "dueBy",
      due: { year: 2031 },
      sources: [
        { label: "Polls on 15 January 2026 (Deccan Herald)", href: "https://www.deccanherald.com/amp/story/india%2Fmaharashtra%2Fbmc-28-other-municipal-corporations-in-maharashtra-to-go-to-polls-on-january-15-counting-a-day-later-3831536" },
        { label: "Results (India TV)", href: "https://www.indiatvnews.com/maharashtra/pune-municipal-corporation-election-results-2026-check-complete-list-of-winners-2026-01-16-1025884" },
        { label: "State Election Commission, Maharashtra", href: "https://mahasec.maharashtra.gov.in" },
      ],
    },
    {
      id: "puneZp",
      level: "rural",
      kind: "dueBy",
      due: { year: 2031 },
      sources: [
        { label: "Zilla Parishad polls announced (ETV Bharat)", href: "https://www.etvbharat.com/en/state/elections-announced-for-12-zilla-parishads-and-125-panchayat-samitis-in-maharashtra-enn26011305090" },
        { label: "State Election Commission, Maharashtra", href: "https://mahasec.maharashtra.gov.in" },
      ],
    },
  ],
  mumbai: [
    {
      id: "mumbaiCorporation",
      level: "urban",
      kind: "dueBy",
      due: { year: 2031 },
      sources: [
        { label: "Polls on 15 January 2026 (Deccan Herald)", href: "https://www.deccanherald.com/amp/story/india%2Fmaharashtra%2Fbmc-28-other-municipal-corporations-in-maharashtra-to-go-to-polls-on-january-15-counting-a-day-later-3831536" },
        { label: "State Election Commission, Maharashtra", href: "https://mahasec.maharashtra.gov.in" },
      ],
    },
  ],
  hyderabad: [
    {
      id: "hyderabadCorporation",
      level: "urban",
      kind: "notAnnounced",
      sources: [
        { label: "GHMC left out of the 11 Feb 2026 polls (Deccan Chronicle)", href: "https://www.deccanchronicle.com/southern-states/telangana/municipal-elections-on-february-11-results-on-february-12-1933031" },
        { label: "Government plans (Deccan Chronicle)", href: "https://www.deccanchronicle.com/southern-states/telangana/ghmc-elections-likely-in-november-revanth-speeds-up-development-projects-1962251" },
        { label: "State Election Commission, Telangana", href: "https://tsec.gov.in" },
      ],
    },
  ],
  chennai: [
    {
      id: "chennaiCorporation",
      level: "urban",
      kind: "dueBy",
      due: { year: 2027 },
      sources: [
        { label: "Civic polls likely early 2027 (DT Next)", href: "https://www.dtnext.in/news/tamilnadu/tn-civic-body-polls-likely-to-be-deferred-to-early-next-year" },
        { label: "Civic polls likely early 2027 (Deccan Chronicle)", href: "https://www.deccanchronicle.com/southern-states/tamil-nadu/tn-civic-polls-likely-to-be-deferred-to-early-2027-1974575" },
        { label: "Tamil Nadu State Election Commission", href: "https://tnsec.tn.gov.in" },
      ],
    },
  ],
  kolkata: [
    {
      id: "kolkataCorporation",
      level: "urban",
      kind: "notAnnounced",
      sources: [
        { label: "Last poll, December 2021 (Deccan Herald)", href: "https://www.deccanherald.com/national/east-and-northeast/kolkata-civic-polls-to-be-held-on-december-19-1054320.html" },
        { label: "High Court clears EVM issue, Oct 2026 (The Statesman)", href: "https://www.thestatesman.com/cities/kolkata/evm-hurdle-solved-calcutta-high-court-clears-way-for-seven-municipal-polls-1503651052.html" },
      ],
    },
  ],
  lucknow: [
    {
      id: "lucknowCorporation",
      level: "urban",
      kind: "dueBy",
      due: { year: 2028 },
      sources: [
        { label: "Result of the May 2023 poll (The Hitavada)", href: "https://www.thehitavada.com/Encyc/2023/5/14/Clean-sweep-for-BJP-in-UP-mayoral-polls.html" },
      ],
    },
    {
      id: "upPanchayats",
      level: "rural",
      kind: "notAnnounced",
      sources: [
        {
          label: "High Court: hold the polls within three months (India TV, 14 Oct 2026)",
          href: "https://www.indiatvnews.com/uttar-pradesh/up-panchayat-polls-must-be-held-within-3-months-directs-high-court-outgoing-pradhans-to-stay-administrators-2026-10-14-1056963",
        },
      ],
    },
  ],
  "new-delhi": [
    {
      id: "ndmc",
      level: "urban",
      kind: "none",
      sources: [{ label: "New Delhi Municipal Council", href: "https://www.ndmc.gov.in" }],
    },
    {
      id: "mcd",
      level: "urban",
      kind: "dueBy",
      due: { year: 2028, month: 1 },
      sources: [
        { label: "Results, December 2022 (India TV)", href: "https://www.indiatvnews.com/delhi-mcd-election-2022/results" },
        { label: "First meeting, 6 January 2023 (Deccan Herald)", href: "https://www.deccanherald.com/india/after-ruckus-at-first-meet-mcd-convened-on-jan-24-to-elect-mayor-1181516.html" },
        { label: "State Election Commission, Delhi", href: "https://sec.delhi.gov.in" },
      ],
    },
  ],
};

/**
 * The elections ahead for a district's voters, in order: Lok Sabha, state
 * assembly, city/town bodies, then village/block/district panchayats.
 * An empty list means the district is not covered yet (the page then shows
 * nothing rather than a guess).
 */
export function nextElectionsFor(stateSlug: string, districtSlug: string): NextElectionItem[] {
  const assembly = ASSEMBLY[stateSlug];
  if (!assembly) return [];
  const local = LOCAL[districtSlug] ?? [];
  return [LOK_SABHA, assembly, ...local.filter((i) => i.level === "urban"), ...local.filter((i) => i.level === "rural")];
}
