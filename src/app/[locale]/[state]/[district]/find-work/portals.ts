/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The official websites on the "Find work" page. The addresses are in the
// fact file "where-to-look-for-work"; here each gets a key for its words
// (page_find-work, "sites.<key>") and what it is for. An address without a
// line here stops the build: a new one needs its words first.

export type PortalKind = "jobs" | "learn" | "office";

const PORTALS: Record<string, { key: string; kind: PortalKind }> = {
  "ncs.gov.in": { key: "ncs", kind: "jobs" },
  "www.apprenticeshipindia.gov.in": { key: "apprentice", kind: "learn" },
  "kaushalya.karnataka.gov.in": { key: "karnataka", kind: "learn" },
  "employment.delhi.gov.in": { key: "delhi", kind: "jobs" },
  "rojgar.mahaswayam.gov.in": { key: "maharashtra", kind: "jobs" },
  "tnvelaivaaippu.gov.in": { key: "tnOffice", kind: "jobs" },
  "www.tnprivatejobs.tn.gov.in": { key: "tnPrivate", kind: "jobs" },
  "employment.telangana.gov.in": { key: "tgOffice", kind: "jobs" },
  "deet.telangana.gov.in": { key: "tgDeet", kind: "jobs" },
  "sewayojan.up.nic.in": { key: "up", kind: "jobs" },
  "employmentbankwb.gov.in": { key: "wbBank", kind: "jobs" },
  "www.pbssd.gov.in": { key: "wbSkill", kind: "learn" },
  "bengaluruurban.nic.in": { key: "bengaluruOffice", kind: "office" },
  "mandya.nic.in": { key: "mandyaOffice", kind: "office" },
};

export interface Portal {
  key: string;
  kind: PortalKind;
  url: string;
  host: string;
}

export function portalOf(url: string): Portal {
  const host = new URL(url).host;
  const known = PORTALS[host];
  if (!known) throw new Error(`find-work: no words for ${host}`);
  return { ...known, url, host: host.replace(/^www\./, "") };
}
