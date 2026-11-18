import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseCftriTenders, COVERED_PORTAL_HOSTS } from "@/scraper/lib/institution-tenders";

const html = fs.readFileSync(path.join(__dirname, "fixtures/tenders/cftri-cards-2026-11-19.html"), "utf8");

describe("CFTRI tender cards (site of Nov 2026)", () => {
  const rows = parseCftriTenders(html, "https://www.cftri.res.in/tenders");
  it("reads all eight cards with a number, title and last date", () => {
    expect(rows).toHaveLength(8);
    for (const r of rows) {
      expect(r.sourceTenderId).toMatch(/^[A-Z]+\/[A-Z0-9/-]+/);
      expect(r.title.length).toBeGreaterThan(5);
      expect(r.bidEndAt).toBeInstanceOf(Date);
    }
  });
  it("reads the first card's facts as printed", () => {
    const r = rows.find((x) => x.sourceTenderId === "CFTRI/74293/26-27")!;
    expect(r.title).toBe("Supply and installation of Reactor Sterilizer");
    expect(r.publishedAt?.toISOString().slice(0, 10)).toBe("2026-10-29"); // 30 Oct 00:00 IST
    expect(r.bidPortalHost).toBeNull();
  });
  it("marks GeM and CPP Portal cards so the duplicates can be dropped", () => {
    expect(rows.filter((r) => r.bidPortalHost === "gem.gov.in").length).toBeGreaterThan(0);
    const cpp = rows.filter((r) => r.bidPortalHost === "eprocure.gov.in");
    expect(cpp.length).toBe(2);
    expect(COVERED_PORTAL_HOSTS).toContain("eprocure.gov.in");
  });
  it("gives every notice an absolute https link", () => {
    for (const r of rows) expect(r.noticeUrl).toMatch(/^https:\/\/www\.cftri\.res\.in\//);
  });
});
