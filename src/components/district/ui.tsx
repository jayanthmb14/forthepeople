/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  District UI kit — design v7 "Hybrid" (docs/DESIGN-SYSTEM.md)
//
//  The shared pieces of every topic page. In short:
//    • White cards, one thin border, 12 px corners, no shadow.
//    • Every topic has one emoji and one colour (src/lib/design/hues.ts).
//      ModulePage sets the colour; the pieces read --hue, --hue-deep,
//      --hue-pop and --hue-tint. It marks icons, key numbers, edges, bars.
//    • Blue is for buttons and plain links. Green, amber and red are for a
//      status, always with an icon and a word.
//    • Nothing moves. Emoji mark topics only, never a heading or a sentence.
//    • Every figure carries its date or period. A missing figure is left
//      out: no "—", no made-up zero.
//
//  Props from older designs (accent, countUp, tinted, …) are still accepted
//  so pages keep compiling; they change nothing on screen.
// ═══════════════════════════════════════════════════════════════════════
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getModuleMeta, hueClass, moduleFromPath } from "@/lib/design/hues";
import { scriptLang } from "@/lib/utils/script-lang";
import { calendarDaysAgoIST } from "@/lib/utils/timeAgo";
import { useTranslations } from "next-intl";
import { useFormat, useModuleText } from "@/i18n/client";
import { formatDate } from "@/i18n/format-date";
import { AlertTriangle, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, ChevronRight, Clock, ExternalLink, Info, Lightbulb, Minus, RefreshCw } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FIRST_ROWS, firstRows, hasFigure, headerAge, initialsOf, splitFigures } from "./kit-logic";
import StaleDataNotice from "./shell/StaleDataNotice";
import { useHydrated } from "@/hooks/useHydrated";
import { useClientNow } from "@/hooks/useClientNow";

// ─── Types and small helpers ─────────────────────────────────────────

/** Status words. Only live, warn and danger have a colour. */
export type Tone = "brand" | "live" | "warn" | "danger" | "features" | "support" | "neutral";

/** Older pages name an accent; the topic decides the colour, so it changes nothing. */
export type ModuleAccent =
  | "brand" | "blue" | "teal" | "wheat" | "amber" | "purple"
  | "coral" | "pink" | "forest-green" | "slate" | "indigo";

/** Freshness status as returned by /api/data/freshness. */
export type FreshnessStatus = "green" | "amber" | "red" | "unknown";

/** A status chip: words on a light tint of the same colour, with an icon. */
const TONE_CHIP: Record<Tone, { bg: string; border: string; text: string; icon?: LucideIcon }> = {
  live: { bg: "var(--ftp-live-tint)", border: "color-mix(in srgb, var(--ftp-live) 30%, transparent)", text: "var(--ftp-live-text)", icon: CheckCircle2 },
  warn: { bg: "var(--ftp-warn-tint)", border: "var(--ftp-warn-border)", text: "var(--ftp-warn-text)", icon: Clock },
  danger: { bg: "var(--ftp-danger-tint)", border: "color-mix(in srgb, var(--ftp-danger) 30%, transparent)", text: "var(--ftp-danger)", icon: AlertTriangle },
  brand: { bg: "var(--hue-tint)", border: "color-mix(in srgb, var(--hue) 25%, transparent)", text: "var(--hue-deep)" },
  features: { bg: "var(--hue-tint)", border: "color-mix(in srgb, var(--hue) 25%, transparent)", text: "var(--hue-deep)" },
  support: { bg: "var(--ftp-support-tint)", border: "var(--ftp-support-border)", text: "var(--ftp-support)" },
  neutral: { bg: "var(--ftp-surface-2)", border: "var(--ftp-border)", text: "var(--ftp-text-2)" },
};

/** Fill of a bar: the topic colour, or the status colour when it shows a status. */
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

/** Exact India time for tooltips: "12 Sep 2026, 14:05 IST"; in Kannada and
 *  Hindi "12 ಸೆಪ್ಟೆಂಬರ್ 2026, ಮಧ್ಯಾಹ್ನ 2:05", without the English zone name. */
