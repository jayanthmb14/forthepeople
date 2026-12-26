/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Which India figures are shown, and where (src/lib/india/topics.ts).
 */
import { readFileSync } from "node:fs";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import { sourceText } from "@/components/india/figure-text";
import { formatIndicatorText } from "@/components/india/format";
import { INDIA_MODULES, type IndiaModuleDef } from "@/lib/india/india-modules";
import { INDIA_SOURCES } from "@/lib/india/india-sources";
import { INDIA_SUPER_CATEGORIES } from "@/lib/india/india-super-categories";
import {
  figuresOf,
  groupByMonth,
  groupBySubGroup,
  listTopics,
  mixRest,
  monthKey,
  namedMonth,
  newestFigures,
  periodOf,
  shortSource,
  topicFigures,
  type Figure,
  type IndicatorRow,
} from "@/lib/india/topics";

function row(moduleSlug: string, metricKey: string, value: number | null, unit = "count", asOf = "2026-08-31T00:00:00.000Z"): IndicatorRow {
  return { moduleSlug, metricKey, metricLabel: metricKey, value, unit, asOf, source: "test", sourceUrl: "", quality: "published", previousValue: null, previousAsOf: null };
}
const topic = (slug: string, contentType: "data" | "editorial" = "data", subGroup?: string): IndiaModuleDef => ({
  slug, contentType, subGroup, category: "custom", superCategory: "x", title: slug, emoji: "📍", status: "live", displayOrder: 1, sources: [],
});

describe("figuresOf", () => {
  it("never returns an empty value, a report's own year, or a share whose state is not named", () => {
    const rows = [row("a", "police", null), row("a", "data_year", 2025, "year"), row("a", "top_producer_state_pct", 17.85, "percent"), row("a", "cases", 5.21, "crore")];
    expect(figuresOf(rows).map((r) => r.metricKey)).toEqual(["cases"]);
  });
});

describe("listTopics", () => {
  it("shows a topic with a figure and lists one without by name", () => {
    const { topics, empty } = listTopics([topic("a"), topic("b"), topic("c")], { a: [row("a", "m", 1)], b: [row("b", "m", null)] });
    expect(topics.map((t) => [t.module.slug, t.row?.value])).toEqual([["a", 1]]);
    expect(empty.map((m) => m.slug)).toEqual(["b", "c"]);
  });
  it("uses a fact once: not when it is already on the page, nor in two topics", () => {
    const rows = {
      people: [row("people", "population_total", 1463865525, "people"), row("people", "growth", 0.89, "percent")],
      parliament: [row("parliament", "lok_sabha_seats", 543, "seats")],
      loksabha: [row("loksabha", "seats_total", 543, "seats")],
    };
    const { topics } = listTopics([topic("parliament", "editorial"), topic("people"), topic("loksabha")], rows, [rows.people[0] as Figure]);
    expect(topics.map((t) => [t.module.slug, t.row?.metricKey ?? null])).toEqual([
      ["parliament", null], // the data topic keeps the figure
      ["people", "growth"],
      ["loksabha", "seats_total"],
    ]);
  });
  it("prefers a measure to a rank", () => {
    const { topics } = listTopics([topic("a")], { a: [row("a", "world_rank", 3, "rank"), row("a", "output", 10, "km")] });
    expect(topics[0].row?.metricKey).toBe("output");
  });
});

describe("topicFigures", () => {
  it("compares states on one crop only and leaves the odd one as a figure", () => {
    const t = topicFigures([
      row("a", "top_state_up_wheat_mt", 35.65, "million_tonnes"),
      row("a", "top_state_pb_wheat_mt", 17.99, "million_tonnes"),
      row("a", "top_state_wb_rice_mt", 16.02, "million_tonnes"),
      row("a", "top_state_mp_wheat_mt", 24.51, "million_tonnes"),
      row("a", "top_state_ap_rice_mt", null, "million_tonnes"),
    ]);
    expect(t.states?.crop).toBe("wheat");
    expect(t.states?.items.map((s) => s.stateSlug)).toEqual(["uttar-pradesh", "madhya-pradesh", "punjab"]);
    expect(t.figures.map((r) => r.metricKey)).toEqual(["top_state_wb_rice_mt"]);
  });
  it("does not draw a state list from one state", () => {
    const t = topicFigures([row("a", "top_state_mh_nh_km", null, "km"), row("a", "top_state_up_nh_km", 11672, "km")]);
    expect(t.states).toBeNull();
    expect(t.figures).toHaveLength(1);
  });
  it("puts the parts of a mix together and says what is left of 100", () => {
    const t = topicFigures([
      row("p", "installed_capacity_gw", 554.54, "gigawatts"),
      row("p", "coal_capacity_gw", 224.41, "gigawatts"),
      row("p", "mix_pct_coal", 40.47, "percent"),
      row("p", "mix_pct_renewables", 43.91, "percent"),
      row("p", "mix_pct_hydro", 9.39, "percent"),
      row("p", "mix_pct_nuclear", 1.58, "percent"),
    ]);
    expect(t.mix.map((m) => [m.part, m.size?.value ?? null])).toEqual([["renewables", null], ["coal", 224.41], ["hydro", null], ["nuclear", null]]);
    expect(mixRest(t.mix)).toBe(4.65);
    expect(t.figures.map((r) => r.metricKey)).toEqual(["installed_capacity_gw"]);
  });
});

