/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// GlyphEmptyState: the kit's EmptyState for pages that also pass a category
// icon. One plain sentence says the data is not there; no picture.

import type React from "react";
import { EmptyState } from "@/components/district/ui";
import type { GlyphPick } from "./category-map";

export function GlyphEmptyState({ title, body, action }: { pick?: GlyphPick; companions?: GlyphPick[]; title: string; body?: React.ReactNode; action?: React.ReactNode }) {
  return <EmptyState title={title} body={body} action={action} />;
}
