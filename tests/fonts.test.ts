/**
 * Fonts a visitor must download before the scripts (src/lib/fonts.ts).
 * On a slow phone every preloaded font delays the moment the search and the
 * menu answer, so the budget is small and every listed file must exist.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const code = readFileSync(path.join(ROOT, "src/lib/fonts.ts"), "utf8");
const blocks = [...code.matchAll(/export const (\w+) = localFont\(\{([\s\S]*?)\n\}\);/g)].map(([, name, body]) => ({
  name,
  preload: !/preload: false/.test(body),
  files: [...body.matchAll(/\.\.\/fonts\/([\w-]+\.woff2)/g)].map((m) => m[1]),
}));
const kb = (file: string) => statSync(path.join(ROOT, "src/fonts", file)).size / 1024;

describe("fonts", () => {
  it("only the text face and the title face are preloaded, under 120 KB", () => {
    const early = blocks.filter((b) => b.preload);
    expect(early.map((b) => b.name).sort()).toEqual(["bricolage", "plusJakarta"]);
    expect(early.flatMap((b) => b.files).reduce((sum, f) => sum + kb(f), 0)).toBeLessThan(120);
  });

  it("every file listed exists and every file kept is used", () => {
    const listed = blocks.flatMap((b) => b.files);
    for (const f of listed) expect(existsSync(path.join(ROOT, "src/fonts", f)), f).toBe(true);
    const kept = readdirSync(path.join(ROOT, "src/fonts")).filter((f) => f.endsWith(".woff2"));
    expect(kept.sort()).toEqual([...new Set(listed)].sort());
  });
});
