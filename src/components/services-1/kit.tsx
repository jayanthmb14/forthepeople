/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Pieces shared by the Tap water, Power cuts, Buses & trains, Hospitals,
// Schools and Alerts pages (design v6). The cards, search field and sheet
// parts are the ones in services-2/kit; what is left here is small.
//
//    CardBar       a thin bar inside a card (coverage, posts filled)
//    MoreButton    "Show all 84" under a long list
//    SheetHeading  a small heading inside a sheet
//    fitGrid       a grid that fills the row with two or three charts
//    matches       does a search text match any of these fields?
//    usePlaceName  a place name in the reader's language
"use client";

import React from "react";
import { useLocale } from "next-intl";
import { ToolbarButton } from "@/components/district/ui";
import { scriptLang } from "@/lib/utils/script-lang";

export { TapCard, SearchBox, ActionLink, SheetNote, TagList, mapsUrl, telHref, useNow } from "@/components/services-2/kit";

/** A thin bar inside a TapCard. `color` is for a status colour only. */
export function CardBar({ pct, color, label }: { pct: number; color?: string; label?: React.ReactNode }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <span style={{ display: "block", width: "100%" }}>
      {label && <span className="ftp-label" style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 4, fontWeight: 400 }}>{label}</span>}
      <span aria-hidden style={{ display: "block", height: 8, borderRadius: 2, background: "var(--ftp-surface-2)", overflow: "hidden" }}>
        <span style={{ display: "block", width: `${Math.max(p > 0 ? 1 : 0, p)}%`, height: "100%", borderRadius: 2, background: color ?? "var(--ftp-brand)" }} />
      </span>
    </span>
  );
}

/** "Show all N" under a list that was cut short. Nothing when everything is shown. */
export function MoreButton({ shown, total, label, onClick }: { shown: number; total: number; label: string; onClick: () => void }) {
  if (shown >= total) return null;
  return (
    <div style={{ marginTop: 12 }}>
      <ToolbarButton onClick={onClick}>{label}</ToolbarButton>
    </div>
  );
}

/** Match a search query against several fields, ignoring case and extra spaces. */
export function matches(query: string, ...fields: Array<string | null | undefined>): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => (f ?? "").toLowerCase().includes(q));
}

/** A small heading inside a sheet ("Water tests"). */
export function SheetHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="ftp-title">{children}</h3>;
}

/**
 * A grid for a few wide things (2–4 charts, the emergency numbers): like
 * .ftp-grid but auto-FIT, so two charts on a wide PC stretch to fill the
 * row instead of leaving an empty third column. Card lists keep .ftp-grid.
 */
export function fitGrid(min = 340, marginTop = 0): React.CSSProperties {
  return {
    display: "grid",
    gap: 16,
    gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))`,
    marginTop,
  };
}

/**
 * A place name in the reader's language: the local-script name when it is
 * written in the page language (ಮಂಡ್ಯ on /kn/), otherwise the English name.
 * Returns the text and its `lang` for screen readers.
 */
export function usePlaceName() {
  const locale = useLocale();
  return (name: string, nameLocal?: string | null): { text: string; lang?: string } => {
    if (nameLocal && nameLocal !== name && scriptLang(nameLocal) === locale) return { text: nameLocal, lang: locale };
    return { text: name, lang: scriptLang(name) };
  };
}
