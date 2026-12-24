/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// services-2 kit: small plain pieces shared by the Housing schemes, How to
// get certificates, Govt offices, Weather and Alerts pages (design v6,
// docs/DESIGN-SYSTEM.md). Callers pass translated text.
//
//    TapCard     a card that opens a DetailSheet
//    LinkCard    a whole-card link to another topic
//    MetaLine    one line of text in a card, with an optional icon
//    Chip        a short tag
//    ActionLink, SheetNote, SheetBlock, TagList, SheetSmall  inside a sheet
//    StageBar    one bar split into stages, every number in its legend
//    Checklist   "tick what you have ready"
//    SearchBox   a search field with a visible label
//    PageEnd     the last row of a page
//    useNow      the time, refreshed once a minute (for "open now")
"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, Pill, PrimaryButton, ToolbarButton } from "@/components/district/ui";
import { CardButton } from "@/components/district/calm-parts";
import { PageActions } from "@/components/district/page-kit";
import { scriptLang } from "@/lib/utils/script-lang";

/**
 * TapCard — one item in a list; pressing it opens the item's DetailSheet.
 *
 * @prop hint          "See details", already translated.
 * @prop aside         A short value or status beside the title.
 * @prop emoji / icon / tone  Accepted from older pages, not drawn.
 */
export function TapCard({
  subtitle,
  subtitleLang,
  title,
  titleLang,
  aside,
  hint,
  onOpen,
  children,
  style,
}: {
  emoji?: string;
  icon?: LucideIcon;
  title: React.ReactNode;
  titleLang?: string;
  subtitle?: React.ReactNode;
  subtitleLang?: string;
  aside?: React.ReactNode;
  hint: string;
  onOpen: () => void;
  children?: React.ReactNode;
  tone?: "alert";
  style?: React.CSSProperties;
}) {
  return (
    <CardButton title={title} titleLang={titleLang} sub={subtitle} subLang={subtitleLang} aside={aside} hint={hint} onOpen={onOpen} style={style}>
      {children}
    </CardButton>
  );
}

/** One line of text inside a card. `clamp` cuts it after that many lines (the sheet shows it all). */
export function MetaLine({
  icon: Icon,
  children,
  lang,
  clamp,
}: {
  emoji?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  lang?: string;
  clamp?: number;
}) {
  const clampStyle: React.CSSProperties = clamp
    ? { display: "-webkit-box", WebkitLineClamp: clamp, WebkitBoxOrient: "vertical", overflow: "hidden" }
    : {};
  return (
    <span className="ftp-body" style={{ display: "flex", alignItems: "flex-start", gap: 6, minWidth: 0 }}>
      {Icon && <Icon size={16} aria-hidden style={{ color: "var(--ftp-text-2)", flexShrink: 0, marginTop: 3 }} />}
      <span lang={lang} style={{ minWidth: 0, overflowWrap: "anywhere", ...clampStyle }}>{children}</span>
    </span>
  );
}

/** A short tag ("All India", "2024-25"). `color` is for a status word only; `bg` is not drawn. */
export function Chip({ children, color }: { emoji?: string; children: React.ReactNode; bg?: string; color?: string }) {
  return <Pill style={{ overflowWrap: "anywhere", ...(color ? { color } : {}) }}>{children}</Pill>;
}

/** LinkCard — a whole-card link to another page of the site. */
export function LinkCard({ href, title, body }: { href: string; emoji?: string; icon?: LucideIcon; title: React.ReactNode; body?: React.ReactNode }) {
  return (
    <Card href={href}>
      <span className="ftp-title" style={{ display: "block", color: "var(--ftp-brand)" }}>{title}</span>
      {body && <span className="ftp-body" style={{ display: "block", color: "var(--ftp-text-2)" }}>{body}</span>}
    </Card>
  );
}

// ─── Inside a DetailSheet ───

/**
 * ActionLink — a button-link for the footer of a sheet (Call, Directions).
 * One per sheet is `primary`; `newTab` opens another site in a new tab.
 */
export function ActionLink({
  href,
  children,
  primary,
  newTab,
  ariaLabel,
}: {
  href: string;
  emoji?: string;
  children: React.ReactNode;
  primary?: boolean;
  newTab?: boolean;
  /** Accepted from older pages: links inside the site are recognised by their address. */
  internal?: boolean;
  ariaLabel?: string;
}) {
  const Button = primary ? PrimaryButton : ToolbarButton;
  return <Button href={href} external={newTab} ariaLabel={ariaLabel}>{children}</Button>;
}

