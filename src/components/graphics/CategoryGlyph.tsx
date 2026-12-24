/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Glyph and CategoryGlyph: one line icon per category, in the colour of the
// text around it (design v6: no tiles, no fills, no colour per category).
// Decorative by default; pass `title` only when the icon stands alone.
// No hooks and no words of its own, so server components can use it.

import type React from "react";
import type { Hue } from "@/lib/design/hues";
import { glyphParts, type GlyphName } from "./glyph-data";
import { categoryGlyph, GLYPH_HUE, type GlyphDomain, type GlyphPick } from "./category-map";

/** Outline width in units of the 24 grid: about 1.5 px on screen at every size. */
export function glyphStroke(size: number): number {
  return Math.round(Math.min(2.2, Math.max(1, 36 / Math.max(1, size))) * 100) / 100;
}

/** The bare drawing (24 × 24 grid), as lines. */
export function Glyph({
  name,
  size = 24,
  title,
  className,
  style,
}: {
  name: GlyphName;
  size?: number;
  /** Accessible name; leave it out when the text beside the icon says it. */
  title?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      style={{ display: "block", flexShrink: 0, color: "var(--ftp-text-2)", ...style }}
      fill="none"
      stroke="currentColor"
      strokeWidth={glyphStroke(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {glyphParts(name).map(([tone, d], i) =>
        // Soft fills and white highlights only made sense in colour.
        tone === "f" || tone === "w" ? null : <path key={i} d={d} fill={tone === "i" || tone === "a" ? "currentColor" : undefined} stroke={tone === "i" || tone === "a" ? "none" : undefined} />,
      )}
    </svg>
  );
}

/**
 * The icon of a category: give it a `glyph`, a ready `pick`, or a
 * `category` text (+ `domain`). With `chip` the icon is about half of
 * `size`, as it was inside its old tile. `hue` is accepted, not drawn.
 */
export function CategoryGlyph({
  glyph,
  pick,
  category,
  domain,
  size = 24,
  chip = false,
  title,
  className,
  style,
}: {
  glyph?: GlyphName;
  hue?: Hue;
  pick?: GlyphPick;
  category?: string | null;
  domain?: GlyphDomain;
  size?: number;
  chip?: boolean;
  title?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const chosen: GlyphPick = pick ?? (glyph ? { glyph, hue: GLYPH_HUE[glyph] } : categoryGlyph(category, domain));
  return <Glyph name={chosen.glyph} size={chip ? Math.max(20, Math.round(size * 0.55)) : size} title={title} className={className} style={style} />;
}
