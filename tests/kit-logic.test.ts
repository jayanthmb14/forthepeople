import { describe, expect, it } from "vitest";
import React from "react";
import { Bar, BarChart, Line, LineChart, Pie, PieChart } from "recharts";
import { FIRST_ROWS, TEXT_ROWS_MAX, calmChart, firstRows, hasFigure, headerAge, readsAsText } from "@/components/district/kit-logic";
import { ageInDays } from "@/components/district/page-kit";
import { daysSince } from "@/components/district/calm-parts";

const list = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("firstRows (Show all N)", () => {
  it("shows a short list whole, without a button", () => {
    expect(firstRows([], false)).toEqual({ shown: [], folds: false });
    expect(firstRows(list(FIRST_ROWS), false).folds).toBe(false);
  });
  it("does not hide a single row behind a button", () => {
    const r = firstRows(list(FIRST_ROWS + 1), false);
    expect(r.folds).toBe(false);
    expect(r.shown).toHaveLength(FIRST_ROWS + 1);
  });
  it("shortens a long list until it is opened", () => {
    expect(firstRows(list(30), false)).toMatchObject({ folds: true, shown: list(FIRST_ROWS) });
    expect(firstRows(list(30), true).shown).toHaveLength(30);
    expect(firstRows(list(30), false, 8).shown).toHaveLength(8);
  });
});

describe("hasFigure", () => {
  it("treats blanks and dashes as no figure, and keeps a real zero", () => {
    for (const v of ["", " ", "—", "-", null, undefined]) expect(hasFigure(v), String(v)).toBe(false);
    for (const v of [0, "0", "12%", "₹3 Cr"]) expect(hasFigure(v), String(v)).toBe(true);
  });
});

describe("headerAge (one age in the header)", () => {
  it("lets the page speak when it set a limit", () => {
    expect(headerAge({ given: "2026-12-24", daysOld: 1, maxAgeDays: 1 })).toBe("fresh");
    expect(headerAge({ given: "2026-12-20", daysOld: 5, maxAgeDays: 1 })).toBe("old");
    expect(headerAge({ given: null, daysOld: null, maxAgeDays: 1 })).toBe("unknown");
  });
  it("leaves it to the freshness record otherwise", () => {
    expect(headerAge({ given: "2026-12-21", daysOld: 4 })).toBe("record");
    expect(headerAge({ given: undefined, daysOld: null, maxAgeDays: 1 })).toBe("record");
  });
});

describe("charts", () => {
  it("stops the entry animation and the keyboard stop of a chart, at any depth", () => {
    const bars = React.createElement(Bar, { dataKey: "v" });
    const tree = React.createElement("div", null, React.createElement(BarChart, { data: [] }, bars));
    const out = calmChart(tree) as React.ReactElement<{ children: React.ReactElement<Record<string, unknown>> }>;
    const chart = out.props.children;
    expect(chart.props.accessibilityLayer).toBe(false);
    expect((React.Children.toArray(chart.props.children as React.ReactNode)[0] as React.ReactElement<Record<string, unknown>>).props.isAnimationActive).toBe(false);
  });
  it("covers lines and pies and leaves other nodes alone", () => {
    for (const [chart, series] of [
      [React.createElement(LineChart, null, React.createElement(Line, { dataKey: "v" })), Line],
      [React.createElement(PieChart, null, React.createElement(Pie, { dataKey: "v" })), Pie],
    ] as const) {
      const out = calmChart(chart) as React.ReactElement<{ children: React.ReactNode }>;
      const child = React.Children.toArray(out.props.children)[0] as React.ReactElement<Record<string, unknown>>;
      expect(child.type).toBe(series);
      expect(child.props.isAnimationActive).toBe(false);
    }
    expect(calmChart("text")).toBe("text");
    expect(calmChart(null)).toBe(null);
  });
  it("gives a text version only while the table is short enough to listen to", () => {
    expect(readsAsText(0)).toBe(false);
    expect(readsAsText(TEXT_ROWS_MAX)).toBe(true);
    expect(readsAsText(TEXT_ROWS_MAX + 1)).toBe(false);
  });
});

describe("ages count calendar days in India", () => {
  const now = Date.parse("2026-12-25T00:30:00+05:30");
  it("calls yesterday evening one day old", () => {
    expect(ageInDays("2026-12-24T23:00:00+05:30", now)).toBe(1);
    expect(daysSince("2026-12-24T23:00:00+05:30", new Date(now))).toBe(1);
  });
  it("is quiet without a date or a clock", () => {
    expect(ageInDays(null, now)).toBe(0);
    expect(ageInDays("2026-12-24", 0)).toBe(0);
    expect(daysSince("not a date", new Date(now))).toBe(null);
  });
});