/** The plain sentence at the top of a sheet. */
export function SheetNote({ children, lang }: { emoji?: string; children: React.ReactNode; lang?: string }) {
  return (
    <p lang={lang} className="ftp-body" style={{ fontSize: "var(--ftp-fs-16)", lineHeight: "24px" }}>
      {children}
    </p>
  );
}

/** A titled block inside a sheet. */
export function SheetBlock({ title, children }: { emoji?: string; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
      <h3 className="ftp-title">{title}</h3>
      {children}
    </section>
  );
}

/** A plain list of names in a sheet (the services an office handles). */
export function TagList({ items, lang }: { items: string[]; lang?: string }) {
  if (items.length === 0) return null;
  return (
    <ul lang={lang} className="ftp-body" style={{ margin: 0, paddingInlineStart: 20, listStyle: "disc", display: "grid", gap: 4, overflowWrap: "anywhere" }}>
      {items.map((s, i) => (
        <li key={`${s}-${i}`}>{s}</li>
      ))}
    </ul>
  );
}

/** The last line of a sheet: its source and date. */
export function SheetSmall({ children }: { children: React.ReactNode }) {
  return <p className="ftp-label" style={{ fontWeight: 400, overflowWrap: "anywhere" }}>{children}</p>;
}

// ─── StageBar ───

export interface Stage {
  key: string;
  /** Translated name of the stage ("Finished"). */
  label: string;
  value: number;
  /** Formatted value for the legend. */
  display: string;
  /** CSS colour. */
  color: string;
  emoji?: string;
}

/**
 * StageBar — one bar split into stages, with every number repeated in the
 * legend. Nothing at all when every stage is 0.
 */
