/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// GlyphChips: the kit's filter chips for lists whose items also carry a
// category picture (`pick`), drawn before the word.
"use client";

import { Chips, type ChipItem } from "@/components/district/ui";
import { CategoryGlyph } from "./CategoryGlyph";
import type { GlyphPick } from "./category-map";

export interface GlyphChipItem extends ChipItem {
  pick?: GlyphPick;
}

export function GlyphChips({ items, ...props }: {
  items: GlyphChipItem[];
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of the group (default: the kit's "Filter"). */
  label?: string;
}) {
  return <Chips {...props} items={items.map((i) => ({ ...i, media: i.pick && <CategoryGlyph pick={i.pick} size={20} /> }))} />;
}
