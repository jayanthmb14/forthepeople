/**
 * The chart library is bigger than the rest of a page. Only the late-loaded
 * drawings (src/components/district/drawings) and the admin screens use it.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const SRC = path.resolve(__dirname, "../src");
const users = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((f) => /\.tsx?$/.test(f) && /from "recharts"/.test(readFileSync(path.join(SRC, f), "utf8")))
  .filter((f) => !/(^|\/)admin\//.test(f));

describe("chart library", () => {
  it("is loaded by the late drawings only", () => {
    expect(users.sort()).toEqual(["components/district/drawings/PairBars.tsx", "components/district/drawings/TimeLines.tsx"]);
  });
  it("the drawings stay behind next/dynamic", () => {
    const index = readFileSync(path.join(SRC, "components/district/drawings/index.tsx"), "utf8");
    expect(index).not.toMatch(/^import .*(TimeLines|PairBars)/m);
    expect(index.match(/dynamic\(\(\) => import\(/g)).toHaveLength(2);
  });
});
