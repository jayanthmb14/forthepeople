/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The GePNIC collector end to end on saved pages (no network, no database):
// a fake cookie session answers from fixtures, a dry-run sink keeps what
// would be written. Covers central units, the PIN-code check and its "not
// ours" list, one run-log row per portal, a slow portal's own timeouts and
// retries, and one portal failing without stopping the others.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

type Req = { url: string; init: { timeoutMs?: number; retries?: number; retryDelayMs?: number } };
const state = vi.hoisted(() => ({
  requests: [] as Array<{ url: string; init: { timeoutMs?: number; retries?: number; retryDelayMs?: number } }>,
  handler: null as null | ((url: string) => string),
}));

vi.mock("@/scraper/lib/source-fetch", () => ({
  CookieSession: class {
    async request(url: string, init: Req["init"] = {}) {
      state.requests.push({ url, init });
      if (!state.handler) throw new Error("no handler");
      return state.handler(url);
    }
  },
}));

import { collectGepnicTenders } from "@/scraper/jobs/gepnic-tenders";
import { createDryRunSink } from "@/scraper/lib/tender-sink";
import { portalRunStatus, runRowFinish } from "@/scraper/lib/tender-run-log";

const fixture = (name: string) => readFileSync(path.join(__dirname, "fixtures/collectors", name), "utf8");
const D = (slug: string, name: string, stateSlug: string, stateName: string) => ({ id: slug, slug, name, stateSlug, stateName });
const MYSURU = D("mysuru", "Mysuru", "karnataka", "Karnataka");
const BENGALURU = D("bengaluru-urban", "Bengaluru Urban", "karnataka", "Karnataka");
const KOLKATA = D("kolkata", "Kolkata", "west-bengal", "West Bengal");
const deadline = () => Date.now() + 5 * 60_000;

const ORG_LIST = (names: string[]) =>
  `<html><body><table>${names
    .map((n, i) => `<tr><td>${i + 1}</td><td>${n}</td><td><a href="/nicgep/app?component=%24DirectLink&amp;page=FrontEndTendersByOrganisation&amp;service=direct&amp;sp=${i}">5</a></td></tr>`)
    .join("")}</table></body></html>`;

/** A listing page in the portal's shape. */
const LISTING = (rows: Array<{ id: string; title: string; chain: string; closing: string; published: string }>) =>
  `<html><body><table id="table"><tr class="list_header"><td>S.No</td><td>e</td><td>c</td><td>o</td><td>t</td><td>org</td></tr>${rows
    .map(
      (r, i) =>
        `<tr><td>${i + 1}</td><td>${r.published}</td><td>${r.closing}</td><td>${r.closing}</td><td><a href="/nicgep/app?component=%24DirectLink&amp;page=FrontEndViewTender&amp;service=direct&amp;sp=${r.id}">[${r.title}]</a> [ref/${r.id}][${r.id}]</td><td>${r.chain}</td></tr>`,
    )
    .join("")}</table></body></html>`;

beforeEach(() => {
  state.requests = [];
  state.handler = null;
});

