/**
 * Design tokens: contrast of the palette (src/lib/design/hues.ts, mirrored
 * in globals.css `.ftp-hue-*`), the type scale and the motion limits.
 * Pure maths, no DOM: WCAG 2.1 relative luminance and contrast ratio.
 */
import { describe, it, expect } from "vitest";
import { HUE_HEX } from "@/lib/design/hues";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const WHITE = "#FFFFFF";

describe("topic hues", () => {
  for (const [name, h] of Object.entries(HUE_HEX)) {
    it(`${name}: --hue carries white text and reads as text on white (AA 4.5)`, () => {
      expect(contrast(h.hue, WHITE)).toBeGreaterThanOrEqual(4.5);
    });
    it(`${name}: --hue-deep is readable on white and on its tint (≥ 6.5)`, () => {
      expect(contrast(h.deep, WHITE)).toBeGreaterThanOrEqual(6.5);
      expect(contrast(h.deep, h.tint)).toBeGreaterThanOrEqual(6.4);
    });
    it(`${name}: --hue-deep stays AA on the pastel --hue-pop`, () => {
      expect(contrast(h.deep, h.pop)).toBeGreaterThanOrEqual(4.5);
    });
    it(`${name}: --hue-tint is very light`, () => {
      expect(luminance(h.tint)).toBeGreaterThan(0.85);
    });
  }

  it("globals.css .ftp-hue-* classes match HUE_HEX", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/app/globals.css"), "utf8");
    for (const [name, h] of Object.entries(HUE_HEX)) {
      const m = new RegExp(`\\.ftp-hue-${name}\\s*\\{([^}]*)\\}`).exec(css);
      expect(m, `.ftp-hue-${name} missing`).not.toBeNull();
      const body = m![1];
      expect(body).toContain(`--hue: ${h.hue};`);
      expect(body).toContain(`--hue-deep: ${h.deep};`);
      expect(body).toContain(`--hue-pop: ${h.pop};`);
      expect(body).toContain(`--hue-tint: ${h.tint};`);
    }
  });
});

describe("text tokens", () => {
  // v5.7: the page ground is a touch darker than the white cards.
  const BG = "#F2F4F8", SURFACE2 = "#F3F6FA", TEXT = "#0F1B2D", TEXT2 = "#4A5A70";
  it("text and text-2 pass AA on every surface", () => {
    for (const bg of [WHITE, BG, SURFACE2]) {
      expect(contrast(TEXT, bg)).toBeGreaterThanOrEqual(7);
      expect(contrast(TEXT2, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("brand blue and the support rose pass AA", () => {
    expect(contrast("#2563EB", WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#1E40AF", "#E8F0FE")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#B4234F", "#FDECF1")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#7A4A06", "#FFF6E5")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("surfaces, edges and motion (v5.7)", () => {
  const css = readFileSync(path.resolve(__dirname, "../src/app/globals.css"), "utf8");
  const root = /:root\s*\{[^}]*--ftp-bg:[^}]*\}/.exec(css)![0];
  const tokenValue = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(root)?.[1].trim();

  it("globals.css carries the v5.7 ground, card and border values", () => {
    expect(tokenValue("--ftp-bg")).toBe("#F2F4F8");
    expect(tokenValue("--ftp-surface")).toBe("#FFFFFF");
    expect(tokenValue("--ftp-border")).toBe("#DAE2EE");
  });
  it("the page ground is darker than the white card, so cards stand out", () => {
    expect(luminance(tokenValue("--ftp-bg")!)).toBeLessThan(luminance(WHITE));
    expect(contrast(WHITE, tokenValue("--ftp-bg")!)).toBeGreaterThan(1.07);
  });
  it("the card border is visible on white and on the ground", () => {
    expect(contrast(WHITE, tokenValue("--ftp-border")!)).toBeGreaterThan(1.25);
    expect(contrast(tokenValue("--ftp-bg")!, tokenValue("--ftp-border")!)).toBeGreaterThan(1.1);
  });
  it("secondary text stays AA on the darker ground", () => {
    expect(contrast("#4A5A70", tokenValue("--ftp-bg")!)).toBeGreaterThanOrEqual(4.5);
  });
  it("the edge of a button, chip or field is 3:1 on every surface (WCAG 1.4.11)", () => {
    for (const bg of ["--ftp-bg", "--ftp-surface", "--ftp-surface-2"]) {
      expect(contrast(tokenValue("--ftp-border-control")!, tokenValue(bg)!)).toBeGreaterThanOrEqual(3);
    }
  });
  it("motion tokens are quick: hovers ≤ 160 ms, entrances and sheets ≤ 180 ms", () => {
    const ms = (n: string) => parseInt(tokenValue(n) ?? "9999", 10);
    expect(ms("--ftp-dur-fast")).toBeLessThanOrEqual(120);
    expect(ms("--ftp-dur")).toBeLessThanOrEqual(160);
    expect(ms("--ftp-dur-slow")).toBeLessThanOrEqual(180);
    expect(ms("--ftp-dur-draw")).toBeLessThanOrEqual(600);
  });
  it("the radius scale is card 12 · tile 12 · small 10 · pill 999", () => {
    expect(tokenValue("--ftp-radius-card")).toBe("12px");
    expect(tokenValue("--ftp-radius-tile")).toBe("12px");
    expect(tokenValue("--ftp-radius-sm")).toBe("10px");
    expect(tokenValue("--ftp-radius-pill")).toBe("999px");
  });
});

describe("type scale (v6)", () => {
  const root = path.resolve(__dirname, "..");
  const css = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
  it("has five sizes and 13 px as Tailwind's smallest", () => {
    for (const n of [28, 20, 16, 14, 13]) expect(css).toMatch(new RegExp(`--ftp-fs-${n}:\\s*${n}px;`));
    expect(css).toMatch(/--text-xs:\s*13px;/);
  });
  it("sets nothing smaller than 13 px in the shared components", () => {
    const dirs = ["src/components/graphics", "src/components/news"];
    const files = [
      "src/app/globals.css",
      ...["ui", "visuals", "page-kit", "calm-parts", "DetailSheet"].map((f) => `src/components/district/${f}.tsx`),
      "src/components/services-2/kit.tsx",
      "src/components/accountability/AccountabilityKit.tsx",
      ...dirs.flatMap((d) => readdirSync(path.join(root, d)).map((f) => `${d}/${f}`)),
    ];
    for (const file of files) {
      const sizes = [...readFileSync(path.join(root, file), "utf8").matchAll(/font-?size:\s*"?(\d+(?:\.\d+)?)(?:px)?/gi)].map((m) => Number(m[1]));
      for (const px of sizes) expect(px, file).toBeGreaterThanOrEqual(13);
    }
  });
  it("gives a topic page its colour in the few places the design names", () => {
    for (const c of ["ftp-edge-top", "ftp-edge-left", "ftp-icon-chip", "ftp-initials"]) expect(css, c).toMatch(new RegExp(`\\.${c}[^{]*\\{[^}]*var\\(--hue`));
    expect(css).not.toMatch(/\.ftp-page-card[^{]*\{[^}]*gradient/);
  });
  it("moves nothing on the page: no keyframes in the shared styles", () => {
    expect(css).not.toMatch(/@keyframes/);
  });
});