describe("formatIndicatorText", () => {
  it("writes thousands of crore as crore", () => {
    const t = ((key: string) => key) as unknown as Parameters<typeof formatIndicatorText>[0];
    expect(formatIndicatorText(t, "en", 38.424, "thousand_cr")).toBe("₹38,424 units.crore");
  });

  const text = (locale: string, value: number, unit: string) => {
    const messages = JSON.parse(readFileSync(`src/dictionaries/${locale}/page_india.json`, "utf8"));
    const t = createTranslator({ locale, messages }) as unknown as Parameters<typeof formatIndicatorText>[0];
    return formatIndicatorText(t, locale, value, unit);
  };
  it("shows a source's millions in lakh and crore, with the same digits", () => {
    expect(text("en", 376.56, "million_tonnes")).toBe("3,765.6 lakh tonnes");
    expect(text("en", 3.29, "million_km2")).toBe("32.9 lakh km²");
    expect(text("en", 23.66, "billion_per_month")).toBe("2,366 crore a month");
    expect(text("hi", 968.8, "million")).toBe("96.88 करोड़");
    expect(text("en", 5.5, "millions_people")).toBe("55 lakh");
    expect(text("en", 39.36, "thousand")).toBe("39,360");
    expect(text("en", 1382, "million_kg")).toBe("138.2 crore kg");
  });
  it("puts the number where the language wants it", () => {
    expect(text("en", 24, "per_1000_births")).toBe("24 per 1,000 births");
    expect(text("kn", 24, "per_1000_births")).toBe("ಪ್ರತಿ 1,000 ಜನನಕ್ಕೆ 24");
    expect(text("hi", 445, "per_sq_km")).toBe("हर वर्ग किमी में 445");
  });
  it("writes a rank the way each language says it", () => {
    expect([text("en", 7, "rank"), text("kn", 7, "rank"), text("hi", 7, "rank"), text("hi", 6, "rank"), text("hi", 1, "rank")]).toEqual(["#7", "7ನೇ", "7वाँ", "छठा", "पहला"]);
  });
});

describe("sourceText", () => {
  it("names the publisher in the page language, or keeps its own name", () => {
    const messages = JSON.parse(readFileSync("src/dictionaries/hi/page_india.json", "utf8"));
    const t = createTranslator({ locale: "hi", messages }) as unknown as Parameters<typeof sourceText>[0];
    expect(sourceText(t, "Constitution Schedule 8")).toBe("संविधान की आठवीं अनुसूची");
    expect(sourceText(t, "GSTN · GST collections")).toBe("GSTN");
  });
});