export function formatIST(value: string | Date | null | undefined, intl = "en-IN"): string | null {
  const d = toDate(value);
  if (!d) return null;
  const text = formatDate(d, intl, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  });
  return intl.startsWith("en") ? `${text} IST` : text;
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
 * Pill — a short status word or tag on a light tint.
 *
 * @prop tone  live (green), warn (amber) and danger (red) bring their own icon;
 *             brand is the topic colour; neutral is grey.
 * @prop icon  Lucide icon before the word; `null` for none.
 * @prop dot / pulse  Accepted from older pages, not drawn.
 */
export function Pill({
  tone = "neutral",
  icon,
  title,
  children,
  style,
}: {
  tone?: Tone;
  icon?: LucideIcon | null;
  dot?: boolean;
  pulse?: boolean;
  title?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  const look = TONE_CHIP[tone];
  const Icon = icon === undefined ? look.icon : icon;
  return (
    <span
      title={title}
      style={{
        display: "inline-flex",
        verticalAlign: "middle",
        alignItems: "center",
        gap: 5,
        maxWidth: "100%",
        padding: "3px 9px",
        borderRadius: 14,
        border: `1px solid ${look.border}`,
        background: look.bg,
        color: look.text,
        fontSize: "var(--ftp-fs-13)",
        lineHeight: "18px",
        fontWeight: 600,
        textAlign: "start",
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
    <span title={text.exact} style={{ fontSize: "inherit" }}>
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
      <span title={d ? t("fetched", { time: formatIST(d, f.intl) ?? "" }) : undefined} style={{ fontSize: "var(--ftp-fs-13)", lineHeight: "18px", color: "inherit" }}>
        {pre ? `${pre} ` : ""}
        {label}
      </span>
    );
  }
  if (!d) return null;
  return (
    <span title={t("exact", { time: formatIST(d, f.intl) ?? "" })} suppressHydrationWarning style={{ fontSize: "var(--ftp-fs-13)", lineHeight: "18px", color: "inherit" }}>
      {pre} {shortDate(d, f.intl)}
    </span>
  );
}

/** AsOfPeriod — shorthand for `<AsOfText period=… />`. */
export function AsOfPeriod({ period, prefix = "As of" }: { period: string; prefix?: string }) {
  return <AsOfText period={period} prefix={prefix} />;
}

/** CountUp — shows the number. The name is old: nothing counts up. */
export function CountUp({ value }: { value: string | number }) {
  return <>{value}</>;
}

// ─── ModulePage · PageHeader · SimpleWords ───────────────────────────

/** The topic of the open page and the class that sets its colour. */
export function useTopicHue(): string {
  return hueClass(moduleFromPath(usePathname()));
}

/** The frame of every topic page: centred, at most 1120 px, in the topic's colour (docs/LAYOUT.md). */
export function ModulePage({ children, className }: { children: React.ReactNode; className?: string }) {
  const hue = useTopicHue();
  return <div className={`module-page ftp-module-page ${hue}${className ? ` ${className}` : ""}`}>{children}</div>;
}

/** A sentence with its key figures in bold. Text that a page already marked up is left as it is. */
function withFigures(node: React.ReactNode): React.ReactNode {
  if (typeof node === "string") {
    return splitFigures(node).map((part, i) => (part.figure ? <strong key={i}>{part.text}</strong> : part.text));
  }
  if (Array.isArray(node) && node.every((n) => typeof n === "string" || typeof n === "number")) return withFigures(node.join(""));
  return node;
}

/**
 * SimpleWords — "In simple words": the answer of the page in one to three
 * short sentences, a light bulb before it. PageHeader draws it from
 * `description` on a topic's own page; other pages may use it directly.
 *
 * @prop title  Another heading than "In simple words".
 * @prop icon   Another icon than the light bulb.
 */
export function SimpleWords({ children, title, icon: Icon = Lightbulb, className }: { children: React.ReactNode; title?: React.ReactNode; icon?: LucideIcon; className?: string }) {
  const tk = useTranslations("kit");
  return (
    <div role="note" className={`ftp-card ftp-edge-left ftp-answer${className ? ` ${className}` : ""}`}>
      <span className="ftp-icon-chip" aria-hidden>
        <Icon size={18} />
      </span>
      <p className="ftp-answer-title">{title ?? tk("inSimpleWords")}</p>
      <p className="ftp-answer-text">{withFigures(children)}</p>
    </div>
  );
}

/**
 * PageHeader — a white card with the topic's colour at its left edge: emoji,
 * title, one line that says what the page shows, then the date and the source.
 *
 * On a topic's own page the title and that line come from the dictionary, so
 * the menu, the title and the browser title match; `description`, the answer
 * of the page, stands under the card in "In simple words". On every other
 * page `description` is the line under the title.
 *
 * @prop title       Page title (the one h1).
 * @prop titleLocal  Name in the local script, from the dictionary.
 * @prop description The answer in one to three short sentences. Figures in a
 *                   plain string become bold; <strong> in marked-up text stays.
 * @prop freshness   { asOf, maxAgeDays? }. Older than `maxAgeDays`: the date
 *                   chip turns amber and says how old. `asOf: null`: it says
 *                   that the source gives no date. `undefined`: still loading.
 * @prop source      { label, href? } — the source chip.
 * @prop actions     Buttons, under the chips.
 * @prop icon / emoji  The chip before the title; default the topic's emoji.
 * @prop accent      Accepted from older pages, not used.
 */
export function PageHeader({
  icon: Icon,
  emoji,
  title,
  titleLocal,
  description,
  backHref,
  backLabel,
  freshness,
  source,
  actions,
  about: aboutLine,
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
  /** null: no line about the topic, where the page has nothing of what it names. */
  about?: null;
  accent?: ModuleAccent;
  emoji?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("kit");
  const tp = useTranslations("page_kit");
  const mt = useModuleText();
  const pathname = usePathname();
  const slug = moduleFromPath(pathname);
  // /<locale>/<state>/<district>/<topic> is a topic's own page.
  const depth = (pathname ?? "").split("/").filter(Boolean).length;
  const meta = slug === "overview" ? null : getModuleMeta(slug);
  const ownPage = depth === 4 && Boolean(meta);
  const showBack = Boolean(backHref) && !ownPage;
  const back = !backLabel || backLabel === "Back to overview" || backLabel === "Back to Overview" ? t("backToOverview") : backLabel;
  const shownTitle = ownPage || (meta && title === meta.label) ? mt.label(slug) : title;
  const shownLocal = titleLocal && titleLocal !== shownTitle ? titleLocal : undefined;
  const about = meta ? mt.description(slug) : undefined;
  const general = !description || description === meta?.description || description === about;
  const line = aboutLine === null ? undefined : ownPage || (general && description) ? about : description;
  const answer = ownPage && !general ? description : null;
  const chip = emoji ?? meta?.emoji;
  const hue = meta ? hueClass(slug) : "";

  const now = useClientNow();
  const asOf = toDate(freshness?.asOf);
  const daysOld = asOf && (now ? calendarDaysAgoIST(asOf, now) : 0);
  const age = headerAge({ given: freshness?.asOf, daysOld, maxAgeDays: freshness?.maxAgeDays });

  return (
    <>
      <header className={`ftp-page-header ${hue}`} data-topic={ownPage ? "" : undefined}>
        {showBack && backHref && (
          <Link href={backHref} className="ftp-page-back">
            <ArrowLeft size={16} aria-hidden />
            {back}
          </Link>
        )}
        <div className="ftp-card ftp-edge-left ftp-page-card">
          {(chip || Icon) && (
            <span className="ftp-icon-chip ftp-page-chip" aria-hidden>
              {chip ? <span className="ftp-emoji">{chip}</span> : Icon ? <Icon size={22} /> : null}
            </span>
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
          {line && <p className="ftp-page-desc">{line}</p>}
          {/* The age is said once: by the date chip, or else by the topic's freshness record. */}
          <div className="ftp-page-meta">
            {asOf && (
              <span className="ftp-fact" data-tone={age === "old" ? "late" : undefined}>
                <Clock size={14} aria-hidden />
                <span>
                  {age === "old" ? (
                    <>
                      <AsOfText asOf={asOf} /> · <strong>{tp("daysOld", { days: daysOld ?? 0 })}</strong>
                    </>
                  ) : (
                    <FreshnessPill asOf={asOf} status={freshness?.status} thresholdHours={freshness?.thresholdHours} />
                  )}
                </span>
              </span>
            )}
            {age === "unknown" && (
              <span className="ftp-fact">
                <Info size={14} aria-hidden />
                <span>{tp("unknownDate")}</span>
              </span>
            )}
            {source && <SourceChip label={source.label} href={source.href} />}
            {ownPage && age === "record" && <StaleDataNotice />}
          </div>
          {(actions || children) && (
            <div className="ftp-page-actions">
              {actions}
              {children}
            </div>
          )}
        </div>
      </header>
      {answer && <SimpleWords className={hue}>{answer}</SimpleWords>}
    </>
  );
}

/** The source of a page as a chip in its header; opens the source in a new tab. */
function SourceChip({ label, href }: { label: string; href?: string }) {
  const t = useTranslations("kit");
  const chip = (
    <span className="ftp-fact">
      <span>{label}</span>
      {href && <ExternalLink size={14} aria-hidden />}
    </span>
  );
  if (!href) return chip;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="ftp-fact-link" title={t("sourceTitle", { label })}>
      {chip}
    </a>
  );
}

// ─── StatTile · StatStrip ────────────────────────────────────────────

/**
 * StatTile — one key figure: icon and label, a big number in the topic
 * colour with its unit, then one small note, its date or its period.
 * A tile without a figure ("—", empty) is not drawn.
 *
 * @prop label       Short name of the figure.
 * @prop value       The figure, already formatted.
 * @prop unit        Unit after the value ("%", "mm", "₹ Cr").
 * @prop sub         One line under it.
 * @prop asOf / asOfPeriod  Date or period ("Census 2011").
 * @prop trend       up | down | neutral — an arrow with words for screen readers.
 * @prop source      { label, href? }.
 * @prop icon        Small line icon that says what is counted (Users, Droplets).
 *                   Give it to every tile of a row or to none.
 * @prop emoji / countUp  Accepted from older pages, not used.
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
  icon: Icon,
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
    <div className="ftp-card" style={{ padding: "14px 16px", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: Icon ? 28 : undefined }}>
        {Icon && (
          <span className="ftp-icon-chip" aria-hidden style={{ width: 28, height: 28, borderRadius: 8 }}>
            <Icon size={16} />
          </span>
        )}
        <p className="ftp-label">{label}</p>
      </div>
      <p style={{ margin: "4px 0 0", display: "flex", alignItems: "baseline", gap: "0 6px", flexWrap: "wrap" }}>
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
      {action && <div style={{ display: "flex", alignItems: "center", gap: 8, marginBlock: -10 }}>{action}</div>}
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
 * link and its border takes the topic colour under the pointer.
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

// ─── IconChip · PictureCard · Initials · PersonCard ──────────────────

/** IconChip — a small line icon (or an emoji) on a tile in the topic colour. */
export function IconChip({ icon: Icon, emoji, size = 32, hue }: { icon?: LucideIcon; emoji?: string; size?: number; hue?: string }) {
  return (
    <span className={`ftp-icon-chip${hue ? ` ${hueClass(hue)}` : ""}`} aria-hidden style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), fontSize: Math.round(size * 0.52), lineHeight: 1 }}>
      {emoji ? <span className="ftp-emoji">{emoji}</span> : Icon ? <Icon size={Math.round(size * 0.55)} /> : null}
    </span>
  );
}

/** MoreLink — "View all →" to the page behind a card. */
export function MoreLink({ href, children, ariaLabel }: { href: string; children?: React.ReactNode; ariaLabel?: string }) {
  const tp = useTranslations("page_kit");
  return (
    <Link href={href} className="ftp-more" aria-label={ariaLabel}>
      {children ?? tp("viewAll")}
      <ArrowRight size={16} aria-hidden />
    </Link>
  );
}

/**
 * PictureCard — a white card with a line of the topic colour on top: icon,
 * name, "View all", then one picture or a few rows.
 *
 * @prop topic   Topic slug ("water") or hue name: sets colour and emoji.
 *               Without it the card takes the colour of the page.
 * @prop icon    A line icon instead of the topic's emoji.
 * @prop mark    A drawing instead of the icon.
 * @prop href    Where "View all" goes; `more` replaces its words.
 */
export function PictureCard({
  topic,
  icon,
  mark,
  title,
  href,
  more,
  children,
  className,
  style,
}: {
  topic?: string;
  icon?: LucideIcon;
  mark?: React.ReactNode;
  title: string;
  href?: string;
  more?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const tp = useTranslations("page_kit");
  const Heading = React.useContext(HeadingLevel) === 3 ? "h3" : "h2";
  const emoji = topic && !icon ? getModuleMeta(topic)?.emoji : undefined;
  return (
    <section className={["ftp-card ftp-edge-top ftp-pcard", topic && hueClass(topic), className].filter(Boolean).join(" ")} style={style}>
      <div className="ftp-pcard-head">
        {mark ?? ((icon || emoji) && <IconChip icon={icon} emoji={emoji} size={36} />)}
        <Heading>{title}</Heading>
        {href && <MoreLink href={href} ariaLabel={typeof more === "string" || !more ? `${more ?? tp("viewAll")}: ${title}` : undefined}>{more}</MoreLink>}
      </div>
      {children}
    </section>
  );
}

/** Initials — the first letters of a person's name in a circle; the name stands beside it. */
export function Initials({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <span className="ftp-initials" aria-hidden style={size === 44 ? undefined : { width: size, height: size, fontSize: Math.max(13, Math.round(size * 0.36)) }}>
      {initialsOf(name)}
    </span>
  );
}

/**
 * PersonCard — one person: initials, what they are, name, one line more.
 *
 * @prop role     What the person is, first, as people look for it ("MLA, Mandya").
 * @prop line     One line under the name: party, constituency, since when.
 * @prop onOpen   Opens the person's DetailSheet; `href` makes it a link instead.
 * @prop hint     "See details", already translated; without it a card that
 *                opens something ends in an arrow.
 * @prop chosen   The card the reader asked for: in the topic colour.
 */
export function PersonCard({
  name,
  nameLang,
  role,
  roleLang,
  line,
  onOpen,
  href,
  hint,
  chosen,
}: {
  name: string;
  nameLang?: string;
  role?: React.ReactNode;
  roleLang?: string;
  line?: React.ReactNode;
  onOpen?: () => void;
  href?: string;
  hint?: string;
  chosen?: boolean;
}) {
  const style: React.CSSProperties | undefined = chosen ? { background: "var(--hue-tint)", boxShadow: "inset 0 0 0 2px var(--hue)" } : undefined;
  const inner = (
    <>
      <Initials name={name} />
      <span style={{ display: "flex", flexDirection: "column", flex: "1 1 auto", minWidth: 0, gap: 2 }}>
        {role && <span lang={roleLang} className="ftp-label">{role}</span>}
        <span lang={nameLang} className="ftp-title">{name}</span>
        {line && <span className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{line}</span>}
        {hint && <span className="ftp-tap-hint">{hint}</span>}
      </span>
      {!hint && (onOpen || href) && <ChevronRight size={16} aria-hidden style={{ flexShrink: 0, alignSelf: "center", color: "var(--ftp-text-2)" }} />}
    </>
  );
  if (onOpen) return <button type="button" onClick={onOpen} aria-haspopup="dialog" className="ftp-card ftp-card-link ftp-person" style={style}>{inner}</button>;
  if (href) return <Link href={href} className="ftp-card ftp-card-link ftp-person" style={style}>{inner}</Link>;
  return <div className="ftp-card ftp-person" style={style}>{inner}</div>;
}

// ─── Show all N ──────────────────────────────────────────────────────

/** The button under a shortened list: "Show all 24" / "Show fewer". */
export function ShowAllButton({ expanded, total, label, onToggle }: { expanded: boolean; total: number; label?: string; onToggle: () => void }) {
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
        {expanded ? t("showLess") : (label ?? t("showAll", { n: f.number(total) }))}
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
 * `button` is null when the list is short enough to show whole. `label`
 * replaces "Show all 24" where the number alone does not say of what.
 */
export function useShowAll<T>(rows: readonly T[], first: number = FIRST_ROWS, label?: string): { rows: readonly T[]; button: React.ReactNode } {
  const [expanded, setExpanded] = React.useState(false);
  const { shown, folds } = firstRows(rows, expanded, first);
  return {
    rows: shown,
    button: folds ? <ShowAllButton expanded={expanded} total={rows.length} label={label} onToggle={() => setExpanded((v) => !v)} /> : null,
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
 * ProgressBar — a bar in the topic colour with its label and per cent.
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
        style={{ background: "var(--hue-tint)", borderRadius: 4, height, overflow: "hidden" }}
      >
        <div style={{ background: TONE_FILL[tone] ?? "var(--hue)", height: "100%", width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── LoadingShell · ErrorBlock · EmptyState ──────────────────────────

/** LoadingShell — while data loads: white cards with the grey shape of an icon and two lines. Still. */
export function LoadingShell({ rows = 4 }: { rows?: number }) {
  const tk = useTranslations("kit");
  return (
    <div role="status" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="ftp-card" aria-hidden style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" }}>
          <span className="ftp-skeleton" style={{ flexShrink: 0, width: 36, height: 36, borderRadius: 11 }} />
          <span style={{ display: "grid", flex: "1 1 auto", gap: 8 }}>
            <span className="ftp-skeleton" style={{ height: 12, width: "min(240px, 60%)", borderRadius: 6 }} />
            <span className="ftp-skeleton" style={{ height: 10, width: "min(380px, 90%)", borderRadius: 5 }} />
          </span>
        </div>
      ))}
      <span className="sr-only">{tk("loading")}</span>
    </div>
  );
}

/** ErrorBlock — what went wrong in one sentence, with "Try again" when `onRetry` is given. */
export function ErrorBlock({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const tk = useTranslations("kit");
  return (
    <div role="alert" className="ftp-card ftp-body" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12, padding: 16 }}>
      <IconChip icon={AlertTriangle} hue="amber" />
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
  icon: Icon = Info,
}: {
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
  icon?: LucideIcon;
  emoji?: string;
}) {
  return (
    <div className="ftp-card" style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: 16 }}>
      <IconChip icon={Icon} />
      <div style={{ minWidth: 0, paddingTop: 4 }}>
        <p className="ftp-title">{title}</p>
        {body && <p className="ftp-body ftp-prose" style={{ color: "var(--ftp-text-2)", marginTop: 2 }}>{body}</p>}
        {action && <div style={{ marginTop: 12 }}>{action}</div>}
      </div>
    </div>
  );
}

// ─── Chips · buttons · Toolbar ───────────────────────────────────────

/** One filter chip. */
export interface ChipItem {
  value: string;
  label: string;
  count?: number;
  icon?: LucideIcon;
  /** A drawing before the word, instead of `icon`. */
  media?: React.ReactNode;
}

/** Chips — filter buttons; the chosen one takes the topic colour. */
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
              border: `1px solid ${active ? "var(--hue)" : "var(--ftp-border-control)"}`,
              boxShadow: active ? "inset 0 0 0 1px var(--hue)" : undefined,
              background: active ? "var(--hue-tint)" : "var(--ftp-surface)",
              color: active ? "var(--hue-deep)" : "var(--ftp-text)",
              font: "inherit",
              fontSize: "var(--ftp-fs-14)",
              lineHeight: "20px",
              fontWeight: active ? 600 : 400,
              textAlign: "start",
              cursor: "pointer",
            }}
          >
            {item.media ?? (item.icon && <item.icon size={16} aria-hidden style={{ flexShrink: 0 }} />)}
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
 * @prop danger           Emergency red: only for calling 112.
 */
export function PrimaryButton({
  icon: Icon,
  children,
  fullWidth,
  danger,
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
  danger?: boolean;
}) {
  return (
    <KitButton {...rest} className={danger ? "ftp-btn ftp-btn-brand ftp-btn-danger" : "ftp-btn ftp-btn-brand"} style={{ ...BUTTON, width: fullWidth ? "100%" : undefined, padding: "8px 16px", fontWeight: 600 }}>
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
    <details className="ftp-fold" style={{ marginTop: 32 }}>
      <summary>
        {tk("sources")} ({sources.length})
      </summary>
      <ul className="ftp-fold-body" style={{ listStyle: "none", margin: 0, display: "grid", gap: 6 }}>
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
  icon,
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
  return <StatTile label={label} value={value} sub={sub} trend={trend} asOf={asOf} unit={unit} icon={icon} />;
}

/** SectionLabel (old) → SectionHeader. */
export function SectionLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return <SectionHeader title={children} action={action} />;
}
