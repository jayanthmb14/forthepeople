/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
import { topicApplies } from "@/lib/constants/state-config";
import { describe, expect, it } from "vitest";
import { districtTopics, rowTopics, topicHref } from "@/lib/topics";
import { FACT_TOPICS, SIDEBAR_MODULES } from "@/lib/constants/sidebar-modules";
import { DATASETS } from "@/lib/freshness";

const all = (status: "current" | "not_collected") => DATASETS.map((d) => ({ module: d.module, status }));

describe("districtTopics", () => {
  it("lists every topic once: either in its group or under 'Not collected yet'", () => {
    const data = all("current").map((d) => (d.module === "tenders" || d.module === "power" ? { ...d, status: "not_collected" as const } : d));
    const { groups, missing } = districtTopics(data);
    expect(missing.map((m) => m.slug)).toEqual(["tenders", "power"]);
    const shown = groups.flatMap((g) => g.topics.map((m) => m.slug));
    expect(shown).not.toContain("tenders");
    expect([...shown, ...missing.map((m) => m.slug)].sort()).toEqual(SIDEBAR_MODULES.map((m) => m.slug).sort());
  });

  it("drops topics with nothing to show, and never a guide, a map or a checked fact", () => {
    const { groups } = districtTopics(all("not_collected"));
    const shown = groups.flatMap((g) => g.topics.map((m) => m.slug));
    // Money keeps only the topics made from checked facts, which every district has.
    expect(groups.find((g) => g.key === "money")?.topics.every((m) => FACT_TOPICS.has(m.slug))).toBe(true);
    expect(shown).toEqual(expect.arrayContaining(["overview", "citizen-corner", "responsibility", "map", "data-sources"]));
  });

  it("shows everything until the facts have loaded", () => {
    expect(districtTopics([]).missing).toEqual([]);
  });
});

describe("rowTopics", () => {
  const listed = [{ slug: "water" }, { slug: "schools" }];
  it("adds the open topic when it has no data, once and last", () => {
    expect(rowTopics(listed, "power").map((m) => m.slug)).toEqual(["water", "schools", "power"]);
    expect(rowTopics(listed, "water")).toBe(listed);
  });
  it("adds nothing outside a topic or to an empty group", () => {
    expect(rowTopics(listed, null)).toBe(listed);
    expect(rowTopics([], "power")).toEqual([]);
  });
});

describe("topicHref", () => {
  it("points the overview at the district page", () => {
    expect(topicHref("/en/karnataka/mandya", "overview")).toBe("/en/karnataka/mandya");
    expect(topicHref("/en/karnataka/mandya", "water")).toBe("/en/karnataka/mandya/water");
  });
});

describe("topicApplies", () => {
  it("leaves village councils and rural tap water out of fully urban districts only", () => {
    for (const topic of ["gram-panchayat", "jjm"]) {
      expect(topicApplies(topic, "maharashtra", "mumbai")).toBe(false);
      expect(topicApplies(topic, "delhi", "new-delhi")).toBe(false);
      expect(topicApplies(topic, "karnataka", "mandya")).toBe(true);
    }
    expect(topicApplies("water", "maharashtra", "mumbai")).toBe(true);
  });
});
