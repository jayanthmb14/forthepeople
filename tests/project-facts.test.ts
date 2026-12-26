/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { describe, expect, it } from "vitest";
import {
  budgetChange,
  plausibleBudgetRevision,
  politicalParty,
  realProjects,
  shownProgress,
  stageCounts,
  isLate,
  isNonProject,
  isRecordKeeping,
  lastUpdateAt,
  projectKind,
  projectName,
  projectPoints,
  projectStage,
} from "@/lib/civic/project-facts";

const NOW = new Date("2026-09-27T00:00:00Z").getTime();

describe("projectStage", () => {
  it("folds the many spellings into six stages", () => {
    expect(projectStage("In Progress")).toBe("building");
    expect(projectStage("UNDER_CONSTRUCTION")).toBe("building");
    expect(projectStage("ongoing")).toBe("building");
    expect(projectStage("DELAYED")).toBe("building");
    expect(projectStage("Partially Operational")).toBe("building");
    expect(projectStage("PROPOSED")).toBe("announced");
    expect(projectStage("Under Discussion")).toBe("announced");
    expect(projectStage("PLANNED_LAND_ACQUISITION")).toBe("announced");
    expect(projectStage("APPROVED_DPR_PENDING")).toBe("approved");
    expect(projectStage("TENDER_ISSUED")).toBe("approved");
    expect(projectStage("OPERATIONAL")).toBe("completed");
    expect(projectStage("Commissioned")).toBe("completed");
    expect(projectStage("Stalled")).toBe("stalled");
    expect(projectStage("Scrapped by HC Order")).toBe("cancelled");
    expect(projectStage("CANCELLATION")).toBe("cancelled");
    expect(projectStage(null)).toBe("announced");
  });
});

describe("projectKind", () => {
  it("folds category spellings into one closed list", () => {
    expect(projectKind("ROAD")).toBe("road");
    expect(projectKind("Roads & Highways")).toBe("road");
    expect(projectKind("Metro Rail")).toBe("metro");
    expect(projectKind("Railways")).toBe("rail");
    expect(projectKind("FLYOVER")).toBe("bridge");
    expect(projectKind("Water Supply")).toBe("water");
    expect(projectKind("Parks & Lakes")).toBe("parks");
    expect(projectKind("Waste Management")).toBe("sewage");
    expect(projectKind("Healthcare")).toBe("health");
    expect(projectKind("SMART_CITY")).toBe("city");
    expect(projectKind("Aviation")).toBe("airport");
  });
  it("uses the name when the category says nothing", () => {
    expect(projectKind("Mega Project", "Regional Ring Road (RRR) — 340 km")).toBe("road");
    expect(projectKind("OTHER", "PM MITRA Textile Parks")).toBe("industry");
    expect(projectKind("Environment", "Ghazipur Landfill Remediation")).toBe("sewage");
    expect(projectKind("Other", "Supercomputer")).toBe("city");
    expect(projectKind("Other", "Bharat Mandapam (IECC, Pragati Maidan Redevelopment)")).toBe("city");
    expect(projectKind("Other", "Something else")).toBe("other");
  });
});

describe("projectKind, rows filed under the wrong category", () => {
  it("shows oxygen parks as parks, not a hospital", () => {
    expect(projectKind("HOSPITAL", "18 Namo Oxygen Parks")).toBe("parks");
    expect(projectKind("HOSPITAL", "TIMS Hospitals")).toBe("health");
  });
});

describe("isNonProject", () => {
  it("hides renamings and maintenance blocks only", () => {
    expect(isNonProject({ name: "Hyderabad Donald Trump Avenue Renaming" })).toBe(true);
    expect(isNonProject({ name: "Mumbai Local Trains Western Railway Maintenance Block" })).toBe(true);
    expect(isNonProject({ name: "Hyderabad Road Maintenance Plan" })).toBe(false);
    expect(isNonProject({ name: "Mandya-Mysuru Highway Widening" })).toBe(false);
  });
});

describe("projectName", () => {
  it("turns a headline into a name and leaves names alone", () => {
    expect(projectName("Mandya railway station to be upgraded; additional railway station planned for Maddur")).toBe("Mandya railway station upgrade");
    expect(projectName("Mysuru Flyovers (Metropole Circle–Hinkal; Railway Station–Nanjangud Road)")).toBe("Mysuru Flyovers (Metropole Circle–Hinkal; Railway Station–Nanjangud Road)");
    expect(projectName("Kolkata ring road")).toBe("Kolkata ring road");
  });
});

