/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// GlyphChips: the kit's filter chips for lists whose items also carry a
// category icon (`pick`). The word is enough, so the icon is not drawn.
"use client";

import { Chips, type ChipItem } from "@/components/district/ui";
import type { GlyphPick } from "./category-map";

export interface GlyphChipItem extends ChipItem {
  pick?: GlyphPick;
}

export function GlyphChips(props: {
  items: GlyphChipItem[];
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of the group (default: the kit's "Filter"). */
  label?: string;
}) {
  return <Chips {...props} />;
}
