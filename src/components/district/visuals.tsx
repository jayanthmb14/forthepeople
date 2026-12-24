/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Charts and simple figures of the district UI kit (design v6,
// docs/DESIGN-SYSTEM.md). One blue, grey for the comparison, nothing moves.
// Every picture has its meaning in words beside it.
//
//    Explainer    the answer in one or two plain sentences
//    Pictogram    "8 of every 10" as a row of blocks, with the sentence
//    Gauge / WaterTank  a per cent, its bar and its name
//    ChartCard    the frame of every chart: title, takeaway, table view,
//                 text version, date and source
//    ChartGradients / chartTooltipStyle / CHART_AXIS — the Recharts look
//    HowItWorks   numbered steps
//    CountdownBar how much of a wait has passed
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { AsOfText, HeadingLevel, SourcePill, ToolbarButton } from "@/components/district/ui";
import { calmChart, readsAsText } from "./kit-logic";

/** Explainer — the answer in plain words. A `title` other than the old
 *  default "In simple words" is shown in bold above it. */
export function Explainer({ children, title }: { children: React.ReactNode; emoji?: string; icon?: LucideIcon; title?: string }) {
  const tk = useTranslations("kit");
  const heading = title && title !== "In simple words" && title !== tk("inSimpleWords") ? title : null;
  return (
    <div className="ftp-answer" style={{ margin: "0 0 24px", maxWidth: "72ch" }}>
      {heading && <p className="ftp-title">{heading}</p>}
      <p style={{ margin: 0, fontSize: "var(--ftp-fs-16)", lineHeight: "24px", color: "var(--ftp-text)" }}>{children}</p>
    </div>
  );
}

/**
 * Pictogram — a share as a row of equal blocks, the first `filled` in blue
 * (8.2 fills a fifth of the ninth), with the sentence under it.
 *
 * @prop icon / emoji / size  Accepted from older pages, not drawn.
 */
export function Pictogram({
  filled,
  total = 10,
  label,
}: {
  filled: number;
  total?: number;
  icon?: LucideIcon;
  emoji?: string;
  label: string;
  size?: number;
}) {
  const count = Math.max(1, Math.round(total));
  const f = Math.max(0, Math.min(count, filled));
  return (
    <figure style={{ margin: 0 }}>
      <div aria-hidden style={{ display: "flex", gap: count > 20 ? 1 : 3, maxWidth: 360 }}>
        {Array.from({ length: count }).map((_, i) => (
          <span key={i} style={{ flex: 1, minWidth: 0, height: 16, borderRadius: 2, background: "var(--ftp-border)", overflow: "hidden" }}>
            <span style={{ display: "block", height: "100%", width: `${Math.max(0, Math.min(1, f - i)) * 100}%`, background: "var(--ftp-brand)" }} />
          </span>
        ))}
      </div>
      <figcaption className="ftp-body" style={{ marginTop: 8 }}>{label}</figcaption>
    </figure>
  );
}

/** A per cent: the figure, its bar, its name. */
function PercentFigure({ pct, label, width, spoken }: { pct: number; label: string; width?: number; spoken?: string }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <figure style={{ margin: 0, width: "100%", maxWidth: width ?? 320, minWidth: 0 }}>
      <p className="ftp-stat-value" style={{ margin: 0 }}>{Math.round(p)}%</p>
      <div aria-hidden style={{ height: 8, margin: "4px 0 6px", borderRadius: 4, background: "var(--ftp-border)", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${p}%`, background: "var(--ftp-brand)" }} />
      </div>
      <figcaption className="ftp-label" style={{ fontWeight: 400 }}>
        {label}
        {spoken && <span className="sr-only">: {spoken}</span>}
      </figcaption>
    </figure>
  );
}

/** Gauge — a value from 0 to 100 with its name. `size` is accepted, not used. */
export function Gauge({ value, label, caption }: { value: number; label: string; caption?: string; size?: number }) {
  const tKit = useTranslations("kit");
  return <PercentFigure pct={value} label={caption ?? label} spoken={tKit("outOf100", { n: Math.round(Math.max(0, Math.min(100, value))) })} />;
}

/** WaterTank — how full something is. `height` is accepted, not used. */
export function WaterTank({ pct, label, width }: { pct: number; label: string; width?: number; height?: number }) {
  return <PercentFigure pct={pct} label={label} width={width === undefined ? undefined : Math.max(width, 96)} />;
}

// ─── Charts ──────────────────────────────────────────────────────────

/** Axis tick style for every Recharts chart. */
export const CHART_AXIS = { fontSize: 13, fill: "var(--ftp-text-2)", fontFamily: "var(--ftp-font-sans)" } as const;

/** Every chart draws in the one blue, whatever page it sits on. */
export const CHART_HUE_CLASS = "ftp-hue-blue";

/** Tooltip box for every Recharts chart. */
export const chartTooltipStyle: React.CSSProperties = {
  background: "var(--ftp-surface)",
  border: "1px solid var(--ftp-border-strong)",
  borderRadius: "var(--ftp-radius-tile)",
  fontSize: 13,
  lineHeight: "18px",
  fontFamily: "var(--ftp-font-sans)",
  color: "var(--ftp-text)",
  padding: "8px 12px",
};

/** The comparison series: a grey that is at least 3:1 on white. */
export const CHART_MUTED = "color-mix(in srgb, var(--ftp-text-2) 68%, var(--ftp-surface))";

/**
 * ChartGradients — flat fills, named as charts expect them: "ftpHueFill" and
 * "ftpHueFillH" for bars, "ftpHueArea" under a line, "ftpMutedFill" for the
 * comparison. Put it inside the Recharts chart.
 */
export function ChartGradients() {
  const flat = (id: string, color: string, opacity = 1) => (
    <linearGradient id={id}>
      <stop stopColor={color} stopOpacity={opacity} />
    </linearGradient>
  );
  return (
    <defs>
      {flat("ftpHueFill", "var(--hue)")}
      {flat("ftpHueFillH", "var(--hue)")}
      {flat("ftpHueArea", "var(--hue)", 0.12)}
      {flat("ftpMutedFill", CHART_MUTED)}
    </defs>
  );
}

type ChartRow = { label: string; value: React.ReactNode };

function ChartTable({ caption, rows }: { caption: string; rows: ChartRow[] }) {
  return (
    <table className="ftp-body" style={{ width: "100%", borderCollapse: "collapse" }}>
      <caption className="sr-only">{caption}</caption>
      <tbody>
        {rows.map((r, i) => (
          <tr key={`${r.label}-${i}`} style={{ borderTop: i ? "1px solid var(--ftp-border)" : undefined }}>
            <th scope="row" style={{ textAlign: "start", fontWeight: 400, padding: "8px 12px 8px 0" }}>{r.label}</th>
            <td className="ftp-num" style={{ textAlign: "end", padding: "8px 0" }}>{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * ChartCard — the frame of every chart.
 *
 * Screen readers get the title as a heading, each Recharts drawing as one
 * image named by the title and described by the takeaway, and the rows of
 * `table` as a real table after it. Text and links beside the drawing stay
 * readable. The drawing is not a keyboard stop. The heading is an
 * h3 inside a Section and an h2 elsewhere, so no level is skipped.
 *
 * @prop units   What the numbers are ("Lakh rupees").
 * @prop simple  The takeaway in one sentence.
 * @prop table   [{ label, value }] for "Table view" and the text version.
 *               Every drawn chart needs it.
 * @prop legend  [{ label, swatch }] when there are two series.
 */
export function ChartCard({
  title,
  units,
  simple,
  source,
  asOf,
  asOfPeriod,
  table,
  legend,
  children,
}: {
  title: string;
  emoji?: string;
  units?: string;
  simple?: React.ReactNode;
  source?: { label: string; href?: string };
  asOf?: string | Date | null;
  asOfPeriod?: string;
  table?: ChartRow[] | React.ReactNode;
  legend?: Array<{ label: string; swatch: string }>;
  children: React.ReactNode;
}) {
  const tk = useTranslations("kit");
  const id = React.useId();
  const Heading = React.useContext(HeadingLevel) === 3 ? "h3" : "h2";
  const [asTable, setAsTable] = React.useState(false);
  // Lists drawn as HTML already read well; only the drawing itself becomes an
  // image, not what stands beside it (a source link would be lost). The page
  // or a part of it draws the chart, some of them later, so it is found in the DOM.
  const [isDrawing, setIsDrawing] = React.useState(false);
  const described = Boolean(simple);
  const frame = React.useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return;
      const name = () => {
        const drawings = el.querySelectorAll(".recharts-responsive-container");
        drawings.forEach((d) => {
          d.setAttribute("role", "img");
          d.setAttribute("aria-labelledby", `${id}t`);
          if (described) d.setAttribute("aria-describedby", `${id}s`);
        });
        setIsDrawing(drawings.length > 0);
      };
      name();
      const late = new MutationObserver(name);
      late.observe(el, { childList: true, subtree: true });
      return () => late.disconnect();
    },
    [id, described],
  );
  const rows = Array.isArray(table) ? (table as ChartRow[]) : null;
  const hasTable = rows ? rows.length > 0 : Boolean(table);
  return (
    <figure className={`ftp-card ${CHART_HUE_CLASS}`} aria-labelledby={`${id}t`} style={{ margin: 0, padding: 16, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <div style={{ minWidth: 0, flex: "1 1 200px" }}>
          <Heading id={`${id}t`} className="ftp-title">{title}</Heading>
          {simple && <p id={`${id}s`} className="ftp-body" style={{ marginTop: 2 }}>{simple}</p>}
          {units && <p className="ftp-label" style={{ marginTop: 2, fontWeight: 400 }}>{units}</p>}
        </div>
        {hasTable && (
          <ToolbarButton onClick={() => setAsTable((x) => !x)} pressed={asTable} ariaLabel={`${tk("tableView")}: ${title}`}>
            {tk("tableView")}
          </ToolbarButton>
        )}
      </div>
      {legend && legend.length > 0 && !asTable && (
        <ul className="ftp-label" style={{ listStyle: "none", padding: 0, display: "flex", gap: "4px 16px", flexWrap: "wrap", marginTop: 8, fontWeight: 400 }}>
          {legend.map((l) => (
            <li key={l.label} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span aria-hidden style={{ width: 12, height: 12, borderRadius: 2, background: l.swatch, flexShrink: 0 }} />
              {l.label}
            </li>
          ))}
        </ul>
      )}
      <div style={{ marginTop: 12 }}>
        {asTable && hasTable ? (
          rows ? <ChartTable caption={title} rows={rows} /> : (table as React.ReactNode)
        ) : (
          <>
            <div ref={frame}>{calmChart(children)}</div>
            {isDrawing && rows && readsAsText(rows.length) && (
              <div className="sr-only">
                <ChartTable caption={title} rows={rows} />
              </div>
            )}
          </>
        )}
      </div>
      {(source || asOf || asOfPeriod) && (
        <p style={{ display: "flex", alignItems: "baseline", gap: "0 8px", flexWrap: "wrap", margin: "12px 0 0" }}>
          {(asOf || asOfPeriod) && <AsOfText asOf={asOf} period={asOfPeriod} />}
          {source && <SourcePill label={source.label} href={source.href} />}
        </p>
      )}
    </figure>
  );
}

// ─── HowItWorks · CountdownBar ───────────────────────────────────────

/** HowItWorks — three to five numbered steps. `icon` and `emoji` are not drawn. */
export function HowItWorks({
  title,
  steps,
}: {
  title?: React.ReactNode;
  steps: { icon?: LucideIcon; emoji?: string; title: React.ReactNode; body?: React.ReactNode }[];
}) {
  if (steps.length === 0) return null;
  return (
    <div>
      {title && <p className="ftp-how-title">{title}</p>}
      <ol className="ftp-how-steps">
        {steps.map((s, i) => (
          <li key={i} className="ftp-how-step">
            <span className="ftp-how-num" aria-hidden>{i + 1}.</span>
            <span className="ftp-how-step-title">{s.title}</span>
            {s.body && <span className="ftp-how-step-body">{s.body}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * CountdownBar — how much of a wait (exam, election, deadline) has passed.
 * The words come from the page, already translated.
 *
 * @prop start   When the wait began, such as the notification date.
 * @prop target  The day it ends.
 */
export function CountdownBar({
  start,
  target,
  label,
  sub,
}: {
  start: Date | string;
  target: Date | string;
  label: React.ReactNode;
  sub?: React.ReactNode;
}) {
  const s = new Date(start).getTime();
  const e = new Date(target).getTime();
  // eslint-disable-next-line react-hooks/purity -- a countdown is relative to now by definition
  const now = Date.now();
  // Whole per cent: the server and the browser render a moment apart.
  const pct = Math.round(Math.min(100, Math.max(0, ((now - s) / Math.max(e - s, 1)) * 100)));
  return (
    <div className="ftp-countdown">
      <div className="ftp-countdown-label">{label}</div>
      <div
        className="ftp-countdown-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={typeof label === "string" ? label : undefined}
        suppressHydrationWarning
      >
        <div className="ftp-countdown-fill" style={{ width: `${pct}%` }} suppressHydrationWarning />
      </div>
      {sub && <div className="ftp-countdown-sub">{sub}</div>}
    </div>
  );
}
