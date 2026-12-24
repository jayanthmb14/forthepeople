/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  District UI kit — design v6 "Organised" (docs/DESIGN-SYSTEM.md)
//
//  The shared pieces of every topic page. In short:
//    • White cards, one thin border, 12 px corners, no shadow.
//    • Five text sizes (28, 20, 16, 14, 13) from the --ftp-fs-* tokens.
//    • Blue means "you can press this". Green, amber and red are for a
//      status only, always with a word.
//    • No emoji, no icon tiles, no movement, no counting numbers.
//    • Every figure carries its date or period. A missing figure is left
//      out: no "—", no made-up zero.
//
//  Props from older designs (emoji, accent, countUp, tinted, …) are still
//  accepted so pages keep compiling; they change nothing on screen.
// ═══════════════════════════════════════════════════════════════════════
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getModuleMeta, moduleFromPath } from "@/lib/design/hues";
import { scriptLang } from "@/lib/utils/script-lang";
import { calendarDaysAgoIST } from "@/lib/utils/timeAgo";
import { useTranslations } from "next-intl";
import { useFormat, useModuleText } from "@/i18n/client";
import { formatDate } from "@/i18n/format-date";
import { AlertCircle, ArrowDownRight, ArrowLeft, ArrowUpRight, CircleHelp, Clock, Minus, RefreshCw } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FIRST_ROWS, firstRows, hasFigure, headerAge } from "./kit-logic";
import StaleDataNotice from "./shell/StaleDataNotice";
import { useHydrated } from "@/hooks/useHydrated";
import { useClientNow } from "@/hooks/useClientNow";

// ─── Types and small helpers ─────────────────────────────────────────

/** Status words. Only live, warn and danger have a colour. */
export type Tone = "brand" | "live" | "warn" | "danger" | "features" | "support" | "neutral";

/** Older pages name an accent; v6 has one accent, so it changes nothing. */
export type ModuleAccent =
  | "brand" | "blue" | "teal" | "wheat" | "amber" | "purple"
  | "coral" | "pink" | "forest-green" | "slate" | "indigo";

/** Freshness status as returned by /api/data/freshness. */
export type FreshnessStatus = "green" | "amber" | "red" | "unknown";

const TONE_TEXT: Record<Tone, string> = {
  live: "var(--ftp-live-text)",
  warn: "var(--ftp-warn)",
  danger: "var(--ftp-danger)",
  brand: "var(--ftp-text)",
  features: "var(--ftp-text)",
  support: "var(--ftp-text)",
  neutral: "var(--ftp-text-2)",
};

/** Fill of a bar: one blue, or the status colour when it shows a status. */
const TONE_FILL: Partial<Record<string, string>> = {
  live: "var(--ftp-live)",
  warn: "var(--ftp-warn)",
  danger: "var(--ftp-danger)",
};

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "12 Sep" or "12 Sep 2025" when the year differs from today. `intl` picks the language. */
function shortDate(d: Date, intl = "en-IN"): string {
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return formatDate(d, intl, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "Asia/Kolkata",
  });
}

/** Exact IST timestamp for tooltips: "12 Sep 2026, 14:05 IST". */
export function formatIST(value: string | Date | null | undefined, intl = "en-IN"): string | null {
  const d = toDate(value);
  if (!d) return null;
  return (
    d.toLocaleString(intl, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }) + " IST"
  );
}

/** How old a timestamp is. Returned by `describeFreshness()`. */
export interface FreshnessInfo {
  /** Minutes since `asOf`. */
  ageMinutes: number;
  /** True only when under 30 minutes old. */
  isLive: boolean;
  /** live (fresh), warn (this week), neutral (older), danger (the API says red). */
  tone: Tone;
  /** "Updated 2h ago" or "As of 12 Sep". */
  label: string;
  /** Exact IST time for the tooltip. */
  exact: string;
}

/**
 * Turn a timestamp into a label and a tone.
 *
 * @param asOf           ISO string or Date.
 * @param status         Optional override from /api/data/freshness.
 * @param thresholdHours Hours within which data counts as fresh. Default 24.
 */
export function describeFreshness(
  asOf: string | Date | null | undefined,
  status?: FreshnessStatus,
  thresholdHours = 24,
  now: Date = new Date(),
): FreshnessInfo | null {
  const d = toDate(asOf);
  if (!d) return null;
  const ageMinutes = Math.max(0, (now.getTime() - d.getTime()) / 60_000);
  const isLive = ageMinutes < 30;

  let label: string;
  if (isLive) label = ageMinutes < 1 ? "Updated just now" : `Updated ${Math.round(ageMinutes)} min ago`;
  else if (ageMinutes < 24 * 60) label = `Updated ${Math.round(ageMinutes / 60)}h ago`;
  else label = `As of ${shortDate(d)}`;

  let tone: Tone;
  if (status === "green") tone = "live";
  else if (status === "amber") tone = "warn";
  else if (status === "red") tone = "danger";
  else if (status === "unknown") tone = "neutral";
  else if (ageMinutes < thresholdHours * 60) tone = "live";
  else if (ageMinutes < 7 * 24 * 60) tone = "warn";
  else tone = "neutral";

  return { ageMinutes, isLive, tone, label, exact: formatIST(d) ?? "" };
}