export function StageBar({ stages, ariaLabel, height = 12, legend = true }: { stages: Stage[]; ariaLabel: string; height?: number; legend?: boolean }) {
  const total = stages.reduce((s, x) => s + Math.max(0, x.value), 0);
  if (total <= 0) return null;
  return (
    <span style={{ display: "block", width: "100%", minWidth: 0 }}>
      <span role="img" aria-label={ariaLabel} style={{ display: "flex", gap: 2, width: "100%", height, borderRadius: 2, overflow: "hidden", background: "var(--ftp-surface)" }}>
        {stages.map((s) =>
          s.value > 0 ? <span key={s.key} style={{ display: "block", width: `${(s.value / total) * 100}%`, minWidth: 3, height: "100%", background: s.color }} /> : null,
        )}
      </span>
      {legend && (
        <span style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px", marginTop: 6 }}>
          {stages.map((s) => (
            <span key={s.key} className="ftp-label" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 400 }}>
              <span aria-hidden style={{ width: 12, height: 12, borderRadius: 2, background: s.color, flexShrink: 0 }} />
              {s.label}
              <span className="ftp-num" style={{ color: "var(--ftp-text)" }}>{s.display}</span>
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

// ─── Checklist ───

/**
 * Checklist — checkboxes for the papers a visitor already has. Nothing is
 * saved. `status` says "3 of 5 ready" in the page language.
 */
export function Checklist({ items, lang, status }: { items: string[]; lang?: string; status: (done: number, total: number) => string }) {
  const [done, setDone] = useState<Set<number>>(() => new Set());
  const toggle = (i: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  return (
    <div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {items.map((item, i) => (
          <li key={`${item}-${i}`} style={{ borderTop: i ? "1px solid var(--ftp-border)" : undefined }}>
            <label className="ftp-body" style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 44, padding: "8px 0", cursor: "pointer" }}>
              <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} style={{ width: 20, height: 20, accentColor: "var(--ftp-brand)", flexShrink: 0, margin: 0 }} />
              <span lang={lang} style={{ minWidth: 0, overflowWrap: "anywhere" }}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="ftp-body" style={{ marginTop: 8, fontWeight: 600 }}>{status(done.size, items.length)}</p>
    </div>
  );
}

// ─── SearchBox ───

/** A search field (44 px) with its label above it. */
export function SearchBox({
  id,
  label,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0, width: "100%", maxWidth: 560 }}>
      <label htmlFor={id} className="ftp-body" style={{ fontWeight: 500 }}>{label}</label>
      <span style={{ position: "relative", display: "block" }}>
        <Search size={16} aria-hidden style={{ position: "absolute", insetInlineStart: 12, top: 14, color: "var(--ftp-text-2)" }} />
        <input id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" className="ftp-input" style={{ paddingInlineStart: 36 }} />
      </span>
    </div>
  );
}

/**
 * PageEnd — the last row of a page: one line about it, then CSV, Share and
 * Compare. The sources are in "How we know this", which the layout adds.
 */
export function PageEnd({
  moduleSlug,
  district,
  locale,
  about,
  shareText,
  onCsv,
}: {
  ns?: string;
  sourceModule?: string;
  moduleSlug: string;
  state?: string;
  district: string;
  locale: string;
  districtName?: string;
  about?: React.ReactNode;
  shareText: string;
  onCsv?: () => void;
}) {
  return (
    <footer style={{ marginTop: 32 }}>
      {about && <p className="ftp-body ftp-prose" style={{ color: "var(--ftp-text-2)" }}>{about}</p>}
      <PageActions locale={locale} district={district} moduleSlug={moduleSlug} shareText={shareText} onCsv={onCsv} />
    </footer>
  );
}

// ─── useNow — the time, refreshed once a minute, shared by every caller ───
// Kept outside React so render stays pure: the snapshot only changes when
// the minute timer ticks. In the published file (and while the page opens) it
// is 0, meaning "time not known yet": "open now" must never be stored in a
// file. For ages counted in days use useClientNow (src/hooks/useClientNow.ts).

let nowValue = 0;
let nowTimer: ReturnType<typeof setInterval> | null = null;
const nowListeners = new Set<() => void>();

function subscribeNow(cb: () => void): () => void {
  nowListeners.add(cb);
  if (!nowTimer) {
    nowValue = Date.now();
    nowTimer = setInterval(() => {
      nowValue = Date.now();
      nowListeners.forEach((l) => l());
    }, 60_000);
  }
  return () => {
    nowListeners.delete(cb);
    if (nowListeners.size === 0 && nowTimer) {
      clearInterval(nowTimer);
      nowTimer = null;
    }
  };
}

function nowSnapshot(): number {
  if (nowValue === 0) nowValue = Date.now();
  return nowValue;
}

/** Milliseconds since epoch, updated every minute. */
export function useNow(): number {
  return useSyncExternalStore(subscribeNow, nowSnapshot, () => 0);
}

// ─── Helpers ───

/** Google Maps search link: a point when we have one, else the place's name and address. */
export function mapsUrl(query: string, lat?: number | null, lng?: number | null): string {
  if (typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** "080-2222 1234 / 2222 5678" → ["080-2222 1234", "2222 5678"] (numbers with at least 5 digits). */
export function phoneList(phone: string | null | undefined): string[] {
  if (!phone) return [];
  return phone
    .split(/[/,;|]|\bor\b/i)
    .map((p) => p.trim())
    .filter((p) => p.replace(/\D/g, "").length >= 5);
}

/** A phone number as a tel: link target (spaces and dashes removed). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** A stored link ("pmayg.nic.in", "https://…") as a full https URL, or null when it is not a link. */
export function extUrl(u: string | null | undefined): string | null {
  const s = (u ?? "").trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(s)) return `https://${s}`;
  return null;
}

/** The first http(s) link inside free text (a `source` field), or null. */
export function firstUrl(text: string | null | undefined): string | null {
  const m = /https?:\/\/[^\s|,)]+/i.exec(text ?? "");
  return m ? m[0] : null;
}

/** "https://www.pmayg.nic.in/x" → "pmayg.nic.in". */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * lang for a piece of stored text: its script's language (ಕನ್ನಡ → kn),
 * else English when the page is in another language (data stays as
 * published), else nothing.
 */
export function dataLang(text: string | null | undefined, locale: string): string | undefined {
  return scriptLang(text) ?? (locale === "en" ? undefined : "en");
}

/** Words that say nothing about WHICH office or document it is. */
const STOP = new Set([
  "the", "and", "for", "office", "offices", "department", "dept", "district", "taluk", "govt", "government",
  "of", "at", "in", "or", "any", "nearest", "local", "centre", "center", "from", "with", "via", "online",
]);

/** Lower-case search words (3+ letters, no filler words), for matching free text. */
export function searchWords(text: string | null | undefined): string[] {
  return (text ?? "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

/**
 * Filter by a search query: rows that contain every word first; when none
 * does, rows that contain any word, best first. An empty query keeps all.
 */
export function searchRows<T>(rows: T[], query: string, fields: (row: T) => Array<string | null | undefined>): T[] {
  const words = searchWords(query);
  const raw = query.trim().toLowerCase();
  if (!raw) return rows;
  if (words.length === 0) return rows.filter((r) => fields(r).some((f) => (f ?? "").toLowerCase().includes(raw)));
  const scored = rows.map((r) => {
    const hay = fields(r).map((f) => (f ?? "").toLowerCase()).join(" ");
    return { r, score: words.filter((w) => hay.includes(w)).length };
  });
  const all = scored.filter((s) => s.score === words.length);
  if (all.length > 0) return all.map((s) => s.r);
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.r);
}
