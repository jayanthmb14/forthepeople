/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Institution notice pages (src/scraper/lib/institution-tenders.ts): CSIR-CFTRI
// and BRBNMPL, Mysuru. Fixtures are the real pages of 24 Oct 2026, trimmed to a few rows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  brbnmplPress,
  parseBrbnmplTenders,
  parseCftriDates,
  parseCftriTenders,
  parseDayMonthYear,
  parseDotDate,
} from "@/scraper/lib/institution-tenders";
import { institutionWrite, rowsToKeep } from "@/scraper/jobs/institution-tenders";
import { INSTITUTION_SOURCES } from "@/lib/constants/tender-portals";

const page = (name: string) => readFileSync(path.join(__dirname, "fixtures/collectors", name), "utf8");
const CFTRI = INSTITUTION_SOURCES.find((s) => s.code === "CFTRI")!;
const BRB = INSTITUTION_SOURCES.find((s) => s.code === "BRBNMPL")!;
const iso = (d: Date | null) => d?.toISOString() ?? null;

describe("dates on the institution pages are Indian time", () => {
  it("reads dd.mm.yyyy with 24-hour and 12-hour times", () => {
    expect(iso(parseDotDate("25.09.2026 at 1830 Hrs"))).toBe("2026-09-25T13:00:00.000Z");
    expect(iso(parseDotDate("17-11-2026 1500 Hrs"))).toBe("2026-11-17T09:30:00.000Z");
    expect(iso(parseDotDate("24.10.2026 till 05:00 PM"))).toBe("2026-10-24T11:30:00.000Z");
    expect(iso(parseDotDate("25.09.2026"))).toBe("2026-09-24T18:30:00.000Z");
  });
  it("returns null for no date or an impossible one", () => {
    expect(parseDotDate("-")).toBeNull();
    expect(parseDotDate("31.02.2026 at 1000 Hrs")).toBeNull();
  });
  it("reads '07 Oct 2026' and can keep the end of the day", () => {
    expect(iso(parseDayMonthYear("07 Oct 2026"))).toBe("2026-10-06T18:30:00.000Z");
    expect(iso(parseDayMonthYear("23 Oct 2026", true))).toBe("2026-10-23T18:29:00.000Z");
    expect(parseDayMonthYear("soon")).toBeNull();
  });
});

describe("CFTRI dates cell", () => {
  it("drops struck-through dates and keeps the live ones", () => {
    const d = parseCftriDates(
      '25.09.2026 at 1830 Hrs<br /><s>05.10.2026 till 1500 Hrs</s><BR>12.10.2026 till 1500 Hrs&nbsp;<img src="x.gif"/><br />Technical bid opening<br><s>06.10.2026 at 1500 Hrs</s><br>13.10.2026 at 1500 Hrs',
    );
    expect(iso(d.start)).toBe("2026-09-25T13:00:00.000Z");
    expect(iso(d.end)).toBe("2026-10-12T09:30:00.000Z");
    expect(iso(d.opening)).toBe("2026-10-13T09:30:00.000Z");
  });
  it("reads the other two layouts", () => {
    const a = parseCftriDates("<br>Last Date &amp; Time of Submission of e-Bid: 17-11-2026 1500 Hrs<br>Bid opening online on 18-11-2026 1530 Hrs");
    expect(a.start).toBeNull();
    expect(iso(a.end)).toBe("2026-11-17T09:30:00.000Z");
    expect(iso(a.opening)).toBe("2026-11-18T10:00:00.000Z");
    const b = parseCftriDates("13.10.2026 from 03:00 PM<br />24.10.2026 till 05:00 PM<br />Technical Bid opening date<br>26.10.2026 at 03:00 PM");
    expect(iso(b.start)).toBe("2026-10-13T09:30:00.000Z");
    expect(iso(b.end)).toBe("2026-10-24T11:30:00.000Z");
    expect(iso(b.opening)).toBe("2026-10-26T09:30:00.000Z");
  });
});

