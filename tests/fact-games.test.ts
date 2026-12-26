/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Pages that turn checked facts into cards, a scorecard and a quiz: every
 * name has its words in three languages and no figure is made up.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { factDataset } from "@/lib/facts";
import { localityKey, MONUMENTS_ID, PLACE_KEYS } from "@/lib/facts/monuments";

const words = (locale: string, page: string) => JSON.parse(readFileSync(path.join(__dirname, "..", "src", "dictionaries", locale, `${page}.json`), "utf8"));

describe("old places", () => {
  const rows = factDataset(MONUMENTS_ID).rows.filter((r) => r.metric === "monument-name");
  it.each(["en", "hi", "kn"])("have a name and a locality in %s", (locale) => {
    const { names, localities } = words(locale, "page_places");
    for (const r of rows) {
      const key = PLACE_KEYS[String(r.value)]?.[0];
      expect(key, String(r.value)).toBeTruthy();
      expect(names[key], key).toBeTruthy();
      expect(localities[localityKey(r.locality ?? "")], r.locality).toBeTruthy();
    }
  });
});