/** English prefixes older pages pass in → message keys, so they translate. */
const PREFIX_KEY: Record<string, string> = {
  "As of": "asOf",
  Updated: "updated",
  Published: "published",
  Issued: "issued",
  Computed: "computed",
  Recorded: "recorded",
};

function usePrefix(prefix: string | undefined, fallbackKey = "asOf"): string {
  const t = useTranslations("kit");
  if (prefix === undefined) return t(fallbackKey);
  if (prefix === "") return "";
  const key = PREFIX_KEY[prefix];
  return key ? t(key) : prefix;
}

/** Localised freshness label ("Updated 12 min ago" / "As of 12 Sep"). */
function useFreshnessLabel(info: FreshnessInfo | null, asOf: string | Date | null | undefined): { label: string; exact: string } | null {
  const t = useTranslations("kit");
  const f = useFormat();
  if (!info) return null;
  const d = toDate(asOf);
  const m = info.ageMinutes;
  let label: string;
  if (info.isLive) label = t("updatedAgo", { ago: m < 1 ? t("justNow") : t("minAgo", { n: Math.round(m) }) });
  else if (m < 24 * 60) label = t("updatedAgo", { ago: t("hoursAgo", { n: Math.round(m / 60) }) });
  else label = `${t("asOf")} ${d ? shortDate(d, f.intl) : ""}`.trim();
  return { label, exact: t("exact", { time: formatIST(d, f.intl) ?? "" }) };
}

// ─── Pill · FreshnessPill · SourcePill · AsOfText ────────────────────

/**
 * Pill — a short status word or tag in a thin border.
 *
 * @prop tone  live, warn and danger colour the word; every other tone is plain.
 * @prop icon  Optional Lucide icon before the word.
 * @prop dot / pulse  Accepted from older pages, not drawn.
 */
export function Pill({
  tone = "neutral",
  icon: Icon,
  title,
  children,
  style,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  dot?: boolean;
  pulse?: boolean;
  title?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <span
      title={title}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        maxWidth: "100%",
        padding: "2px 8px",
        borderRadius: "var(--ftp-radius-pill)",
        border: "1px solid var(--ftp-border)",
        background: "var(--ftp-surface)",
        color: TONE_TEXT[tone],
        fontSize: "var(--ftp-fs-13)",
        lineHeight: "18px",
        fontWeight: 500,
        ...style,
      }}
    >
      {Icon && <Icon size={14} aria-hidden style={{ flexShrink: 0 }} />}
      {children}
    </span>
  );
}

/**
 * FreshnessPill — the date of the data, in words: "Updated 2h ago" or
 * "As of 12 Sep". Hover shows the exact time. Nothing without a date.
 */
export function FreshnessPill({
  asOf,
  status,
  thresholdHours = 24,
}: {
  asOf?: string | Date | null;
  status?: FreshnessStatus;
  thresholdHours?: number;
}) {
  const info = describeFreshness(asOf, status, thresholdHours);
  const text = useFreshnessLabel(info, asOf);
  // "2 hours ago" needs the reader's clock; the page as published says the date.
  const hydrated = useHydrated();
  if (!info || !text) return null;
  if (!hydrated) return <AsOfText asOf={asOf} />;
  return (
    <span title={text.exact} style={{ fontSize: "inherit", color: "var(--ftp-text-2)" }}>
      {text.label}
    </span>
  );
}

/** SourcePill — the name of the source; a plain underlined link when `href` is given. */
export function SourcePill({ label, href }: { label: string; href?: string }) {
  const tKit = useTranslations("kit");
  if (!href) return <span className="ftp-source">{label}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="ftp-source" title={tKit("sourceTitle", { label })}>
      {label}
    </a>
  );
}

/**
 * AsOfText — "As of 12 Sep", or a period: "As of Census 2011".
 * With both, the period is shown and the date moves to the tooltip.
 *
 * @prop asOf    ISO timestamp (or Date) the value was true.
 * @prop period  Free-text period label, e.g. "Census 2011" or "FY 2024-25".
 * @prop prefix  Word(s) before it (default the translated "As of"; "" for none).
 */
export function AsOfText({ asOf, period, prefix }: { asOf?: string | Date | null; period?: string | null; prefix?: string }) {
  const t = useTranslations("kit");
  const f = useFormat();
  const pre = usePrefix(prefix);
  const d = toDate(asOf);
  const label = period?.trim();
  if (label) {
    return (
      <span title={d ? t("fetched", { time: formatIST(d, f.intl) ?? "" }) : undefined} style={{ fontSize: "var(--ftp-fs-13)", lineHeight: "18px", color: "var(--ftp-text-2)" }}>
        {pre ? `${pre} ` : ""}
        {label}
      </span>
    );
  }
  if (!d) return null;
  return (
    <span title={t("exact", { time: formatIST(d, f.intl) ?? "" })} suppressHydrationWarning style={{ fontSize: "var(--ftp-fs-13)", lineHeight: "18px", color: "var(--ftp-text-2)" }}>
      {pre} {shortDate(d, f.intl)}
    </span>
  );
}

