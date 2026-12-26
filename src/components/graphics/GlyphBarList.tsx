/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// GlyphBarList: "how many of each kind" as a ranked list for a ChartCard.
// Each row has its picture (when it has one), its name, its number and a bar
// for its share of the biggest row. Real text, so it needs no picture name.

import type React from "react";
import { CategoryGlyph } from "./CategoryGlyph";
import type { GlyphPick } from "./category-map";

export interface GlyphBarRow {
  key: string;
  label: React.ReactNode;
  /** lang of the label when it is not in the page language (a name as published). */
  labelLang?: string;
  sub?: React.ReactNode;
  value: number;
  /** The value as shown ("4,500", "₹120 Cr"). */
  display: string;
  /** The category's picture; its colour is also the colour of the bar. */
  pick?: GlyphPick;
}

export function GlyphBarList({
  rows,
  max,
  colour = "page",
  dense = false,
  outOf,
  ariaLabel,
}: {
  rows: GlyphBarRow[];
  /** Show only the first N rows. */
  max?: number;
  /** "row": each bar in the colour of its picture. "page" (default): all in the topic colour. */
  colour?: "row" | "page";
  /** Less space between the rows, for long lists. */
  dense?: boolean;
  /** What a full bar stands for (100 for shares of a whole). Default: the biggest row. */
  outOf?: number;
  ariaLabel?: string;
}) {
  const list = typeof max === "number" ? rows.slice(0, max) : rows;
  const top = outOf ?? Math.max(0, ...list.map((r) => r.value));
  if (list.length === 0 || top <= 0) return null;
  return (
    <ol aria-label={ariaLabel} style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: dense ? 10 : 14 }}>
      {list.map((r) => (
        <li key={r.key} className={colour === "row" && r.pick ? `ftp-hue-${r.pick.hue}` : undefined} style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          {r.pick && <CategoryGlyph pick={r.pick} size={dense ? 32 : 36} chip />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="ftp-body" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
              <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                <span lang={r.labelLang}>{r.label}</span>
                {r.sub && <span style={{ color: "var(--ftp-text-2)" }}> · {r.sub}</span>}
              </span>
              <span className="ftp-num" style={{ whiteSpace: "nowrap", color: "var(--hue-deep)" }}>{r.display}</span>
            </div>
            <div aria-hidden style={{ height: 8, marginTop: 4, borderRadius: 4, background: "var(--ftp-surface-2)", overflow: "hidden" }}>
              <div style={{ width: r.value > 0 ? `${Math.max(1, (r.value / top) * 100)}%` : 0, height: "100%", borderRadius: 4, background: "var(--hue)" }} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
