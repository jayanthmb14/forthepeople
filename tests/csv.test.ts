/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The text of a CSV download (src/lib/csv.ts).
import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";

describe("toCsv", () => {
  it("writes the column names and one line per row", () => {
    expect(toCsv([{ crop: "Onion", price: 1800 }, { crop: "Paddy", price: null }])).toBe("crop,price\r\nOnion,1800\r\nPaddy,");
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(toCsv([{ a: "K R Pete, Mandya", b: 'the "old" road', c: "two\nlines" }])).toBe('a,b,c\r\n"K R Pete, Mandya","the ""old"" road","two\nlines"');
  });

  it("never lets a spreadsheet run text as a formula, and keeps signed numbers", () => {
    expect(toCsv([{ a: '=HYPERLINK("x")', b: "@SUM(1)", c: -4.5, d: "+2.4%", e: "- repair of road" }])).toBe(
      'a,b,c,d,e\r\n"\'=HYPERLINK(""x"")",\'@SUM(1),-4.5,+2.4%,\'- repair of road',
    );
  });

  it("has nothing to write without rows", () => {
    expect(toCsv([])).toBe("");
  });
});