/** AsOfPeriod — shorthand for `<AsOfText period=… />`. */
export function AsOfPeriod({ period, prefix = "As of" }: { period: string; prefix?: string }) {
  return <AsOfText period={period} prefix={prefix} />;
}

/** CountUp — shows the number. The name is old: v6 never counts up. */
export function CountUp({ value }: { value: string | number }) {
  return <>{value}</>;
}

// ─── ModulePage · StaleNotice · PageHeader ───────────────────────────

/** The frame of every topic page: centred, at most 1120 px (docs/LAYOUT.md). */
export function ModulePage({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`module-page ftp-module-page${className ? ` ${className}` : ""}`}>{children}</div>;
}

/**
 * StaleNotice — says in words that the data is old and that we looked for
 * newer data, or (`unknown`) that the source gives no date. PageHeader shows
 * it by itself when `freshness.maxAgeDays` is passed. Nothing without a date.
 *
 * @prop asOf     Date of the newest data we have.
 * @prop unknown  The source publishes no date at all.
 * @prop source   Optional { label, href } — adds a "Check the source" link.
 */
export function StaleNotice({
  asOf,
  unknown,
  source,
  className,
}: {
  asOf?: string | Date | null;
  unknown?: boolean;
  source?: { label: string; href?: string };
  className?: string;
}) {
  const tp = useTranslations("page_kit");
  const f = useFormat();
  const now = useClientNow();
  const cls = ["ftp-stale", className].filter(Boolean).join(" ");
  if (unknown) {
    return (
      <p className={cls} data-kind="unknown" style={{ margin: 0 }}>
        <CircleHelp size={16} aria-hidden />
        <span>{tp("unknownDate")}</span>
      </p>
    );
  }
  const d = toDate(asOf);
  if (!d || !now) return null;
  const date = formatDate(d, f.intl, { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  return (
    <p className={cls} data-kind="stale" style={{ margin: 0 }}>
      <Clock size={16} aria-hidden />
      <span>
        <strong>{tp("staleTitle", { days: calendarDaysAgoIST(d, now) ?? 0 })}</strong> {tp("staleBody", { date })}
        {source?.href && (
          <>
            {" "}
            <a href={source.href} target="_blank" rel="noopener noreferrer" title={source.label}>
              {tp("staleSource")}
            </a>
          </>
        )}
      </span>
    </p>
  );
}

/**
 * PageHeader — title, one sentence, then one line with the date and source.
 *
 * On a topic's own page the title is always the topic's name from the
 * dictionary, so the tab, the title and the browser title match. The back
 * link shows on nested pages only (a tender inside Tenders).
 *
 * @prop title       Page title (the one h1).
 * @prop titleLocal  Name in the local script, from the dictionary.
 * @prop description The answer in one sentence. While a page still passes its
 *                   general description, it gives way to the page's Explainer
 *                   (`.ftp-answer`), so the title is followed by one text.
 * @prop freshness   { asOf, maxAgeDays? }. Older than `maxAgeDays`: the line
 *                   says in words how old it is. `asOf: null`: it says that
 *                   the source gives no date. `undefined`: still loading.
 * @prop source      { label, href? } — the source link on the same line.
 * @prop actions     Buttons, under the line.
 * @prop icon / emoji / accent  Accepted from older pages, not drawn.
 */
export function PageHeader({
  title,
  titleLocal,
  description,
  backHref,
  backLabel,
  freshness,
  source,
  actions,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  titleLocal?: string;
  description?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  freshness?: { asOf?: string | Date | null; status?: FreshnessStatus; thresholdHours?: number; maxAgeDays?: number };
  source?: { label: string; href?: string };
  actions?: React.ReactNode;
  accent?: ModuleAccent;
  emoji?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("kit");
  const mt = useModuleText();
  const pathname = usePathname();
  const slug = moduleFromPath(pathname);
  const meta = getModuleMeta(slug);
  // /<locale>/<state>/<district>/<topic> is a topic's own page.
  const depth = (pathname ?? "").split("/").filter(Boolean).length;
  const ownPage = depth === 4 && Boolean(meta) && slug !== "overview";
  const showBack = Boolean(backHref) && !(depth === 4 && slug !== "overview");
  const back = !backLabel || backLabel === "Back to overview" || backLabel === "Back to Overview" ? t("backToOverview") : backLabel;
  const shownTitle = ownPage || (meta && title === meta.label) ? mt.label(slug) : title;
  const shownDesc = meta && description === meta.description ? mt.description(slug) : description;
  const shownLocal = titleLocal && titleLocal !== shownTitle ? titleLocal : undefined;

  const now = useClientNow();
  const asOf = toDate(freshness?.asOf);
  const age = headerAge({ given: freshness?.asOf, daysOld: asOf && (now ? calendarDaysAgoIST(asOf, now) : 0), maxAgeDays: freshness?.maxAgeDays });
  const old = age === "old";
  const unknownDate = age === "unknown";
  const stale = old || unknownDate;

  return (
    <header className="ftp-page-header" data-topic={ownPage ? "" : undefined}>
      {showBack && backHref && (
        <Link href={backHref} className="ftp-page-back">
          <ArrowLeft size={16} aria-hidden />
          {back}
        </Link>
      )}
      <h1 className="ftp-page-title">
        {shownTitle}
        {shownLocal && (
          <>
            {" "}
            <span lang={scriptLang(shownLocal)} className="ftp-page-local">{shownLocal}</span>
          </>
        )}
      </h1>
      {shownDesc && <p className="ftp-page-desc">{shownDesc}</p>}
      {stale && <StaleNotice asOf={asOf} unknown={unknownDate} className="ftp-page-stale" />}
      {/* One line: date, source and, when the data is old, its age. The age is
          said once: by the page, or else by its freshness record. */}
      <div className="ftp-page-meta">
        {asOf && !old && <FreshnessPill asOf={asOf} status={freshness?.status} thresholdHours={freshness?.thresholdHours} />}
        {asOf && !old && source && <span aria-hidden> · </span>}
        {source && <SourcePill label={source.label} href={source.href} />}
        {ownPage && age === "record" && <StaleDataNotice />}
      </div>
      {(actions || children) && (
        <div className="ftp-page-actions">
          {actions}
          {children}
        </div>
      )}
    </header>
  );
}

// ─── StatTile · StatStrip ────────────────────────────────────────────

/**
 * StatTile — one key figure: label, value with unit, then its date or period.
 * A tile without a figure ("—", empty) is not drawn.
 *
 * @prop label       Short name of the figure.
 * @prop value       The figure, already formatted.
 * @prop unit        Unit after the value ("%", "mm", "₹ Cr").
 * @prop sub         One line under it.
 * @prop asOf / asOfPeriod  Date or period ("Census 2011").
 * @prop trend       up | down | neutral — an arrow with words for screen readers.
 * @prop source      { label, href? }.
 * @prop icon / emoji / countUp  Accepted from older pages, not used.
 */
export function StatTile({
  label,
  value,
  unit,
  sub,
  asOf,
  asOfPeriod,
  trend,
  source,
}: {
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  asOf?: string | Date | null;
  asOfPeriod?: string;
  trend?: "up" | "down" | "neutral";
  icon?: LucideIcon;
  emoji?: string;
  source?: { label: string; href?: string };
  countUp?: boolean;
}) {
  const tk = useTranslations("kit");
  if (!hasFigure(value)) return null;
  const TrendIcon = trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : trend === "neutral" ? Minus : null;
  return (
    <div className="ftp-card" style={{ padding: "12px 16px", minWidth: 0 }}>
      <p className="ftp-label">{label}</p>
      <p style={{ margin: "2px 0 0", display: "flex", alignItems: "baseline", gap: "0 6px", flexWrap: "wrap" }}>
        <span className="ftp-stat-value">{value}{unit === "%" && "%"}</span>
        {unit && unit !== "%" && <span className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{unit}</span>}
      </p>
      {(sub || TrendIcon) && (
        <p className="ftp-label" style={{ marginTop: 2, fontWeight: 400, display: "flex", alignItems: "flex-start", gap: 4 }}>
          {TrendIcon && (
            <>
              <TrendIcon size={16} aria-hidden style={{ flexShrink: 0, marginTop: 1 }} />
              <span className="sr-only">{trend === "up" ? tk("goingUp") : trend === "down" ? tk("goingDown") : tk("noChange")}</span>
            </>
          )}
          {sub && <span>{sub}</span>}
        </p>
      )}
      {(asOf || asOfPeriod || source) && (
        <p style={{ margin: "4px 0 0", display: "flex", alignItems: "baseline", gap: "0 8px", flexWrap: "wrap" }}>
          {(asOf || asOfPeriod) && <AsOfText asOf={asOf} period={asOfPeriod} />}
          {source && <SourcePill label={source.label} href={source.href} />}
        </p>
      )}
    </div>
  );
}

/**
 * StatStrip — a row of up to four StatTiles, two across on a phone. Tiles
 * that draw nothing leave no gap: the others share the row.
 *
 * @prop cols  Most tiles in one row (default: the number of children, 2 to 4).
 */
export function StatStrip({ children, cols }: { children: React.ReactNode; cols?: 2 | 3 | 4 }) {
  const given = React.Children.toArray(children).filter((child) => child !== "").length;
  const n = cols ?? Math.min(4, Math.max(2, given));
  return (
    <div className="ftp-stat-strip" style={{ "--ftp-strip-cols": n } as React.CSSProperties}>
      {children}
    </div>
  );
}

// ─── Section · Card · CardGrid ───────────────────────────────────────

/** Level of the headings inside the current block: 3 inside a Section, else 2. */
export const HeadingLevel = React.createContext<2 | 3>(2);

/** SectionHeader — a section's heading with an optional link or button beside it. */
export function SectionHeader({
  title,
  titleLocal,
  action,
  as: Tag = "h2",
}: {
  title: React.ReactNode;
  titleLocal?: string;
  action?: React.ReactNode;
  as?: "h2" | "h3";
  emoji?: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "4px 12px", margin: "32px 0 12px", flexWrap: "wrap" }}>
      <Tag className="ftp-h2">
        {title}
        {titleLocal && (
          <>
            {" "}
            <span lang={scriptLang(titleLocal)} className="ftp-page-local">{titleLocal}</span>
          </>
        )}
      </Tag>
      {action && <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{action}</div>}
    </div>
  );
}

/**
 * Section — heading plus content. With an `id` it is a jump target that never
 * lands under the sticky bars.
 */
export function Section({
  title,
  titleLocal,
  action,
  id,
  children,
}: {
  title: React.ReactNode;
  titleLocal?: string;
  action?: React.ReactNode;
  id?: string;
  emoji?: string;
  children?: React.ReactNode;
}) {
  return (
    <section id={id} data-section={id ? "" : undefined}>
      <SectionHeader title={title} titleLocal={titleLocal} action={action} />
      <HeadingLevel.Provider value={3}>{children}</HeadingLevel.Provider>
    </section>
  );
}

/**
 * Card — a white box with one thin border. With `href` the whole card is a
 * link and its border turns blue under the pointer.
 *
 * @prop padding  Inner padding in px (default 16).
 * @prop as       HTML tag when it is not a link.
 * @prop tinted   Accepted from older pages, not drawn.
 */
export function Card({
  children,
  padding = 16,
  as = "div",
  href,
  style,
  className,
  tinted: _tinted,
  ...rest
}: {
  children: React.ReactNode;
  padding?: number;
  as?: "div" | "article" | "section" | "li" | "aside";
  href?: string;
  style?: React.CSSProperties;
  className?: string;
  tinted?: boolean;
} & Omit<React.HTMLAttributes<HTMLElement>, "style" | "className">) {
  void _tinted;
  const base: React.CSSProperties = { padding, minWidth: 0, ...style };
  const cls = ["ftp-card", href ? "ftp-card-link" : null, className].filter(Boolean).join(" ");
  if (href) {
    return (
      <Link href={href} className={cls} style={{ ...base, display: "block", textDecoration: "none", color: "inherit" }}>
        {children}
      </Link>
    );
  }
  return React.createElement(as, { style: base, className: cls, ...rest }, children);
}

/** CardGrid — cards in columns. `cols` is any grid-template-columns value. */
export function CardGrid({ children, cols = "repeat(auto-fill, minmax(min(200px, 100%), 1fr))" }: { children: React.ReactNode; cols?: string }) {
  return <div style={{ display: "grid", gridTemplateColumns: cols, gap: 12 }}>{children}</div>;
}

// ─── Show all N ──────────────────────────────────────────────────────

/** The button under a shortened list: "Show all 24" / "Show fewer". */
export function ShowAllButton({ expanded, total, onToggle }: { expanded: boolean; total: number; onToggle: () => void }) {
  const t = useTranslations("page_kit");
  const f = useFormat();
  const row = React.useRef<HTMLDivElement>(null);
  const toggle = () => {
    onToggle();
    // Closing a long list pulls the page up: keep the button, and the focus, in view.
    if (expanded) requestAnimationFrame(() => row.current?.scrollIntoView({ block: "nearest" }));
  };
  return (
    <div ref={row} style={{ marginTop: 12 }}>
      <ToolbarButton onClick={toggle} expanded={expanded}>
        {expanded ? t("showLess") : t("showAll", { n: f.number(total) })}
      </ToolbarButton>
    </div>
  );
}

/**
 * useShowAll — the first rows of a long list and the button for the rest.
 *
 *   const list = useShowAll(offices);
 *   <ul>{list.rows.map(…)}</ul>
 *   {list.button}
 *
 * `button` is null when the list is short enough to show whole.
 */
export function useShowAll<T>(rows: readonly T[], first: number = FIRST_ROWS): { rows: readonly T[]; button: React.ReactNode } {
  const [expanded, setExpanded] = React.useState(false);
  const { shown, folds } = firstRows(rows, expanded, first);
  return {
    rows: shown,
    button: folds ? <ShowAllButton expanded={expanded} total={rows.length} onToggle={() => setExpanded((v) => !v)} /> : null,
  };
}

// ─── DataTable ───────────────────────────────────────────────────────

/** One column of a DataTable. */
export interface DataTableColumn {
  key: string;
  label: string;
  /** Numbers: right-aligned, digits in line. */
  numeric?: boolean;
  /** Older name for `numeric`. */
  mono?: boolean;
  align?: "right" | "left";
  /** Optional fixed width (CSS value). */
  width?: string | number;
}

/**
 * DataTable — a plain table with thin row lines. On a phone it scrolls
 * sideways inside its own box.
 *
 * @prop rows       Objects keyed by column key. Values may be React nodes.
 * @prop emptyText  Sentence shown when there are no rows.
 * @prop caption    Name of the table for screen readers.
 */
export function DataTable({
  columns,
  rows,
  dense,
  emptyText,
  caption,
}: {
  columns: DataTableColumn[];
  rows: Record<string, React.ReactNode>[];
  dense?: boolean;
  emptyText?: string;
  caption?: string;
}) {
  const tk = useTranslations("kit");
  if (!rows.length) return <EmptyState title={emptyText ?? tk("noRows")} />;
  const padding = dense ? "6px 12px" : "10px 12px";
  const isNum = (c: DataTableColumn) => Boolean(c.numeric || c.mono);
  const align = (c: DataTableColumn) => (c.align === "right" || isNum(c) ? "right" : "left");
  return (
    <div className="data-table-scroll ftp-card" tabIndex={0} role="region" aria-label={caption ?? tk("table")} style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 480 }}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" className="ftp-label" style={{ padding, textAlign: align(col), width: col.width }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ borderTop: "1px solid var(--ftp-border)" }}>
              {columns.map((col) => (
                <td key={col.key} className={isNum(col) ? "ftp-body tabular-nums" : "ftp-body"} style={{ padding, textAlign: align(col), whiteSpace: isNum(col) ? "nowrap" : undefined }}>
                  {row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── ProgressBar ─────────────────────────────────────────────────────

/**
 * ProgressBar — a thin blue bar with its label and per cent.
 *
 * @prop value / max  Fill = value ÷ max. Or pass `pct` directly (0–100).
 * @prop tone         live | warn | danger when the bar shows a status.
 * @prop color        Accepted from older pages, not used.
 */
export function ProgressBar({
  value,
  max = 100,
  pct: pctProp,
  label,
  tone = "brand",
  height = 8,
}: {
  value?: number;
  max?: number;
  pct?: number;
  label?: string;
  tone?: Tone | ModuleAccent;
  color?: string;
  height?: number;
}) {
  const raw = pctProp !== undefined ? pctProp : max > 0 ? ((value ?? 0) / max) * 100 : 0;
  const pct = Math.max(0, Math.min(100, Math.round(raw)));
  return (
    <div>
      {label !== undefined && (
        <div className="ftp-body" style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
          <span>{label}</span>
          <span className="ftp-num">{pct}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label ?? `${pct}%`}
        style={{ background: "var(--ftp-surface-2)", borderRadius: 4, height, overflow: "hidden" }}
      >
        <div style={{ background: TONE_FILL[tone] ?? "var(--ftp-brand)", height: "100%", width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── LoadingShell · ErrorBlock · EmptyState ──────────────────────────

/** LoadingShell — still grey rows while data loads. */
export function LoadingShell({ rows = 4 }: { rows?: number }) {
  const tk = useTranslations("kit");
  return (
    <div role="status" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="ftp-skeleton" aria-hidden style={{ height: 48, borderRadius: "var(--ftp-radius-tile)" }} />
      ))}
      <span className="sr-only">{tk("loading")}</span>
    </div>
  );
}

/** ErrorBlock — what went wrong in one sentence, with "Try again" when `onRetry` is given. */
export function ErrorBlock({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const tk = useTranslations("kit");
  return (
    <div role="alert" className="ftp-card ftp-body" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, padding: 16 }}>
      <AlertCircle size={16} aria-hidden style={{ color: "var(--ftp-danger)", flexShrink: 0 }} />
      <span style={{ flex: "1 1 200px" }}>{message ?? tk("loadError")}</span>
      {onRetry && (
        <ToolbarButton icon={RefreshCw} onClick={onRetry}>
          {tk("tryAgain")}
        </ToolbarButton>
      )}
    </div>
  );
}

/**
 * EmptyState — one honest sentence when there is nothing to show, and where
 * to look instead (`action`, a link to the official source).
 */
export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
  icon?: LucideIcon;
  emoji?: string;
}) {
  return (
    <div className="ftp-card" style={{ padding: 16 }}>
      <p className="ftp-title">{title}</p>
      {body && <p className="ftp-body ftp-prose" style={{ color: "var(--ftp-text-2)", marginTop: 2 }}>{body}</p>}
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  );
}

// ─── Chips · buttons · Toolbar ───────────────────────────────────────

/** One filter chip. */
export interface ChipItem {
  value: string;
  label: string;
  count?: number;
}

/** Chips — filter buttons; the chosen one has a blue border and blue text. */
export function Chips({
  items,
  value,
  onChange,
  label,
}: {
  items: ChipItem[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  const tk = useTranslations("kit");
  return (
    <div role="group" aria-label={label ?? tk("filter")} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.value)}
            className="ftp-chip"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 12px",
              borderRadius: "var(--ftp-radius-pill)",
              border: `1px solid ${active ? "var(--ftp-brand)" : "var(--ftp-border-control)"}`,
              boxShadow: active ? "inset 0 0 0 1px var(--ftp-brand)" : undefined,
              background: "var(--ftp-surface)",
              color: active ? "var(--ftp-brand-deep)" : "var(--ftp-text)",
              font: "inherit",
              fontSize: "var(--ftp-fs-14)",
              lineHeight: "20px",
              fontWeight: active ? 600 : 400,
              textAlign: "start",
              cursor: "pointer",
            }}
          >
            {item.label}
            {item.count !== undefined && <span className="tabular-nums" style={{ color: active ? "inherit" : "var(--ftp-text-2)" }}>{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

const BUTTON: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  maxWidth: "100%",
  borderRadius: "var(--ftp-radius-tile)",
  fontFamily: "var(--ftp-font-sans)",
  fontSize: "var(--ftp-fs-14)",
  lineHeight: "20px",
  textDecoration: "none",
};

/** A button, a link inside the site or a link out, all looking the same. */
function KitButton({
  className,
  style,
  children,
  href,
  external,
  download,
  onClick,
  type = "button",
  disabled,
  ariaLabel,
  expanded,
  pressed,
}: {
  className: string;
  style: React.CSSProperties;
  children: React.ReactNode;
  href?: string;
  external?: boolean;
  download?: boolean | string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  ariaLabel?: string;
  expanded?: boolean;
  pressed?: boolean;
}) {
  if (href && !disabled) {
    if (external || download || !/^[/#?]/.test(href)) {
      return (
        <a href={href} download={download} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} className={className} style={style} aria-label={ariaLabel}>
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={className} style={style} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={className}
      style={{ ...style, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}
      aria-label={ariaLabel}
      aria-expanded={expanded}
      aria-pressed={pressed}
    >
      {children}
    </button>
  );
}

/**
 * ToolbarButton — the quiet button: white, thin border. A link when `href`
 * is given. 36 px high, 44 px on touch (`.ftp-btn`).
 */
export function ToolbarButton({
  icon: Icon,
  children,
  ...rest
}: {
  icon?: LucideIcon;
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  download?: boolean | string;
  external?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  /** For a button that opens and closes something. */
  expanded?: boolean;
  /** For a button that is on or off. */
  pressed?: boolean;
}) {
  return (
    <KitButton
      {...rest}
      className="ftp-btn ftp-btn-secondary"
      style={{ ...BUTTON, padding: "6px 12px", fontWeight: 500 }}
    >
      {Icon && <Icon size={16} aria-hidden style={{ flexShrink: 0 }} />}
      {children}
    </KitButton>
  );
}

/**
 * PrimaryButton — the one main button of a view, filled blue. Everything
 * else is a ToolbarButton.
 *
 * @prop href / external  A link inside the site, or out in a new tab.
 * @prop type             Inside a form: "button" (default) | "submit".
 * @prop fullWidth        Stretch to the width of the parent.
 */
export function PrimaryButton({
  icon: Icon,
  children,
  fullWidth,
  ...rest
}: {
  icon?: LucideIcon;
  children: React.ReactNode;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  ariaLabel?: string;
  fullWidth?: boolean;
}) {
  return (
    <KitButton {...rest} className="ftp-btn ftp-btn-brand" style={{ ...BUTTON, width: fullWidth ? "100%" : undefined, padding: "8px 16px", fontWeight: 600 }}>
      {Icon && <Icon size={16} aria-hidden style={{ flexShrink: 0 }} />}
      {children}
    </KitButton>
  );
}

/** Toolbar — the row of quiet buttons at the end of a page (Share, Compare, CSV). */
export function Toolbar({ children, label }: { children: React.ReactNode; label?: string }) {
  const tp = useTranslations("page_kit");
  return (
    <div role="group" aria-label={label ?? tp("pageActions")} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 24 }}>
      {children}
    </div>
  );
}

// ─── SourcesFooter ───────────────────────────────────────────────────

/** One data source line in SourcesFooter. */
export interface SourceEntry {
  name: string;
  url?: string | null;
  licence?: string;
  frequency?: string;
}

/**
 * SourcesFooter — a closed "Sources" list for the end of a page.
 *
 * @prop methodologyHref Optional link to the methodology page.
 * @prop defaultOpen     Accepted from older pages; the list starts closed.
 */
export function SourcesFooter({
  sources,
  methodologyHref,
}: {
  sources: SourceEntry[];
  methodologyHref?: string;
  defaultOpen?: boolean;
}) {
  const tk = useTranslations("kit");
  if (!sources.length) return null;
  return (
    <details className="ftp-fold" style={{ marginTop: 32, borderTop: "1px solid var(--ftp-border)" }}>
      <summary>
        {tk("sources")} ({sources.length})
      </summary>
      <ul className="ftp-body" style={{ listStyle: "none", padding: 0, margin: "0 0 12px", display: "grid", gap: 6 }}>
        {sources.map((s, i) => (
          <li key={i}>
            {s.url ? (
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="ftp-source" style={{ fontSize: "inherit" }}>
                {s.name}
              </a>
            ) : (
              s.name
            )}
            {(s.licence || s.frequency) && <span style={{ color: "var(--ftp-text-2)" }}> · {[s.licence, s.frequency].filter(Boolean).join(" · ")}</span>}
          </li>
        ))}
      </ul>
      {methodologyHref && (
        <p className="ftp-body" style={{ marginBottom: 12 }}>
          <Link href={methodologyHref} className="ftp-source" style={{ fontSize: "inherit" }}>{tk("howComputed")}</Link>
        </p>
      )}
    </details>
  );
}

// ─── Older names, kept as thin wrappers ──────────────────────────────

/** ModuleHeader (old) → PageHeader. `liveTag` changes nothing: a page never says "Live" without a date. */
export function ModuleHeader({
  children,
  icon,
  title,
  titleLocal,
  description,
  backHref,
  freshness,
  source,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  backHref: string;
  liveTag?: boolean;
  children?: React.ReactNode;
  freshness?: { asOf?: string | Date | null; status?: FreshnessStatus; thresholdHours?: number };
  source?: { label: string; href?: string };
  titleLocal?: string;
  accent?: ModuleAccent;
}) {
  return <PageHeader icon={icon} title={title} titleLocal={titleLocal} description={description} backHref={backHref} freshness={freshness} source={source} actions={children} />;
}

/** StatCard (old) → StatTile. */
export function StatCard({
  label,
  value,
  sub,
  trend,
  asOf,
  unit,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: LucideIcon;
  accent?: string;
  trend?: "up" | "down" | "neutral";
  asOf?: string | Date | null;
  unit?: string;
}) {
  return <StatTile label={label} value={value} sub={sub} trend={trend} asOf={asOf} unit={unit} />;
}

/** SectionLabel (old) → SectionHeader. */
export function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return <SectionHeader title={children} action={action} />;
}

/** EmptyBlock (old) → EmptyState. */
export function EmptyBlock({ message, body, action }: { message?: string; icon?: string; body?: string; action?: React.ReactNode }) {
  const tp = useTranslations("page_kit");
  return <EmptyState title={message ?? tp("noDataYet")} body={body} action={action} />;
}

/** LiveBadge and LastUpdatedBadge (old) → FreshnessPill. */
export function LiveBadge({ asOf, status }: { asOf?: string | Date | null; status?: FreshnessStatus }) {
  return <FreshnessPill asOf={asOf} status={status} />;
}
export function LastUpdatedBadge({ lastUpdated }: { lastUpdated?: string | null }) {
  return <FreshnessPill asOf={lastUpdated} />;
}

/** LastUpdated — the date, with a refresh button when `onRefetch` is given. */
export function LastUpdated({ updatedAt, onRefetch }: { updatedAt?: string | null; onRefetch?: () => void }) {
  const tp = useTranslations("page_kit");
  if (!updatedAt) return null;
  return (
    <span className="ftp-body" style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <FreshnessPill asOf={updatedAt} />
      {onRefetch && <ToolbarButton icon={RefreshCw} onClick={onRefetch}>{tp("refresh")}</ToolbarButton>}
    </span>
  );
}

/** CacheBadge — "Cached", when a response came from the cache. */
export function CacheBadge({ fromCache }: { fromCache?: boolean }) {
  const tp = useTranslations("page_kit");
  return fromCache ? <span className="ftp-label">{tp("cached")}</span> : null;
}

const SEVERITY_TONE: Record<string, Tone> = { critical: "danger", high: "warn", low: "live" };

/** SeverityBadge — how serious an alert is, as a word. */
export function SeverityBadge({ severity }: { severity: string }) {
  return <Pill tone={SEVERITY_TONE[severity.toLowerCase()] ?? "neutral"}>{severity}</Pill>;
}

/** InfoCard — a Card with a title, an optional second line, a tag and a button. */
export function InfoCard({
  title,
  subtitle,
  badge,
  badgeTone = "neutral",
  children,
  action,
  href,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  badgeTone?: Tone;
  badgeColor?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  href?: string;
}) {
  return (
    <Card href={href}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <p className="ftp-title">{title}</p>
          {subtitle && <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{subtitle}</p>}
        </div>
        {badge && <Pill tone={badgeTone}>{badge}</Pill>}
        {action}
      </div>
      {children && <div style={{ marginTop: 8 }}>{children}</div>}
    </Card>
  );
}

/** AIInsightBanner — a summary written by AI from news, said so, with its sources. */
export function AIInsightBanner({
  headline,
  summary,
  sentiment,
  confidence,
  sourceUrls,
  createdAt,
}: {
  headline: string;
  summary: string;
  sentiment: "positive" | "negative" | "neutral";
  confidence: number;
  sourceUrls?: string[];
  createdAt?: string;
}) {
  const tp = useTranslations("page_kit");
  return (
    <Card style={{ marginBottom: 24 }}>
      <p className="ftp-label">
        {tp("aiSummary")} · {tp(`sentiment.${sentiment}`)} · {tp("confidence", { n: Math.round(confidence * 100) })}
      </p>
      <p className="ftp-title" style={{ marginTop: 2 }}>{headline}</p>
      <p className="ftp-body ftp-prose" style={{ marginTop: 2 }}>{summary}</p>
      <p style={{ margin: "6px 0 0", display: "flex", gap: "0 12px", flexWrap: "wrap" }}>
        <AsOfText asOf={createdAt} prefix={tp("written")} />
        {(sourceUrls ?? []).slice(0, 3).map((url, i) => (
          <SourcePill key={url} label={tp("sourceN", { n: i + 1 })} href={url} />
        ))}
      </p>
    </Card>
  );
}