describe("central portal, one body serving two districts", () => {
  it("BEML: Mysuru complex tender is written; the Bengaluru rows whose page differs are skipped, nothing is guessed", async () => {
    const orgList = ORG_LIST(["BEML Limited"]);
    state.handler = (url) => {
      if (/FrontEndViewTender/.test(url)) return fixture("gepnic-tender-central-beml-mysore-2026_BEML_100437_2.html");
      if (/component=%24DirectLink/.test(url)) return fixture("gepnic-org-tenders-central-beml.html");
      return orgList;
    };
    const sink = createDryRunSink();
    const out = await collectGepnicTenders([MYSURU, BENGALURU], { deadlineMs: deadline(), log: () => {}, sink, onlyHosts: ["eprocurebel.co.in"] });

    expect(out.perDistrict.mysuru.listed).toBe(3);
    expect(out.perDistrict["bengaluru-urban"].listed).toBe(3);
    expect(out.created).toBe(1);
    expect(sink.report.tenders).toHaveLength(1);
    const w = sink.report.tenders[0].t;
    expect(w).toMatchObject({
      portalHost: "eprocurebel.co.in",
      sourceTenderId: "2026_BEML_100437_2",
      locationDistrict: "Mysuru",
      locationPincode: "570018",
      workType: "GOODS",
      procurementType: "LIMITED",
    });
    expect(sink.report.tenders[0].authorityShortCode).toBe("KA_BEML_MYSURU");
    expect(sink.report.authorities.get("KA_BEML_MYSURU")!.name).toBe("BEML Limited - Mysuru Complex");
    // BEML's list page is read once although two districts follow it: organisation list, BEML's page, then tender pages.
    const listPages = state.requests.filter((r) => /sp=\d+$/.test(r.url));
    expect(listPages).toHaveLength(1);
  });

  it("a PIN outside the strict range is refused and remembered as 'not ours'", async () => {
    const mes = fixture("gepnic-tender-central-mes-yelahanka-2026_MES_793728_1.html");
    const tambaram = mes.replaceAll("2026_MES_793728_1", "2026_MES_900000_1").replaceAll("560063", "600045");
    const MESN = "E-IN-C BRANCH - MILITARY ENGINEER SERVICES";
    const rows = [
      { id: "2026_MES_793728_1", title: "REPAIR/MAINT OF ELECTRIC SUPPLY PANELS,", chain: `${MESN}||CESC AND CE (AF) BANGALORE - MES||CWE (AF) (SOUTH) BANGALORE - MES||GE(AF) Yelehanka - MES`, closing: "03-Nov-2026 06:00 PM", published: "13-Oct-2026 05:50 PM" },
      { id: "2026_MES_900000_1", title: "REPAIR AT TAMBARAM", chain: `${MESN}||CESC AND CE (AF) BANGALORE - MES||CWE (AF) (NORTH) BANGALORE - MES||GE (AF) TAMBARAM - MES`, closing: "03-Nov-2026 06:00 PM", published: "13-Oct-2026 05:50 PM" },
      { id: "2026_MES_900001_1", title: "WORK AT CHENNAI", chain: `${MESN}||CE SC AND CE CHENNAI ZONE - MES||CWE (ARMY) CHENNAI - MES`, closing: "03-Nov-2026 06:00 PM", published: "13-Oct-2026 05:50 PM" },
    ];
    state.handler = (url) => {
      if (/FrontEndViewTender/.test(url)) return url.includes("900000") ? tambaram : mes;
      if (/component=%24DirectLink/.test(url)) return LISTING(rows);
      return ORG_LIST([MESN]);
    };
    const sink = createDryRunSink();
    const out = await collectGepnicTenders([BENGALURU], { deadlineMs: deadline(), log: () => {}, sink, onlyHosts: ["defproc.gov.in"] });
    expect(out.perDistrict["bengaluru-urban"].listed).toBe(2); // the Chennai-only row never matched the unit pattern
    expect(sink.report.tenders.map((x) => x.t.sourceTenderId)).toEqual(["2026_MES_793728_1"]);
    expect(out.perDistrict["bengaluru-urban"].notOurs).toBe(1);
    expect(sink.report.rejected).toEqual([{ host: "defproc.gov.in", id: "2026_MES_900000_1" }]);
  });
});