describe("isRecordKeeping", () => {
  it("tells our own bookkeeping from news", () => {
    expect(isRecordKeeping({ updateType: "SEED", newsUrl: "https://example.org/a", headline: "Initial record for Rice Museum" })).toBe(true);
    expect(isRecordKeeping({ updateType: "MANUAL_RESEARCH", newsUrl: "manual-research", headline: "Manual research filled 7 missing fields" })).toBe(true);
    expect(isRecordKeeping({ updateType: "TENDER", newsUrl: "https://example.org/b", headline: "Bids have been invited" })).toBe(false);
  });
});

describe("projectPoints", () => {
  it("flags a passed deadline and old news", () => {
    const pts = projectPoints(
      {
        name: "Metro Line",
        status: "UNDER_CONSTRUCTION",
        expectedEnd: "2026-03-01",
        originalBudget: 100,
        revisedBudget: 140,
        lastNewsAt: "2026-05-01",
        progressPct: 40,
        sourceUrls: ["https://a.example/1", "https://b.example/2"],
      },
      [],
      NOW,
    );
    expect(pts).toEqual([
      { kind: "deadlinePassed", months: 7 },
      { kind: "noNews", days: 149 },
    ]);
  });
  it("never calls a finished project late, and says when there is no source", () => {
    const pts = projectPoints({ name: "Old bridge", status: "Completed", expectedEnd: "2020-01-01" }, [], NOW);
    expect(pts).toEqual([{ kind: "noSource" }]);
    expect(isLate({ name: "Old bridge", status: "Completed", expectedEnd: "2020-01-01" }, NOW)).toBe(false);
  });
  it("notes a copied description", () => {
    const a = { id: "a", name: "Hosur Road Elevated Corridor", status: "In Progress", description: "Multi-level flyover at Silk Board junction connecting Hosur Road to ORR and Bannerghatta Road." };
    const b = { id: "b", name: "Outer Ring Road Improvements", status: "PROPOSED", description: a.description };
    const pts = projectPoints(a, [a, b], NOW);
    expect(pts).toContainEqual({ kind: "sameDescription", name: "Outer Ring Road Improvements" });
  });
  it("works the budget change out from the two budgets, never the stored costOverrunPct", () => {
    // Namma Metro Phase 2A/2B (Sept 2026 audit): same budget on every field, stale +297.85%.
    expect(budgetChange({ name: "x", costOverrunPct: 297.85, originalBudget: 147881010000, revisedBudget: 147881010000 })?.pct ?? null).toBe(0);
    expect(budgetChange({ name: "x", originalBudget: 100, revisedBudget: 150 })?.pct ?? null).toBe(50);
    expect(budgetChange({ name: "x", costOverrunPct: 12.5 })?.pct ?? null).toBeNull();
    expect(budgetChange({ name: "x" })?.pct ?? null).toBeNull();
    expect(budgetChange({ name: "x", originalBudget: 350, revisedBudget: 385.95 })?.amount).toBeCloseTo(35.95);
  });
  it("takes the newest of news, our check and tracked updates as the last update", () => {
    const t = lastUpdateAt({ name: "x", lastNewsAt: "2026-01-01", lastVerifiedAt: "2026-04-01", updates: [{ date: "2026-02-01" }] });
    expect(t).toBe(new Date("2026-04-01").getTime());
  });
});

describe("ownSourceLinks", () => {
  it("reads both shapes of sourceUrls", async () => {
    const { ownSourceLinks, sourceCount } = await import("@/lib/civic/project-facts");
    expect(ownSourceLinks({ sourceUrls: ["https://a.in/1", "not a url"] })).toEqual([{ url: "https://a.in/1", name: null }]);
    const obj = { primary: { url: "https://b.in/x", publication: "Paper B" }, secondary: { url: "https://c.in/y", publication: "Paper C" }, disclaimer: "text", subJudice: false };
    expect(ownSourceLinks({ sourceUrls: obj }).map((l) => l.name)).toEqual(["Paper B", "Paper C"]);
    expect(sourceCount({ name: "x", sourceUrls: obj, updates: [{ newsUrl: "https://b.in/x" }] })).toBe(2);
    expect(ownSourceLinks({ sourceUrls: null })).toEqual([]);
  });
});

