/**
 * ForThePeople.in — self-hosted fonts.
 *
 * WHY THIS FILE EXISTS
 * Until September 2026 the fonts were loaded through `next/font/google`,
 * which downloads the font files from Google at BUILD time. On 26 Sep 2026
 * Vercel's build container could not complete that download and every
 * build failed with "next/font/google queries have exactly one entry",
 * even though the same commit built fine locally. Self-hosting removes the
 * build-time network dependency, stops shipping visitor IPs to Google,
 * and makes builds reproducible.
 *
 * The .woff2 files in src/fonts/ are the exact files Google Fonts serves
 * (variable fonts, one file per script subset). Licences: Plus Jakarta Sans,
 * JetBrains Mono, Bricolage Grotesque and the Noto family are all SIL Open
 * Font License 1.1 — redistribution in this repo is permitted.
 *
 * WHAT IS PRELOADED (measured 25 Dec 2026)
 * Preloaded fonts take the line before the scripts. With all of them
 * preloaded (532 KB) search and menu were dead for 5 seconds on a slow
 * phone. Only the text face and the title face may be preloaded; the rest
 * loads when a page draws it (tests/fonts.test.ts holds the limit).
 *
 * HOW TO USE
 * import { plusJakarta, jetBrains, ... } from "@/lib/fonts" in src/app/layout.tsx
 * and put the `.variable` class names on <html>, exactly as before. The CSS
 * variable names are unchanged, so globals.css needs no edits.
 */
import localFont from "next/font/local";

export const plusJakarta = localFont({
  variable: "--font-plus-jakarta",
  display: "swap",
  src: [
    { path: "../fonts/plus-jakarta-sans-latin.woff2", weight: "200 800", style: "normal" },
    { path: "../fonts/plus-jakarta-sans-latin-ext.woff2", weight: "200 800", style: "normal" },
  ],
  fallback: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

// Design v5 "Calm": Plus Jakarta Sans (above) is the face for everything —
// text, headings, numbers. Bricolage Grotesque is used for ONE thing only:
// the H1 of a page (`--ftp-font-h1`, `.ftp-h1`, `.ftp-page-title`). Variable
// weight 200–800 with optical sizing. Licence: SIL OFL 1.1.
export const bricolage = localFont({
  variable: "--font-bricolage",
  display: "swap",
  src: [
    { path: "../fonts/bricolage-grotesque-latin.woff2", weight: "200 800", style: "normal" },
  ],
  fallback: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
});

// JetBrains Mono: code-like text only (admin tools, IDs). Citizen-facing
// numbers use Plus Jakarta with tabular figures (`.ftp-num`).
export const jetBrains = localFont({
  variable: "--font-jetbrains",
  display: "swap",
  src: [
    { path: "../fonts/jetbrains-mono-latin.woff2", weight: "100 800", style: "normal" },
    { path: "../fonts/jetbrains-mono-latin-ext.woff2", weight: "100 800", style: "normal" },
  ],
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
  preload: false, // admin only
});

// Regional scripts: the letters of one script each; Latin always comes from
// Plus Jakarta Sans. None is preloaded. A family is used only by a page in
// that language (`.ftp-locale-root:lang(hi)` in globals.css); a local name
// on an English page (ಮಂಡ್ಯ) is drawn with the phone's own letters, so an
// English page does not download 90 to 120 KB for a few words.
export const notoKannada = localFont({
  variable: "--font-noto-kannada",
  display: "swap",
  src: [
    { path: "../fonts/noto-sans-kannada-kannada.woff2", weight: "100 900", style: "normal" },
  ],
  fallback: ["Noto Sans Kannada", "sans-serif"],
  preload: false,
});

export const notoDevanagari = localFont({
  variable: "--font-noto-devanagari",
  display: "swap",
  src: [
    { path: "../fonts/noto-sans-devanagari-devanagari.woff2", weight: "100 900", style: "normal" },
  ],
  fallback: ["Noto Sans Devanagari", "sans-serif"],
  preload: false,
});

export const notoTamil = localFont({
  variable: "--font-noto-tamil",
  display: "swap",
  src: [
    { path: "../fonts/noto-sans-tamil-tamil.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/noto-sans-tamil-latin.woff2", weight: "100 900", style: "normal" },
  ],
  fallback: ["Noto Sans Tamil", "sans-serif"],
  preload: false,
});

export const notoBengali = localFont({
  variable: "--font-noto-bengali",
  display: "swap",
  src: [
    { path: "../fonts/noto-sans-bengali-bengali.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/noto-sans-bengali-latin.woff2", weight: "100 900", style: "normal" },
  ],
  fallback: ["Noto Sans Bengali", "sans-serif"],
  preload: false,
});

export const notoTelugu = localFont({
  variable: "--font-noto-telugu",
  display: "swap",
  src: [
    { path: "../fonts/noto-sans-telugu-telugu.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/noto-sans-telugu-latin.woff2", weight: "100 900", style: "normal" },
  ],
  fallback: ["Noto Sans Telugu", "sans-serif"],
  preload: false,
});

/** All font variable classes, ready for the <html className>. */
export const fontVariableClasses = [
  plusJakarta.variable,
  bricolage.variable,
  jetBrains.variable,
  notoKannada.variable,
  notoDevanagari.variable,
  notoTamil.variable,
  notoBengali.variable,
  notoTelugu.variable,
].join(" ");
