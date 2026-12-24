/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The "Check this data" panel and the stale notice must name the source the
// rows really came from (Sept 2026 review): tenders come only from the
// portals and pages the collector reads (state GePNIC portals, since Oct 2026
// also the central GePNIC portals and two institutions' pages), and police
// stations from state police websites, never NCRB.
import { describe, expect, it } from "vitest";
import { getModuleSources } from "@/lib/constants/state-config";
import { GEPNIC_PORTALS as LIB_PORTALS } from "@/scraper/lib/gepnic";
import { GEPNIC_PORTALS, tenderPortalFor } from "@/lib/constants/tender-portals";
import { modulePortal, moduleSourceNames } from "@/components/district/shell/sources";

describe("tender sources", () => {
  it("names the state's GePNIC portal first, linked to its app page, then the central portals that give the district rows", () => {
    const mh = getModuleSources("tenders", "maharashtra", "pune");
    expect(mh.sources[0]).toBe("mahatenders.gov.in");
    expect(mh.sources).toEqual(expect.arrayContaining(["eprocure.gov.in", "etenders.gov.in"]));
    expect(mh.links?.["mahatenders.gov.in"]).toBe("https://mahatenders.gov.in/nicgep/app");
    // New Delhi has only the Delhi portal's NDMC (no central unit is followed there)
    expect(moduleSourceNames("tenders", "delhi", "new-delhi")).toEqual(["govtprocurement.delhi.gov.in"]);
  });

  it("Karnataka's districts name central portals and institution pages, never the state portal (KPPP cannot be read)", () => {
    const mys = getModuleSources("tenders", "karnataka", "mysuru");
    expect(mys.sources).toEqual(expect.arrayContaining(["etenders.gov.in", "eprocurebel.co.in", "www.cftri.res.in", "www.brbnmpl.co.in"]));
    expect(mys.links?.["www.cftri.res.in"]).toBe("https://www.cftri.res.in/tenders");
    expect(getModuleSources("tenders", "karnataka", "mandya").sources).toEqual(["etenders.gov.in", "eprocure.gov.in"]);
  });

  it("names no source where nothing reads the district", () => {
    expect(getModuleSources("tenders", "karnataka", "tumakuru").sources).toEqual([]);
  });

  it("never names portals that supply no row", () => {
    for (const state of ["karnataka", "maharashtra", "tamil-nadu", "west-bengal", "delhi"]) {
      for (const d of [undefined, "mysuru", "mandya", "pune", "chennai", "kolkata", "new-delhi"]) {
        const text = getModuleSources("tenders", state, d).sources.join(" ");
        expect(text).not.toMatch(/KPPP|IREPS|TenderWizard|MSTC|gem\.gov\.in/i);
      }
    }
  });

  it("links 'check it yourself' to the district's first source, or to nothing", () => {
    expect(modulePortal("tenders", "tamil-nadu", "chennai")).toBe("https://tntenders.gov.in/nicgep/app");
    expect(modulePortal("tenders", "karnataka", "tumakuru")).toBeNull();
    expect(modulePortal("tenders", "karnataka", "mysuru")).toMatch(/^https:\/\/(etenders|eprocure|eprocurebel|www\.cftri)/);
    expect(modulePortal("tenders", "west-bengal", "kolkata")).not.toMatch(/eprocure\.gov\.in/);
  });

  it("uses one portal list for the collector and the panels", () => {
    expect(LIB_PORTALS).toBe(GEPNIC_PORTALS);
    expect(tenderPortalFor("maharashtra")?.host).toBe("mahatenders.gov.in");
    expect(tenderPortalFor("karnataka")).toBeNull();
  });
});

describe("police sources", () => {
  it("names state police websites and links nowhere (not NCRB)", () => {
    expect(moduleSourceNames("police", "karnataka", "mandya")).toEqual(["State police websites"]);
    expect(modulePortal("police", "karnataka", "mandya")).toBeNull();
    expect(modulePortal("police", "maharashtra", "pune") ?? "").not.toMatch(/ncrb/);
  });
});

describe("tender switch follows the collector", () => {
  it("is possible only where the collector reads the district", async () => {
    const { tendersCollectedFor, GEPNIC_ORGS } = await import("@/lib/constants/tender-portals");
    for (const [state, district] of [["maharashtra", "pune"], ["maharashtra", "mumbai"], ["tamil-nadu", "chennai"], ["west-bengal", "kolkata"], ["delhi", "new-delhi"]]) {
      expect(tendersCollectedFor(state, district)).toBe(true);
    }
    // The old KPPP pilot districts were switched on in the DB and read by nothing; since Oct 2026
    // central portals and institution pages give them rows (not the state portal).
    for (const district of ["bengaluru-urban", "mandya", "mysuru"]) {
      expect(tendersCollectedFor("karnataka", district)).toBe(true);
    }
    expect(tendersCollectedFor("karnataka", "tumakuru")).toBe(false);
    // A followed body in a state without a portal would not count either.
    expect(tendersCollectedFor("karnataka", "pune")).toBe(false);
    expect(Object.keys(GEPNIC_ORGS).length).toBeGreaterThan(0);
  });
});