describe("CFTRI page", () => {
  const rows = parseCftriTenders(page("cftri-tenders-2026-10-24.html"), CFTRI.pageUrl);
  const by = (id: string) => rows.find((r) => r.sourceTenderId === id)!;

  it("reads reference, title, dates, notice and the portal the bids go to", () => {
    expect(rows).toHaveLength(6);
    const r = by("CFTRI/74280/26-27");
    expect(r.title).toMatch(/^UHPLC High Resolution Mass Spectrometer/);
    expect(iso(r.publishedAt)).toBe("2026-10-19T18:30:00.000Z");
    expect(iso(r.bidEndAt)).toBe("2026-11-17T09:30:00.000Z");
    expect(iso(r.preBidAt)).toBe("2026-10-27T05:30:00.000Z");
    expect(r.noticeUrl).toBe("https://www.cftri.res.in/tenderfiles/74280NITUHPLC-20102026.pdf");
    expect(r.bidPortalHost).toBe("etenders.gov.in");
    expect(by("CFTRI/74294/26-27").bidPortalHost).toBe("gem.gov.in");
    expect(by("2026_CSIR_292307_1").bidPortalHost).toBe("eprocure.gov.in");
  });

  it("uses the superseded-date-free closing date", () => {
    expect(iso(by("2026_CSIR_292307_1").bidEndAt)).toBe("2026-10-12T09:30:00.000Z");
  });

  it("keeps only rows the portals do not carry (GeM), and rows not long closed", () => {
    const now = new Date("2026-10-24T06:00:00Z");
    const { keep } = rowsToKeep(CFTRI, rows, now);
    expect(keep.map((r) => r.sourceTenderId)).toEqual(["CFTRI/74298/26-27", "CFTRI/74294/26-27"]);
    // 74294 closed on 5 Oct 2026, within the 30 days kept; in January both are dropped.
    expect(rowsToKeep(CFTRI, rows, new Date("2027-01-15T00:00:00Z")).keep).toHaveLength(0);
  });

  it("writes value as not published (null), the district's names and the notice link", () => {
    const district = { id: "d", slug: "mysuru", name: "Mysuru", stateSlug: "karnataka", stateName: "Karnataka" };
    const w = institutionWrite(CFTRI, district, by("CFTRI/74298/26-27"));
    expect(w).toMatchObject({
      portalHost: "www.cftri.res.in",
      sourceTenderId: "CFTRI/74298/26-27",
      estimatedValueInr: null,
      locationDistrict: "Mysuru",
      locationState: "Karnataka",
      workType: "NOT STATED",
    });
    expect(w.sourceUrl).toMatch(/^https:\/\/www\.cftri\.res\.in\/tenderfiles\//);
    expect(w.contentHash).toMatch(/^[0-9a-f]{32}$/);
  });
});

describe("BRBNMPL page", () => {
  const rows = parseBrbnmplTenders(page("brbnmpl-tenders-2026-10-24.html"), BRB.pageUrl);
  const by = (id: string) => rows.find((r) => r.sourceTenderId === id)!;

  it("reads number, title (tags and corrigendum notes removed), dates and links", () => {
    expect(rows).toHaveLength(5);
    const r = by("023/MYS/MMD/2026-27");
    expect(r.title).toBe("Replacement of Filter Media for Pressure Sand Filters (PSF) and Activated Carbon Filters (ACF) at BRBNMPL, Mysuru");
    expect(iso(r.publishedAt)).toBe("2026-08-23T18:30:00.000Z");
    expect(iso(r.bidEndAt)).toBe("2026-10-23T18:29:00.000Z"); // 23 Oct, end of day: no time on the page
    expect(r.bidPortalHost).toBe("mstcecommerce.com");
    expect(r.noticeUrl).toMatch(/^https:\/\/www\.brbnmpl\.co\.in\/tender\/e-tender-mstc-replacement/);
    expect(by("GEM/2026/B/8013633").bidPortalHost).toBe("gem.gov.in");
  });

  it("tells the two presses apart; Mysuru wins when both are named", () => {
    expect(brbnmplPress("Boom barrier at BRBNMPL, Salboni", "GEM/2026/B/8013802")).toBe("salboni");
    expect(brbnmplPress("Hosiery cutting at BRBNMPL, Mysuru and Salboni", "GEM/2026/B/8013633")).toBe("mysuru");
    expect(brbnmplPress("Nitrile gloves at BRBNMPL", "026/MYS/MMD/2026-27")).toBe("mysuru");
    expect(brbnmplPress("Office chairs", "GEM/2026/B/1")).toBeNull();
  });

  it("keeps Mysuru rows only; a Salboni-only row is not Mysuru's", () => {
    const now = new Date("2026-10-24T06:00:00Z");
    const { keep } = rowsToKeep(BRB, rows, now);
    expect(keep.map((r) => r.sourceTenderId).sort()).toEqual(["013/MYS/MMD/2026-27", "023/MYS/MMD/2026-27", "028/MYS/MMD/2026-27", "GEM/2026/B/8013633"]);
    expect(keep.some((r) => r.sourceTenderId === "GEM/2026/B/8013802")).toBe(false);
  });
});
