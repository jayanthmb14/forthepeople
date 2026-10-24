/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Central-government GePNIC portals (etenders.gov.in, eprocure.gov.in,
// defproc.gov.in, eprocurebel.co.in) and the Uttar Pradesh portal: which unit
// belongs to which district, and what a tender's own page must agree with
// (src/scraper/lib/gepnic-central.ts, CENTRAL_RULES in tender-portals.ts).
// Fixtures are real pages of 24 Oct 2026, trimmed.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  CENTRAL_PORTALS,
  CENTRAL_RULES,
  DISTRICT_PINCODES,
  GEPNIC_ORGS,
  GEPNIC_PORTALS,
  INSTITUTION_SOURCES,
  tenderCoverageFor,
  tenderSourcesFor,
  tendersCollectedFor,
} from "@/lib/constants/tender-portals";
import { districtDecision, pincodeInRanges, unitMatches } from "@/scraper/lib/gepnic-central";
import { detailProblems, parseOrgTenders, parseTenderDetail } from "@/scraper/lib/gepnic";
import { planPortalJobs } from "@/scraper/jobs/gepnic-tenders";

const raw = (name: string) => readFileSync(path.join(__dirname, "fixtures/collectors", name), "utf8");
const orgNames = JSON.parse(raw("central-org-names-2026-10-24.json")).orgs as Record<string, string[]>;
const D = (slug: string, name: string, stateSlug: string, stateName: string) => ({ id: slug, slug, name, stateSlug, stateName });

