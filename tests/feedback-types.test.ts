/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// /feedback?type=… picks the kind of message (feedback-types.ts), and every
// kind has its name in all three languages.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { FEEDBACK_TYPES, feedbackType } from "@/app/[locale]/feedback/feedback-types";

describe("feedback kinds", () => {
  it("takes a known kind from the address and falls back otherwise", () => {
    expect(feedbackType("wrong_data")).toBe("wrong_data");
    expect(feedbackType("nonsense")).toBe("suggestion");
    expect(feedbackType(null)).toBe("suggestion");
  });

  it("names every kind in en, hi and kn", () => {
    for (const l of ["en", "hi", "kn"]) {
      const m = JSON.parse(readFileSync(path.join(__dirname, "..", "src", "dictionaries", l, "page_feedback.json"), "utf8"));
      for (const k of FEEDBACK_TYPES) expect(m[`type_${k}`], `${l}: ${k}`).toBeTruthy();
    }
  });
});