describe("shownProgress", () => {
  it("shows a finished project as 100% whatever the row says", () => {
    expect(shownProgress({ status: "COMPLETED", progressPct: 70 })).toBeNull();
    expect(shownProgress({ status: "Announced", progressPct: 0 })).toBeNull();
    expect(shownProgress({ status: "UNDER_CONSTRUCTION", progressPct: 0 })).toBeNull();
    expect(shownProgress({ status: "CANCELLED", progressPct: 40 })).toBeNull();
    expect(shownProgress({ status: "UNDER_CONSTRUCTION", progressPct: 22 })).toBe(22);
    expect(shownProgress({ status: "UNDER_CONSTRUCTION", progressPct: null })).toBeNull();
  });
});

describe("politicalParty", () => {
  it("keeps real parties and drops agencies, lenders and companies", () => {
    expect(politicalParty("BJP")).toBe("BJP");
    expect(politicalParty("Indian National Congress")).toBe("Indian National Congress");
    expect(politicalParty("tmc")).toBe("tmc");
    expect(politicalParty("Independent")).toBe("Independent");
    for (const bad of ["JICA", "Japan International Cooperation Agency", "Jindal Steel", "Telangana government", "JSW Infra", "N/A", "", null, undefined]) {
      expect(politicalParty(bad)).toBeNull();
    }
  });
});

describe("plausibleBudgetRevision", () => {
  it("accepts real revisions and refuses 10x slips", () => {
    expect(plausibleBudgetRevision(141320000000, 205000000000)).toBe(true); // Hyderabad Metro 14,132 → 20,500 cr
    expect(plausibleBudgetRevision(147881010000, 1255000000000)).toBe(false); // 10x slip
    expect(plausibleBudgetRevision(3680000000, 36800000000)).toBe(false);
    expect(plausibleBudgetRevision(100, 40)).toBe(false);
    expect(plausibleBudgetRevision(null, 100)).toBe(false);
  });
});

describe("realProjects (local rows, Dec 2026 audit)", () => {
  const visit = {
    name: "Mandya road facelift",
    status: "APPROVED",
    description: "The project involves resurfacing and improving the main road in Mandya district to accommodate the upcoming visit of former U.S. President Barack Obama.",
  };

  it("leaves out tidying up for a visitor and renamings", () => {
    expect(realProjects([visit, { name: "Rice Museum" }, { name: "Hyderabad Donald Trump Avenue Renaming" }]).map((p) => p.name)).toEqual(["Rice Museum"]);
  });

  it("shows a project stored under two names once, with the fuller row and the newest news date", () => {
    const rows = [
      { name: "Chennai Metro Rail Phase II", status: "UNDER_CONSTRUCTION", lastNewsAt: "2026-10-01" },
      { name: "Chennai Metro Phase 2 (3 corridors)", status: "UNDER_CONSTRUCTION", budget: 632460000000, progressPct: 54, description: "Three corridors." },
      { name: "Chennai Metro Phase 1 Extension", status: "COMPLETED" },
    ];
    const out = realProjects(rows);
    expect(out.map((p) => p.name)).toEqual(["Chennai Metro Phase 2 (3 corridors)", "Chennai Metro Phase 1 Extension"]);
    expect(out[0].lastNewsAt).toBe("2026-10-01");
  });

  it("keeps lines and phases that only look alike", () => {
    const names = [
      "Namma Metro Phase 2 (75 km: Purple/Green extensions, Yellow and Pink lines)",
      "Namma Metro Phase 2A & 2B — Blue Line (Central Silk Board–KR Puram–KIA Airport)",
      "Namma Metro Phase 3A — Red Line (Sarjapur–Hebbal)",
      "Kolkata Metro Orange Line (New Garia-Airport)",
      "Kolkata Metro Yellow Line (Noapara-Barasat)",
      "Mumbai Metro Line 2A (Yellow Line)",
      "Mumbai Metro Line 4 (Green Line)",
    ];
    expect(realProjects(names.map((name) => ({ name }))).length).toBe(names.length);
  });

  it("counts every project in one stage", () => {
    const c = stageCounts([{ status: "COMPLETED" }, { status: "APPROVED" }, { status: "Announced" }, { status: "DELAYED" }, { status: "STALLED" }, { status: "CANCELLED" }]);
    expect(c).toEqual({ building: 1, stalled: 1, planned: 2, completed: 1, cancelled: 1 });
  });
});