describe("the rules are well-formed", () => {
  it("every organisation is on its portal's list as checked on 24 Oct 2026 (a typo would silently read nothing)", () => {
    for (const r of CENTRAL_RULES) {
      const host = CENTRAL_PORTALS[r.portal].host;
      expect(orgNames[host], `${r.shortCode}: org list of ${host}`).toContain(r.org);
    }
    // Lucknow's bodies are read from the Uttar Pradesh portal.
    for (const o of GEPNIC_ORGS.lucknow) expect(orgNames[GEPNIC_PORTALS["uttar-pradesh"].host], o.shortCode).toContain(o.org);
  });

  it("every unit pattern compiles; short codes are unique and well-formed", () => {
    const codes = new Set<string>();
    for (const r of CENTRAL_RULES) {
      if (r.unit) expect(() => new RegExp(r.unit!, "i"), r.shortCode).not.toThrow();
      expect(r.shortCode).toMatch(/^[A-Z]{2}_[A-Z0-9_]+$/);
      expect(codes.has(r.shortCode), `duplicate ${r.shortCode}`).toBe(false);
      codes.add(r.shortCode);
    }
    for (const orgs of Object.values(GEPNIC_ORGS)) for (const o of orgs) expect(codes.has(o.shortCode)).toBe(false);
    for (const i of INSTITUTION_SOURCES) expect(codes.has(i.authority.shortCode)).toBe(false);
  });

  it("a 'pincode' rule only exists where the district has strict PIN ranges; every district has ranges", () => {
    for (const r of CENTRAL_RULES) {
      const ranges = DISTRICT_PINCODES[r.district];
      expect(ranges, `${r.shortCode}: ${r.district}`).toBeDefined();
      if (r.mode === "pincode") expect(ranges.strict.length, r.shortCode).toBeGreaterThan(0);
      expect(r.unit || r.mode === "unit", `${r.shortCode}: a pincode rule needs a unit pattern`).toBeTruthy();
    }
  });

  it("portal codes are unique (TenderScraperConfig.portalCode)", () => {
    const codes = [...Object.values(GEPNIC_PORTALS), ...Object.values(CENTRAL_PORTALS)].map((p) => p.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe("PIN code decisions", () => {
  it("checks six-digit codes against ranges", () => {
    expect(pincodeInRanges("560063", DISTRICT_PINCODES["bengaluru-urban"].strict)).toBe(true);
    expect(pincodeInRanges("562110", DISTRICT_PINCODES["bengaluru-urban"].strict)).toBe(false); // Devanahalli = Bengaluru Rural
    expect(pincodeInRanges("5600", DISTRICT_PINCODES["bengaluru-urban"].strict)).toBe(false);
    expect(pincodeInRanges(null, DISTRICT_PINCODES.mysuru.strict)).toBe(false);
  });

  it("'unit': kept without a PIN; kept inside the wide range; dropped outside it", () => {
    expect(districtDecision({ mode: "unit" }, "mysuru", null).ok).toBe(true);
    expect(districtDecision({ mode: "unit" }, "mysuru", "570020").ok).toBe(true);
    expect(districtDecision({ mode: "unit" }, "mysuru", "560001").ok).toBe(false);
    // CSIR-CLRI Chennai also buys for its Kolkata centre
    expect(districtDecision({ mode: "unit" }, "chennai", "700040").ok).toBe(false);
    expect(districtDecision({ mode: "unit" }, "chennai", "600020").ok).toBe(true);
  });

  it("'pincode': needs a PIN inside the strict range; never guesses", () => {
    expect(districtDecision({ mode: "pincode" }, "bengaluru-urban", null)).toEqual({ ok: false, reason: "no PIN code on the tender page" });
    expect(districtDecision({ mode: "pincode" }, "bengaluru-urban", "560063").ok).toBe(true);
    expect(districtDecision({ mode: "pincode" }, "bengaluru-urban", "600045").ok).toBe(false); // GE (AF) Tambaram, under a Bangalore zone
    expect(districtDecision({ mode: "pincode" }, "chennai", "600020").ok).toBe(false); // no strict ranges for Chennai
  });

  it("a state-portal body (no mode) is always kept", () => {
    expect(districtDecision({}, "pune", "999999").ok).toBe(true);
  });
});

describe("which unit does a listed tender belong to", () => {
  const chain = ["Council of Scientific and Industrial Research", "CFTRI-Mysore - CSIR", "Purchase-CFTRI - CSIR"];
  it("matches the pattern on the chain below the organisation, ignoring case", () => {
    expect(unitMatches({ unit: "CFTRI-Mysore" }, chain)).toBe(true);
    expect(unitMatches({ unit: "cftri-mysore" }, chain)).toBe(true);
    expect(unitMatches({ unit: "NGRI-Hyderabad|IICT-Hyderabad" }, chain)).toBe(false);
    // the organisation's own name does not count as a unit
    expect(unitMatches({ unit: "Scientific" }, chain)).toBe(false);
    expect(unitMatches({}, chain)).toBe(true);
  });

  it("the CSIR listing splits CFTRI (Mysuru) from the other laboratories", () => {
    const rows = parseOrgTenders(raw("gepnic-org-tenders-central-csir.html"), CENTRAL_PORTALS.etenders.app);
    const mysuru = CENTRAL_RULES.find((r) => r.shortCode === "KA_CSIR_CFTRI")!;
    const mine = rows.filter((t) => unitMatches(mysuru, t.orgChain));
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((t) => /CFTRI-Mysore/.test(t.orgChain[1]))).toBe(true);
    expect(rows.length).toBeGreaterThan(mine.length);
    expect(rows.filter((t) => !unitMatches(mysuru, t.orgChain)).some((t) => /IGIB-Delhi/.test(t.orgChain[1]))).toBe(true);
  });

  it("BEML's listing splits the Mysuru complex from Bengaluru and Kolkata", () => {
    const rows = parseOrgTenders(raw("gepnic-org-tenders-central-beml.html"), CENTRAL_PORTALS.bel.app);
    const mys = CENTRAL_RULES.find((r) => r.shortCode === "KA_BEML_MYSURU")!;
    const blr = CENTRAL_RULES.find((r) => r.shortCode === "KA_BEML_BENGALURU")!;
    expect(rows.filter((t) => unitMatches(mys, t.orgChain))).toHaveLength(3);
    expect(rows.filter((t) => unitMatches(mys, t.orgChain)).every((t) => /Mysore Complex/.test(t.orgChain[1]))).toBe(true);
    expect(rows.filter((t) => unitMatches(blr, t.orgChain)).length).toBeGreaterThan(0);
    expect(rows.some((t) => /RO-Kolkata/.test(t.orgChain.join("||")) && !unitMatches(mys, t.orgChain) && !unitMatches(blr, t.orgChain))).toBe(true);
  });
});

describe("a central tender's own page", () => {
  const now = new Date("2026-10-24T06:00:00Z");

  it("CFTRI (etenders.gov.in): place, PIN, type and the unpublished value", () => {
    const d = parseTenderDetail(raw("gepnic-tender-central-cftri-2026_CSIR_295153_1.html"))!;
    expect(d).toMatchObject({
      tenderId: "2026_CSIR_295153_1",
      refNo: "CFTRI/74280/26-27",
      tenderType: "Global Tenders",
      tenderCategory: "Goods",
      valueInr: null, // "NA" on the portal: not published, never zero
      emdInr: BigInt(2_000_000),
      feeInr: null, // 0.00
      location: "CSIR-CFTRI",
      pincode: "570020",
    });
    expect(d.orgChain[0]).toBe("Council of Scientific and Industrial Research");
    const rule = CENTRAL_RULES.find((r) => r.shortCode === "KA_CSIR_CFTRI")!;
    expect(districtDecision(rule, "mysuru", d.pincode).ok).toBe(true);
    const rows = parseOrgTenders(raw("gepnic-org-tenders-central-csir.html"), CENTRAL_PORTALS.etenders.app);
    const listed = rows.find((t) => t.tenderId === d.tenderId);
    // the trimmed listing may not hold this exact tender; when it does it must agree
    if (listed) expect(detailProblems(listed, d, rule.org, now)).toEqual([]);
  });

  it("BEML Mysore complex: PIN 570018 is Mysuru", () => {
    const d = parseTenderDetail(raw("gepnic-tender-central-beml-mysore-2026_BEML_100437_2.html"))!;
    expect(d).toMatchObject({ tenderId: "2026_BEML_100437_2", tenderType: "Limited", pincode: "570018" });
    const rule = CENTRAL_RULES.find((r) => r.shortCode === "KA_BEML_MYSURU")!;
    expect(districtDecision(rule, "mysuru", d.pincode).ok).toBe(true);
    expect(districtDecision(rule, "bengaluru-urban", d.pincode).ok).toBe(false); // a Mysuru PIN is no evidence for Bengaluru
  });

  it("MES Yelahanka: kept for Bengaluru Urban on its PIN; the same page would be refused for Mysuru", () => {
    const d = parseTenderDetail(raw("gepnic-tender-central-mes-yelahanka-2026_MES_793728_1.html"))!;
    expect(d.pincode).toBe("560063");
    const blr = CENTRAL_RULES.find((r) => r.shortCode === "KA_MES_BENGALURU")!;
    const mys = CENTRAL_RULES.find((r) => r.shortCode === "KA_MES_MYSURU")!;
    expect(blr.mode).toBe("pincode");
    expect(districtDecision(blr, "bengaluru-urban", d.pincode).ok).toBe(true);
    expect(districtDecision(mys, "mysuru", d.pincode).ok).toBe(false);
    // the listing pattern accepts "GE(AF) Yelehanka - MES" and the Bangalore zones
    expect(unitMatches(blr, ["E-IN-C BRANCH - MILITARY ENGINEER SERVICES", "CESC AND CE (AF) BANGALORE - MES", "CWE (AF) (SOUTH) BANGALORE - MES", "GE(AF) Yelehanka - MES"])).toBe(true);
    expect(unitMatches(blr, ["E-IN-C BRANCH - MILITARY ENGINEER SERVICES", "CE SC AND CE CHENNAI ZONE - MES", "CWE (ARMY) CHENNAI - MES"])).toBe(false);
  });

  it("IISc (eprocure.gov.in): whole organisation, PIN 560012", () => {
    const d = parseTenderDetail(raw("gepnic-tender-central-iisc-2026_IISC_931460_1.html"))!;
    expect(d).toMatchObject({ tenderId: "2026_IISC_931460_1", location: "IISc", pincode: "560012" });
    const rule = CENTRAL_RULES.find((r) => r.shortCode === "KA_IISC")!;
    expect(rule.unit).toBeUndefined();
    expect(districtDecision(rule, "bengaluru-urban", d.pincode).ok).toBe(true);
  });
});

describe("what each district gets", () => {
  it("Karnataka's districts have central and institution sources, not the state portal", () => {
    for (const slug of ["mysuru", "bengaluru-urban"]) {
      const s = tenderSourcesFor("karnataka", slug);
      expect(s.some((x) => x.kind === "state")).toBe(false);
      expect(s.some((x) => x.kind === "central")).toBe(true);
      expect(tenderCoverageFor("karnataka", slug)).toBe("central");
      expect(tendersCollectedFor("karnataka", slug)).toBe(true);
    }
    expect(tenderSourcesFor("karnataka", "mysuru").map((x) => x.host)).toEqual(
      expect.arrayContaining(["etenders.gov.in", "eprocurebel.co.in", "www.cftri.res.in", "www.brbnmpl.co.in"]),
    );
    expect(tenderSourcesFor("karnataka", "bengaluru-urban").some((x) => x.kind === "institution")).toBe(false);
  });

  it("Mandya has no portal of its own to read: only central bodies' works on a Mandya PIN; a district with nothing is 'none'", () => {
    expect(tenderSourcesFor("karnataka", "mandya").map((x) => x.kind)).toEqual(["central", "central"]);
    expect(tenderCoverageFor("karnataka", "mandya")).toBe("central");
    expect(tenderSourcesFor("karnataka", "tumakuru")).toEqual([]);
    expect(tenderCoverageFor("karnataka", "tumakuru")).toBe("none");
    expect(tendersCollectedFor("karnataka", "tumakuru")).toBe(false);
  });

  it("Pune has the state portal first, then central bodies; Lucknow uses the UP portal", () => {
    expect(tenderCoverageFor("maharashtra", "pune")).toBe("full");
    expect(tenderSourcesFor("maharashtra", "pune")[0].host).toBe("mahatenders.gov.in");
    expect(tenderSourcesFor("uttar-pradesh", "lucknow")[0].host).toBe("etender.up.nic.in");
  });

  it("the plan reads each portal once and leaves out a district with no source", () => {
    const plan = planPortalJobs([
      D("mysuru", "Mysuru", "karnataka", "Karnataka"),
      D("tumakuru", "Tumakuru", "karnataka", "Karnataka"),
      D("bengaluru-urban", "Bengaluru Urban", "karnataka", "Karnataka"),
      D("lucknow", "Lucknow", "uttar-pradesh", "Uttar Pradesh"),
    ]);
    expect(plan.notCovered).toEqual(["tumakuru"]);
    const hosts = plan.jobs.map((j) => j.portal.host).sort();
    expect(hosts).toEqual([...new Set(hosts)]);
    expect(hosts).toEqual(expect.arrayContaining(["etenders.gov.in", "eprocure.gov.in", "defproc.gov.in", "eprocurebel.co.in", "etender.up.nic.in"]));
    const etenders = plan.jobs.find((j) => j.portal.host === "etenders.gov.in")!;
    expect(new Set(etenders.entries.map((e) => e.district.slug))).toEqual(new Set(["mysuru", "bengaluru-urban", "lucknow"]));
  });
});
