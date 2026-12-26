/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Kannada and Hindi dates are written day first with full month names, and
 * times with the part of the day (src/i18n/format-date.ts).
 */
import { describe, expect, it } from "vitest";
import { clockText, dateFormatter, formatDate, formatTime } from "../src/i18n/format-date";

const KN = "kn-IN-u-nu-latn";
const HI = "hi-IN-u-nu-latn";
const EN = "en-IN-u-nu-latn";
const D = new Date("2026-09-27T10:00:00Z"); // 27 Sep 2026, 3:30 pm IST
const IST = { timeZone: "Asia/Kolkata" } as const;

describe("formatDate (Kannada)", () => {
  it("writes day, full month, year with spaces (not 'ಸೆಪ್ಟೆಂ 27,2026')", () => {
    expect(formatDate(D, KN, { ...IST, day: "numeric", month: "short", year: "numeric" })).toBe("27 ಸೆಪ್ಟೆಂಬರ್ 2026");
    expect(formatDate(D, KN, { ...IST, day: "numeric", month: "long", year: "numeric" })).toBe("27 ಸೆಪ್ಟೆಂಬರ್ 2026");
    expect(formatDate(D, KN, { ...IST, dateStyle: "medium" })).toBe("27 ಸೆಪ್ಟೆಂಬರ್ 2026");
  });

  it("uses the full month name without a year too ('ಆಗ' reads as 'then')", () => {
    expect(formatDate(new Date("2026-08-23T06:00:00Z"), KN, { ...IST, day: "numeric", month: "short" })).toBe("23 ಆಗಸ್ಟ್");
    expect(formatDate(D, KN, { ...IST, month: "short", year: "numeric" })).toBe("ಸೆಪ್ಟೆಂಬರ್ 2026");
  });

  it("keeps the weekday and the time", () => {
    expect(formatDate(D, KN, { ...IST, weekday: "long", day: "numeric", month: "long", year: "numeric" })).toBe("ಭಾನುವಾರ, 27 ಸೆಪ್ಟೆಂಬರ್ 2026");
    expect(formatDate(D, KN, { ...IST, day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })).toBe("27 ಸೆಪ್ಟೆಂಬರ್ 2026, ಮಧ್ಯಾಹ್ನ 3:30");
  });

  it("puts a comma and the part of the day before the time, in Kannada and Hindi", () => {
    const opts = { ...IST, day: "numeric", month: "long", hour: "numeric", minute: "2-digit" } as const;
    expect(formatDate(D, KN, opts)).toBe("27 ಸೆಪ್ಟೆಂಬರ್, ಮಧ್ಯಾಹ್ನ 3:30");
    expect(formatDate(D, HI, opts)).toBe("27 सितंबर, दोपहर 3:30 बजे");
  });

  it("formats trading days given as UTC dates", () => {
    expect(dateFormatter(KN, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date("2026-06-22T00:00:00Z"))).toBe("22 ಜೂನ್ 2026");
  });
});

describe("formatDate (Hindi)", () => {
  it("writes the full month name, day first (not '27 सित॰ 2026')", () => {
    expect(formatDate(D, HI, { ...IST, day: "numeric", month: "short", year: "numeric" })).toBe("27 सितंबर 2026");
    expect(formatDate(D, HI, { ...IST, month: "short", year: "numeric" })).toBe("सितंबर 2026");
    expect(formatDate(D, HI, { ...IST, weekday: "long", day: "numeric", month: "long" })).toMatch(/^रविवार, 27 सितंबर$/);
  });
});

describe("clockText and formatTime", () => {
  it("names the part of the day instead of AM and PM", () => {
    const kn = [[2, 52], [4, 0], [9, 15], [12, 0], [15, 30], [16, 0], [19, 59], [20, 0], [0, 5]].map(([h, m]) => clockText(h, m, KN));
    expect(kn).toEqual(["ರಾತ್ರಿ 2:52", "ಬೆಳಿಗ್ಗೆ 4:00", "ಬೆಳಿಗ್ಗೆ 9:15", "ಮಧ್ಯಾಹ್ನ 12:00", "ಮಧ್ಯಾಹ್ನ 3:30", "ಸಂಜೆ 4:00", "ಸಂಜೆ 7:59", "ರಾತ್ರಿ 8:00", "ರಾತ್ರಿ 12:05"]);
    expect(clockText(9, 15, HI)).toBe("सुबह 9:15 बजे");
    expect(clockText(0, 5, HI)).toBe("रात 12:05 बजे");
  });

  it("reads the time in the zone asked for", () => {
    expect(formatTime(D, KN, { ...IST, hour: "numeric", minute: "2-digit" })).toBe("ಮಧ್ಯಾಹ್ನ 3:30");
    expect(formatTime(D, HI, { timeZone: "UTC" })).toBe("सुबह 10:00 बजे");
  });

  it("leaves English to Intl", () => {
    const opts = { ...IST, hour: "numeric", minute: "2-digit" } as const;
    expect(formatTime(D, EN, opts)).toBe(D.toLocaleTimeString(EN, opts));
    expect(clockText(15, 30, EN)).toBe(D.toLocaleTimeString(EN, opts));
  });
});

describe("formatDate (English unchanged)", () => {
  it("matches toLocaleDateString", () => {
    for (const opts of [{ day: "numeric", month: "short", year: "numeric" }, { day: "numeric", month: "short" }, { dateStyle: "medium" }, {}] as Intl.DateTimeFormatOptions[]) {
      expect(formatDate(D, EN, { ...IST, ...opts })).toBe(D.toLocaleDateString(EN, { ...IST, ...opts }));
    }
  });

  it("fills in the default date fields like toLocaleDateString", () => {
    expect(formatDate(D, KN, IST)).toBe(D.toLocaleDateString(KN, IST));
    expect(formatDate(D, HI, IST)).toBe(D.toLocaleDateString(HI, IST));
  });
});