describe("dates and sources", () => {
  it("reads the period a source names, in brackets first", () => {
    expect(periodOf("DA&FW · 3rd Advance Estimates 2025-26")).toBe("2025-26");
    expect(periodOf("Economic Survey 2025-26 Table 1.18 (2024-25 final)")).toBe("2024-25");
    expect(periodOf("MoD via PIB · Defence exports FY2025-26")).toBe("2025-26");
    expect(periodOf("World Bank WDI · Personal remittances received (BX.TRF.PWKR.CD.DT), 2025")).toBe("2025");
    expect(periodOf("MeitY via PIB (Rajya/Lok Sabha reply, 12 Aug 2026)")).toBeNull();
    expect(periodOf("CEA · Installed Capacity Report, 31 Aug 2026")).toBeNull();
  });
  it("reads the year of a yearly report, not the year it came out", () => {
    expect(periodOf("ORGI · SRS Statistical Report 2024")).toBe("2024");
    expect(periodOf("NTCA · Status of Tigers 2022 (All India Tiger Estimation, released 29 Jul 2023)")).toBe("2022");
    expect(periodOf("FSI · ISFR 2023 (released 21 Dec 2024) (change vs ISFR 2021)")).toBe("2023");
  });
  it("reads the month a figure is about when it came out later", () => {
    expect(namedMonth("MoSPI · CPI (base 2024=100), August 2026 (provisional)", "2026-09-13T18:30:00.000Z")).toBe("2026-08");
    expect(namedMonth("TRAI · Telecom Subscription Data, end of July 2026", "2026-08-27T18:30:00.000Z")).toBe("2026-07");
    expect(namedMonth("DPIIT via PIB (recognised startups as on 31 Mar 2026)", "2026-04-16T18:30:00.000Z")).toBe("2026-03");
    // The stored date already is that month, or the source compares two months.
    expect(namedMonth("GSTN · GST revenue report, August 2026 (provisional)", "2026-08-30T18:30:00.000Z")).toBeNull();
    expect(namedMonth("CEA · Installed Capacity Reports, Aug 2025 vs Aug 2026", "2026-08-30T18:30:00.000Z")).toBeNull();
    expect(namedMonth("Tea Board of India", "2026-05-01T00:00:00.000Z")).toBeNull();
  });
  it("shortens a source to who published it", () => {
    expect(shortSource("CEA · Installed Capacity Report, 31 Aug 2026")).toBe("CEA");
    expect(shortSource("World Bank WDI GB.XPD.RSDV.GD.ZS (UNESCO UIS), 2020")).toBe("World Bank WDI");
    expect(shortSource("DPIIT via PIB (recognised startups as on 31 Mar 2026)")).toBe("DPIIT");
  });
  it("reads months as Indian dates", () => {
    expect(monthKey("2026-08-31T18:30:00.000Z")).toBe("2026-09");
  });
});

describe("lists by month and by heading", () => {
  it("groups by month, newest first, and leaves out checked facts, goals, repeats and parts of a chart", () => {
    const rows = { a: [row("a", "x", 1, "count", "2026-05-01T00:00:00.000Z"), row("a", "states_count", 28, "count", "2026-09-26T18:30:00.000Z")], b: [row("b", "y", 2, "count", "2026-08-01T00:00:00.000Z"), row("b", "z", null), row("b", "same_as_y", 2, "count", "2026-08-01T00:00:00.000Z"), row("b", "re_target_gw_2030", 500), row("b", "mix_pct_coal", 40), row("b", "top_state_up_nh_km", 11672, "km")] };
    const newest = newestFigures(rows, 10);
    expect(newest.map((r) => r.metricKey)).toEqual(["y", "x"]);
    expect(groupByMonth(newest.map((r) => ({ month: monthKey(r.asOf) }))).map((g) => g.month)).toEqual(["2026-08", "2026-05"]);
  });
  it("gives a heading only to two or more topics", () => {
    const listed = [topic("a", "data", "HEALTH"), topic("b", "data", "TRADE"), topic("c", "data", "HEALTH")].map((module) => ({ module, row: null }));
    expect(groupBySubGroup(listed).map((g) => [g.subGroup, g.topics.length])).toEqual([["HEALTH", 2], [null, 1]]);
  });
});

describe("the registry and its words", () => {
  const read = (locale: string, name: string) => JSON.parse(readFileSync(`src/dictionaries/${locale}/page_${name}.json`, "utf8"));
  it("every topic belongs to a group and cites sources that exist", () => {
    const groups = new Set(INDIA_SUPER_CATEGORIES.map((g) => g.slug));
    for (const m of INDIA_MODULES) {
      expect(groups, m.slug).toContain(m.superCategory);
      for (const s of m.sources) expect(INDIA_SOURCES, `${m.slug} → ${s.sourceKey}`).toHaveProperty(s.sourceKey);
    }
  });
  it.each(["en", "hi", "kn"])("%s names every topic, group and small heading, and has no dash for a missing value", (locale) => {
    const d = read(locale, "india");
    for (const m of INDIA_MODULES) {
      expect(d.mod[m.slug], m.slug).toBeTruthy();
      if (m.subGroup) expect(d.subGroup[m.subGroup], m.subGroup).toBeTruthy();
    }
    for (const g of INDIA_SUPER_CATEGORIES) expect(d.group[g.slug], g.slug).toBeTruthy();
    for (const name of ["india", "india-module", "india-category", "india-updates"]) expect(JSON.stringify(read(locale, name)), name).not.toContain("—");
  });
});
