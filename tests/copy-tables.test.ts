/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Which tables reach the machine that builds the public pages: a new table or
// a renamed private column must be decided on, not copied by default.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LEAVE_OUT, ONLY, PRIVATE, PUBLIC, tablesToCopy } from "../scripts/static-site/copy-tables.mjs";

const schema = readFileSync(path.resolve(__dirname, "../prisma/schema.prisma"), "utf8");
const models = new Map([...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)].map((m) => [m[1], m[2]]));

describe("copy-tables", () => {
  it("puts every table of the schema in exactly one list", () => {
    expect([...PUBLIC, ...PRIVATE].sort()).toEqual([...models.keys()].sort());
    expect([...PUBLIC].filter((t) => PRIVATE.has(t))).toEqual([]);
  });

  it("copies public tables only and stops at an unknown one", () => {
    expect(tablesToCopy(["District", "Feedback", "AdminAuth", "_prisma_migrations"])).toEqual(["District"]);
    expect(() => tablesToCopy(["District", "NewSecrets"])).toThrow(/NewSecrets/);
  });

  it("leaves out columns that exist and may be empty", () => {
    for (const [table, columns] of Object.entries(LEAVE_OUT)) {
      for (const c of columns) {
        const line = models.get(table)?.match(new RegExp(`^\\s+${c}\\s+(\\S+)(.*)$`, "m"));
        expect(line, `${table}.${c}`).toBeTruthy();
        expect(line![1].endsWith("?") || line![2].includes("@default"), `${table}.${c} is required`).toBe(true);
      }
    }
    expect(Object.keys(ONLY).every((t) => PUBLIC.has(t))).toBe(true);
  });

  it("copies no person's address, contact or fingerprint", () => {
    // Official contacts (offices, police, elected people) are public records.
    const OFFICIAL = ["Leader", "PoliceStation", "GovOffice", "SugarFactory", "TenderAuthority"];
    const found = [...PUBLIC].filter((t) => !OFFICIAL.includes(t)).flatMap((t) =>
      [...models.get(t)!.matchAll(/^\s+(\w+)\s+\S+/gm)].map((m) => m[1])
        .filter((c) => /^(email|phone|ip|.*ipHash|password.*|.*secret|submittedBy|updatedBy)$/i.test(c) && !(LEAVE_OUT as Record<string, string[]>)[t]?.includes(c))
        .map((c) => `${t}.${c}`));
    expect(found).toEqual([]);
  });
});