describe("a regional body whose tenders sit in several districts", () => {
  it("MoRTH (RO Bangalore): the tender's PIN picks Mandya over Bengaluru Urban; a PIN in neither is refused", async () => {
    const MORTH = "Ministry of Road Transport and Highways";
    const base = fixture("gepnic-tender-central-mes-yelahanka-2026_MES_793728_1.html").replaceAll("E-IN-C BRANCH - MILITARY ENGINEER SERVICES", MORTH);
    const pageFor = (id: string, pin: string) => base.replaceAll("2026_MES_793728_1", id).replaceAll("560063", pin);
    const chain = `${MORTH}||P6 Delhi - MoRTH||RO Bangalore - MoRTH||NH Division-Bangalore - MoRTH`;
    const row = (id: string) => ({ id, title: `Road work ${id}`, chain, closing: "03-Nov-2026 06:00 PM", published: "13-Oct-2026 05:50 PM" });
    const rows = [row("2026_MoRTH_1_1"), row("2026_MoRTH_2_1"), row("2026_MoRTH_3_1")];
    const pins: Record<string, string> = { "2026_MoRTH_1_1": "571438", "2026_MoRTH_2_1": "560064", "2026_MoRTH_3_1": "571313" };
    state.handler = (url) => {
      if (/FrontEndViewTender/.test(url)) {
        const id = Object.keys(pins).find((k) => url.includes(k))!;
        return pageFor(id, pins[id]);
      }
      if (/component=%24DirectLink/.test(url)) return LISTING(rows);
      return ORG_LIST([MORTH]);
    };
    const sink = createDryRunSink();
    const out = await collectGepnicTenders([BENGALURU, D("mandya", "Mandya", "karnataka", "Karnataka")], {
      deadlineMs: deadline(),
      log: () => {},
      sink,
      onlyHosts: ["eprocure.gov.in"],
    });
    const byId = Object.fromEntries(sink.report.tenders.map((x) => [x.t.sourceTenderId, x.t.locationDistrict]));
    expect(byId).toEqual({ "2026_MoRTH_1_1": "Mandya", "2026_MoRTH_2_1": "Bengaluru Urban" });
    expect(sink.report.rejected.map((r) => r.id)).toEqual(["2026_MoRTH_3_1"]); // 571313 is Chamarajanagar's
    expect(out.created).toBe(2);
  });
});

describe("one run-log row per portal", () => {
  it("records the counts and a status", async () => {
    state.handler = (url) => {
      if (/FrontEndViewTender/.test(url)) return fixture("gepnic-tender-central-beml-mysore-2026_BEML_100437_2.html");
      if (/component=%24DirectLink/.test(url)) return fixture("gepnic-org-tenders-central-beml.html");
      return ORG_LIST(["BEML Limited"]);
    };
    const sink = createDryRunSink();
    await collectGepnicTenders([MYSURU], { deadlineMs: deadline(), log: () => {}, sink, onlyHosts: ["eprocurebel.co.in"] });
    expect(sink.report.runs).toHaveLength(1);
    const run = sink.report.runs[0];
    expect(run).toMatchObject({ code: "BEL_NIC", engineType: "nicgep", appliesToStates: ["karnataka"], attempted: 1, created: 1 });
    expect(portalRunStatus(run)).toBe("SUCCESS");
  });

  it("status words", () => {
    expect(portalRunStatus({ attempted: 4, failures: [], budgetExhausted: false })).toBe("SUCCESS");
    expect(portalRunStatus({ attempted: 0, failures: [], budgetExhausted: false })).toBe("SUCCESS");
    expect(portalRunStatus({ attempted: 4, failures: [{ district: "x" }], budgetExhausted: false })).toBe("PARTIAL");
    expect(portalRunStatus({ attempted: 4, failures: [], budgetExhausted: true })).toBe("PARTIAL");
    expect(portalRunStatus({ attempted: 2, failures: [{ district: "a" }, { district: "b" }], budgetExhausted: false })).toBe("FAILED");
  });

  it("the row to store keeps at most 20 short error entries", () => {
    const failures = Array.from({ length: 30 }, (_, i) => ({ district: `d${i}`, error: "x".repeat(500) }));
    const row = runRowFinish(
      { code: "WBTENDERS", name: "n", baseUrl: "u", engineType: "nicgep", appliesToStates: [], startedAt: new Date(), attempted: 30, created: 2, updated: 1, skipped: 0, failures, budgetExhausted: false },
      new Date("2026-10-24T00:00:00Z"),
    );
    expect(row).toMatchObject({ status: "FAILED", tendersIngested: 2, tendersUpdated: 1, errorsCount: 30 });
    expect(row.errorLog).toHaveLength(20);
    expect(row.errorLog![0].error).toHaveLength(300);
  });
});

