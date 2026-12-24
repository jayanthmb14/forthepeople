/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Small plain pieces for topic pages (design v6, docs/DESIGN-SYSTEM.md).
//    IconPictogram  a share as a row of blocks (the kit Pictogram)
//    CalmNote       a note; "warn" adds the amber icon for old data
//    StaleNote      says the data is old, only past the page's own limit
//    daysSince      calendar days (India) since a date
//    CardButton     a card that is one button (ListCard: the same in an <li>)
//    SearchBox      a search field
//    ThenNowBars    one number in two years and the change between them
"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { Clock, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { calendarDaysAgoIST } from "@/lib/utils/timeAgo";
import { Pictogram } from "./visuals";
import { useClientNow } from "@/hooks/useClientNow";

/** Calendar days since `value` (0 for today), or null when there is no valid date. */
export function daysSince(value: string | Date | null | undefined, now: Date = new Date()): number | null {
  return calendarDaysAgoIST(value, now.getTime());
}

/** The kit Pictogram under its older name. */
export function IconPictogram({ filled, total, label }: { filled: number; total?: number; icon: LucideIcon; label: string; size?: number }) {
  return <Pictogram filled={filled} total={total} label={label} />;
}

/** A note in plain text. `tone="warn"` colours the icon amber, for old or unconfirmed data. */
export function CalmNote({
  children,
  icon: Icon,
  tone = "hue",
  style,
}: {
  children: React.ReactNode;
  icon?: LucideIcon;
  tone?: "hue" | "warn" | "quiet";
  style?: React.CSSProperties;
}) {
  return (
    <div className="ftp-body" style={{ display: "flex", gap: 8, alignItems: "flex-start", maxWidth: "72ch", ...style }}>
      {Icon && <Icon size={16} aria-hidden style={{ color: tone === "warn" ? "var(--ftp-warn)" : "var(--ftp-text-2)", flexShrink: 0, marginTop: 3 }} />}
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}

/**
 * The age of one dataset, in words. Nothing while the data is within
 * `maxAgeDays`. Without a date it says so, only when `showUnknown`.
 */
export function StaleNote({
  asOf,
  maxAgeDays,
  showUnknown = false,
  style,
}: {
  asOf: string | Date | null | undefined;
  maxAgeDays: number;
  showUnknown?: boolean;
  style?: React.CSSProperties;
}) {
  const t = useTranslations("page_modules-a");
  const now = useClientNow();
  const days = daysSince(asOf, new Date(now));
  if (days === null) {
    return showUnknown ? <CalmNote tone="quiet" icon={Clock} style={style}>{t("stale.noDate")}</CalmNote> : null;
  }
  if (!now || days <= maxAgeDays) return null;
  return (
    <CalmNote tone="warn" icon={Clock} style={style}>
      <strong>{t("stale.old", { n: days })}</strong> {t("stale.noNewer")}
    </CalmNote>
  );
}

/** A card that is one button; it opens a DetailSheet. Holds text only (spans). */
export function CardButton({
  title,
  titleLang,
  sub,
  subLang,
  aside,
  hint,
  onOpen,
  children,
  style,
}: {
  title: React.ReactNode;
  titleLang?: string;
  sub?: React.ReactNode;
  subLang?: string;
  /** A short value or status at the end of the title line. */
  aside?: React.ReactNode;
  /** The "See details" line at the bottom, already translated. */
  hint: string;
  onOpen: () => void;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <button type="button" onClick={onOpen} aria-haspopup="dialog" className="ftp-card ftp-card-link ftp-tap-card" style={style}>
      <span style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <span lang={titleLang} className="ftp-title" style={{ minWidth: 0 }}>{title}</span>
        {aside && <span style={{ flexShrink: 0, textAlign: "end" }}>{aside}</span>}
      </span>
      {sub && <span lang={subLang} className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{sub}</span>}
      {children && <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6, minWidth: 0, marginTop: 4 }}>{children}</span>}
      <span className="ftp-tap-hint">{hint}</span>
    </button>
  );
}

/** A CardButton inside an `<li>`, for a `<ul className="ftp-grid">` list. */
export function ListCard({
  title,
  titleLang,
  sub,
  hint,
  onOpen,
  children,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  titleLang?: string;
  sub?: React.ReactNode;
  hint: string;
  onOpen: () => void;
  children?: React.ReactNode;
}) {
  return (
    <li style={{ listStyle: "none", minWidth: 0, display: "flex" }}>
      <CardButton title={title} titleLang={titleLang} sub={sub} hint={hint} onOpen={onOpen}>
        {children && <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{children}</span>}
      </CardButton>
    </li>
  );
}

/** A search field (44 px tall) with its label for screen readers. */
export function SearchBox({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder: string }) {
  return (
    <label style={{ position: "relative", display: "block", maxWidth: 420, marginBottom: 12 }}>
      <span className="sr-only">{label}</span>
      <Search size={16} aria-hidden style={{ position: "absolute", insetInlineStart: 12, top: 14, color: "var(--ftp-text-2)" }} />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="ftp-input" style={{ paddingInlineStart: 36 }} />
    </label>
  );
}

/** One number in two years: two bars with their numbers, and the change in words. */
export function ThenNowBars({
  thenLabel,
  nowLabel,
  thenValue,
  nowValue,
  thenText,
  nowText,
  changeText,
}: {
  thenLabel: string;
  nowLabel: string;
  thenValue: number;
  nowValue: number;
  thenText: string;
  nowText: string;
  changeText: string;
  /** Accepted from older pages: the words on screen already say it. */
  ariaLabel?: string;
}) {
  const max = Math.max(thenValue, nowValue, 1);
  const row = (label: string, value: number, text: string, isNow: boolean) => (
    <div style={{ display: "grid", gap: 4 }}>
      <div className="ftp-body" style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span>{label}</span>
        <span className="ftp-num">{text}</span>
      </div>
      <div aria-hidden style={{ height: 12, background: "var(--ftp-surface-2)", borderRadius: 2 }}>
        <div style={{ height: "100%", width: `${(value / max) * 100}%`, borderRadius: 2, background: isNow ? "var(--ftp-brand)" : "var(--ftp-text-2)" }} />
      </div>
    </div>
  );
  return (
    <div style={{ display: "grid", gap: 12, width: "100%", maxWidth: 480 }}>
      {row(thenLabel, thenValue, thenText, false)}
      {row(nowLabel, nowValue, nowText, true)}
      <p className="ftp-title">{changeText}</p>
    </div>
  );
}
