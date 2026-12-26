// The state page: every symbol has a name and a picture, every state has a
// full set of cards, and the figures are those of the data.
import { describe, expect, it } from "vitest";
import { toHolidays } from "@/app/[locale]/[state]/[district]/holidays/holidays";
import { budgetOf, checkedOn, holidaysOf, measure, surveyOf } from "@/components/state/facts";
import { SYMBOL_EMOJI, symbolKey } from "@/components/state/names";
import { INDIA_STATES } from "@/lib/constants/districts";
import { factDataset, factRows } from "@/lib/facts";
import en from "@/dictionaries/en/page_state-names.json";
import hi from "@/dictionaries/hi/page_state-names.json";
import kn from "@/dictionaries/kn/page_state-names.json";
import words from "@/dictionaries/en/page_state-facts.json";

const states = INDIA_STATES.map((s) => s.slug);

describe("state page", () => {
  it("has a picture and a name in three languages for every state symbol", () => {
    for (const r of factDataset("state-symbols").rows) {
      const key = symbolKey(String(r.value));
      expect(SYMBOL_EMOJI[key], String(r.value)).toBeTruthy();
      for (const names of [en, hi, kn]) expect((names.symbol as Record<string, string>)[key], String(r.value)).toBeTruthy();
    }
  });

  it("has figures for all 36 states and union territories", () => {
    expect(states).toHaveLength(36);
    for (const st of states) {
      expect(measure(`${surveyOf(st)}-births-in-hospital`, "births-in-hospital", st), st).not.toBeNull();
      expect(measure("unemployment-rate", "unemployment-rate-15plus", st), st).not.toBeNull();
      expect(measure("forest-cover-2023", "forest-cover-pct", st), st).not.toBeNull();
      expect(measure("school-dropout-secondary", "dropout-secondary", st), st).not.toBeNull();
      expect(toHolidays(holidaysOf(st).rows).length, st).toBeGreaterThan(10);
    }
    expect(surveyOf("manipur")).toBe("nfhs5");
    expect(surveyOf("karnataka")).toBe("nfhs6");
  });

  it("names every part of a budget, and never adds up to more than 100", () => {
    for (const st of new Set(factDataset("state-budget-2026-27").rows.filter((r) => r.level === "state").map((r) => r.slug))) {
      const b = budgetOf(st)!;
      expect(b.rest, st).toBeGreaterThan(0);
      for (const p of b.parts) expect(words.money.share, `${st} ${p.key}`).toHaveProperty(p.key);
    }
    expect(budgetOf("delhi")!.parts.every((p) => p.all === null)).toBe(true);
    expect(budgetOf("goa")).toBeNull();
  });

  it("knows the party of every leader the data names", () => {
    for (const r of factDataset("who-runs-the-state").rows) if (r.party) expect(words.people.party, r.party).toHaveProperty([r.party]);
    expect(factRows("who-runs-the-state", "state", "karnataka").length).toBe(2);
    expect(checkedOn("who-runs-the-state")).toBeInstanceOf(Date);
  });
});