describe("a slow portal and a failing portal", () => {
  it("wbtenders gets longer timeouts and two retries; other portals keep the defaults", async () => {
    state.handler = () => {
      throw new Error("timeout after 90000 ms");
    };
    const sink = createDryRunSink();
    await collectGepnicTenders([KOLKATA, D("pune", "Pune", "maharashtra", "Maharashtra")], { deadlineMs: deadline(), log: () => {}, sink, onlyHosts: ["wbtenders.gov.in", "mahatenders.gov.in"] });
    const wb = state.requests.find((r) => r.url.startsWith("https://wbtenders.gov.in"))!;
    const maha = state.requests.find((r) => r.url.startsWith("https://mahatenders.gov.in"))!;
    expect(wb.init).toMatchObject({ timeoutMs: 90_000, retries: 2, retryDelayMs: 4_000 });
    expect(maha.init).toMatchObject({ timeoutMs: 30_000, retries: 1, retryDelayMs: 2_000 });
  });

  it("never asks for longer than the run has left", async () => {
    state.handler = () => {
      throw new Error("x");
    };
    await collectGepnicTenders([KOLKATA], { deadlineMs: Date.now() + 20_000, log: () => {}, sink: createDryRunSink(), onlyHosts: ["wbtenders.gov.in"] });
    const t = state.requests[0].init.timeoutMs!;
    expect(t).toBeLessThanOrEqual(35_500);
    expect(t).toBeGreaterThanOrEqual(10_000);
  });

  it("one portal down: its run is FAILED and recorded, the other portal still delivers", async () => {
    state.handler = (url) => {
      if (url.startsWith("https://wbtenders.gov.in")) throw new Error("wbtenders.gov.in: timeout after 90000 ms");
      if (/FrontEndViewTender/.test(url)) return fixture("gepnic-tender-central-beml-mysore-2026_BEML_100437_2.html");
      if (/component=%24DirectLink/.test(url)) return fixture("gepnic-org-tenders-central-beml.html");
      return ORG_LIST(["BEML Limited"]);
    };
    const sink = createDryRunSink();
    const out = await collectGepnicTenders([KOLKATA, MYSURU], { deadlineMs: deadline(), log: () => {}, sink, onlyHosts: ["wbtenders.gov.in", "eprocurebel.co.in"] });
    expect(out.created).toBe(1);
    expect(out.failures.map((f) => f.district)).toContain("kolkata");
    expect(out.attempted).toBeGreaterThan(0); // a dead portal counts as attempted: the run is "error"/"partial", never "skipped"
    const wb = sink.report.runs.find((r) => r.code === "WBTENDERS")!;
    expect(portalRunStatus(wb)).toBe("FAILED");
    expect(portalRunStatus(sink.report.runs.find((r) => r.code === "BEL_NIC")!)).toBe("SUCCESS");
    expect(out.perPortal["wbtenders.gov.in"].failed).toBeGreaterThan(0);
  });
});

describe("a portal whose organisation list cannot be read", () => {
  it("counts its organisations as attempts, so failures never outnumber them", async () => {
    state.handler = () => "<html><body>Site under maintenance</body></html>";
    const out = await collectGepnicTenders([MYSURU, BENGALURU], {
      deadlineMs: deadline(),
      log: () => {},
      sink: createDryRunSink(),
      onlyHosts: ["eprocurebel.co.in"],
    });
    expect(out.failures.length).toBeGreaterThan(0);
    expect(out.attempted).toBe(out.failures.length);

    state.handler = () => {
      throw new Error("timeout");
    };
    const down = await collectGepnicTenders([MYSURU], { deadlineMs: deadline(), log: () => {}, sink: createDryRunSink() });
    expect(down.failures.length).toBeGreaterThan(0);
    expect(down.attempted).toBe(down.failures.length);
  });
});
