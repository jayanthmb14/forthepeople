/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The "Holidays 2027" page: every line of every government list has a name in
 * the three languages, weekdays are right, free days in a row are found, and
 * the calendar file is one that phones open.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { factDataset, factRows } from "@/lib/facts";
import { daysBetween, followsMoon, longWeekends, NAME_KEYS, todayInIndia, toHolidays, toIcs, weekday } from "@/app/[locale]/[state]/[district]/holidays/holidays";

const ID = "public-holidays-2027";
const list = (state: string) => toHolidays(factRows(ID, state === "india" ? "india" : "state", state, "holiday"));
const spans = (state: string) => longWeekends(list(state)).map((x) => `${x.days[0].date.slice(5)} ${x.days.length}`);
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

describe("the lists", () => {
  it("have a name for every line, in three languages and no more", () => {
    for (const lang of ["en", "hi", "kn"]) {
      const { name } = JSON.parse(readFileSync(`src/dictionaries/${lang}/page_holidays.json`, "utf8"));
      expect(Object.keys(name).sort(), lang).toEqual([...NAME_KEYS].sort());
    }
  });
  it("print the weekday that the date really has", () => {
    for (const r of factDataset(ID).rows) expect(WEEKDAYS[weekday(String(r.value))], `${r.slug} ${r.label}`).toBe(r.weekday);
  });
  it("count two festivals on one day as one day", () => {
    expect(list("delhi")).toHaveLength(17);
    expect(list("delhi").find((h) => h.date === "2027-08-15")).toEqual({ date: "2027-08-15", names: ["independence", "milad"], moon: true });
    expect(list("tamil-nadu").find((h) => h.date === "2027-04-14")?.names).toEqual(["tamil-new-year", "ambedkar"]);
  });
  it("leave out days of districts that are not here", () => {
    expect(list("west-bengal").some((h) => h.date === "2027-07-13" || h.date === "2027-02-20")).toBe(false);
  });
  it("stop on a line without a name", () => {
    expect(() => toHolidays([{ label: "Some new day", value: "2027-02-02" }])).toThrow();
  });
});

describe("free days in a row", () => {
  it("are three or more, and only where a weekday is a holiday", () => {
    expect(spans("karnataka")).toEqual(["01-15 3", "03-26 3", "05-15 3", "10-15 3", "10-30 3"]);
    expect(spans("west-bengal")).toContain("10-05 7");
    expect(spans("india")).toEqual(["03-26 3", "04-17 3", "05-15 3", "10-29 3"]);
  });
});

describe("the moon", () => {
  it("is tied to the festival, not to the day it shares", () => {
    expect(["independence", "milad", "id-fitr", "diwali"].map(followsMoon)).toEqual([false, true, true, false]);
    expect(longWeekends(list("karnataka")).map((x) => x.moon)).toEqual([false, false, true, false, false]);
  });
});

describe("the clock", () => {
  it("follows India", () => {
    expect(todayInIndia(Date.parse("2026-12-31T18:29:00Z"))).toBe("2026-12-31");
    expect(todayInIndia(Date.parse("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
    expect(daysBetween("2026-12-26", "2027-01-15")).toBe(20);
  });
});

describe("the calendar file", () => {
  const file = toIcs({ title: "Holidays, 2027", id: "karnataka", days: [{ date: "2027-12-31", name: "ಈದ್-ಉಲ್-ಫಿತ್ರ್ (ರಂಜಾನ್), ಈದ್-ಉಲ್-ಫಿತ್ರ್; ರಂಜಾನ್", note: "a\nb" }], made: new Date("2026-12-26T10:00:00Z") });
  it("has whole days that end on the next one", () => {
    expect(file).toContain("DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101");
    expect(file).toContain("DTSTAMP:20261226T100000Z");
    expect(file).toContain("X-WR-CALNAME:Holidays\\, 2027");
    expect(file).toContain("DESCRIPTION:a\\nb");
  });
  it("has no line over 75 bytes, and folded text reads the same", () => {
    for (const l of file.split("\r\n")) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
    expect(file.replaceAll("\r\n ", "")).toContain("SUMMARY:ಈದ್-ಉಲ್-ಫಿತ್ರ್ (ರಂಜಾನ್)\\, ಈದ್-ಉಲ್-ಫಿತ್ರ್\\; ರಂಜಾನ್");
  });
});
