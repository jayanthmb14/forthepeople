/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Pictures of the district UI kit (design v7, docs/DESIGN-SYSTEM.md). They
// draw in the colour of the topic; grey or the light colour is the comparison.
// Nothing moves, and every picture has its meaning in words beside it.
//
//    Explainer    "In simple words" (SimpleWords in ui.tsx)
//    Ring         a share as a ring with the per cent inside (Gauge: older name)
//    CompareBars  two or more values under each other, longest = full width
//    WaterTank    how full a dam is
//    Pictogram    "8 of every 10" as a row of small icons
//    WeatherGlyph the sky as an icon
//    ChartCard    the frame of every chart: title, takeaway, table view,
//                 text version, date and source
//    ChartGradients / chartTooltipStyle / CHART_AXIS — the Recharts look
//    HowItWorks   numbered steps
//    CountdownBar how much of a wait has passed
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Download, Moon, Snowflake, Sun, type LucideIcon } from "lucide-react";
import { AsOfText, HeadingLevel, IconChip, SimpleWords, SourcePill, ToolbarButton } from "@/components/district/ui";
import { useClientNow } from "@/hooks/useClientNow";
import { calmChart, readsAsText } from "./kit-logic";

/** Explainer — "In simple words" (SimpleWords) under its older name. */
export function Explainer({ children, title, icon }: { children: React.ReactNode; emoji?: string; icon?: LucideIcon; title?: string }) {
  return <SimpleWords title={title === "In simple words" ? undefined : title} icon={icon}>{children}</SimpleWords>;
}

/**
 * Pictogram — a share as a row of icons, the first `filled` in the topic
 * colour (8.2 colours a fifth of the ninth), with the sentence under it. Of
 * 100 it is a field of ten rows of ten small squares.
 *
 * @prop icon   The thing that is counted (House, Users). Without it: blocks.
 * @prop emoji  Accepted from older pages, not drawn.
 */
export function Pictogram({
  filled,
  total = 10,
  icon: Icon,
  label,
  size = 22,
  oneRow = false,
}: {
  filled: number;
  total?: number;
  icon?: LucideIcon;
  emoji?: string;
  label?: string;
  size?: number;
  /** The icons shrink instead of wrapping, so ten stay in one line on a phone. */
  oneRow?: boolean;
}) {
  const count = Math.max(1, Math.round(total));
  const f = Math.max(0, Math.min(count, filled));
  const lit = (i: number) => Math.max(0, Math.min(1, f - i));
  return (
    <figure style={{ margin: 0 }}>
      {Icon && count <= 20 ? (
        <div aria-hidden style={oneRow ? { display: "grid", gridTemplateColumns: `repeat(${count}, minmax(0, ${size + 10}px))`, gap: "clamp(3px, 1.4%, 6px)" } : { display: "flex", flexWrap: "wrap", gap: 6 }}>
          {Array.from({ length: count }).map((_, i) => (
            <span key={i} style={{ position: "relative", display: "inline-flex", padding: oneRow ? 4 : 5, borderRadius: 8, background: lit(i) > 0 ? "var(--hue-tint)" : "var(--ftp-surface-2)", color: "var(--ftp-border-strong)" }}>
              <Icon size={size} style={oneRow ? { width: "100%", height: "auto" } : undefined} />
              {lit(i) > 0 && <Icon size={size} style={{ position: "absolute", inset: oneRow ? 4 : 5, ...(oneRow && { width: "calc(100% - 8px)", height: "auto" }), color: "var(--hue)", clipPath: `inset(0 ${Math.round((1 - lit(i)) * 100)}% 0 0)` }} />}
            </span>
          ))}
        </div>
      ) : count === 100 ? (
        <div aria-hidden style={{ display: "grid", gridTemplateColumns: "repeat(10, 14px)", gap: 4 }}>
          {Array.from({ length: count }).map((_, i) => (
            <span key={i} style={{ height: 14, borderRadius: 3, background: lit(i) > 0.5 ? "var(--hue)" : "var(--ftp-surface)", boxShadow: lit(i) > 0.5 ? undefined : "inset 0 0 0 1px var(--ftp-border-strong)" }} />
          ))}
        </div>
      ) : (
        <div aria-hidden style={{ display: "flex", gap: count > 20 ? 1 : 3, maxWidth: 360 }}>
          {Array.from({ length: count }).map((_, i) => (
            <span key={i} style={{ flex: 1, minWidth: 0, height: 16, borderRadius: 2, background: "var(--hue-pop)", overflow: "hidden" }}>
              <span style={{ display: "block", height: "100%", width: `${lit(i) * 100}%`, background: "var(--hue)" }} />
            </span>
          ))}
        </div>
      )}
      {label && <figcaption className="ftp-body" style={{ marginTop: 8 }}>{label}</figcaption>}
    </figure>
  );
}

/**
 * Ring — a share of a whole as a ring with the per cent inside.
 *
 * @prop pct    0 to 100.
 * @prop label  What it is a share of, under the ring ("can read and write").
 * @prop text   Another text in the middle than the rounded per cent; short.
 * @prop size   Diameter in px (default 112).
 * @prop beside The label stands beside the ring instead of under it.
 */
export function Ring({ pct, label, text, size = 112, beside = false }: { pct: number; label: React.ReactNode; text?: string; size?: number; beside?: boolean }) {
  const p = Math.max(0, Math.min(100, pct));
  const stroke = Math.max(6, Math.round(size / 10));
  const rad = (size - stroke) / 2;
  const round = 2 * Math.PI * rad;
  const c = size / 2;
  return (
    <figure style={{ margin: 0, minWidth: 0, display: "flex", flexDirection: beside ? "row" : "column", alignItems: "center", gap: beside ? 14 : 8, textAlign: beside ? "start" : "center" }}>
      <span style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden focusable="false">
          <circle cx={c} cy={c} r={rad} fill="none" stroke="var(--hue-pop)" strokeOpacity={0.55} strokeWidth={stroke} />
          {p > 0 && <circle cx={c} cy={c} r={rad} fill="none" stroke="var(--hue)" strokeWidth={stroke} strokeDasharray={`${(round * p) / 100} ${round}`} transform={`rotate(-90 ${c} ${c})`} />}
        </svg>
        <span className="ftp-num" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: Math.max(13, Math.round(size * 0.22)), color: "var(--hue-deep)" }}>
          {text ?? `${Math.round(p)}%`}
        </span>
      </span>
      <figcaption className="ftp-body" style={{ minWidth: 0, maxWidth: beside ? undefined : 220 }}>{label}</figcaption>
    </figure>
  );
}

/** Gauge — a value from 0 to 100 as a Ring. */
export function Gauge({ value, label, caption, size }: { value: number; label: string; caption?: string; size?: number }) {
  return <Ring pct={value} label={caption ?? label} size={size && size < 160 ? size : undefined} />;
}

/**
 * CompareBars — values under each other as bars, each with its name and its
 * number. The first is the topic colour, the others its light tone, unless a
 * row says otherwise.
 *
 * @prop rows  [{ label, value, text, light? }]; `text` is the value as shown.
 * @prop max   What a full bar stands for (default: the biggest value).
 */
export function CompareBars({ rows, max, label }: { rows: { label: React.ReactNode; value: number; text: React.ReactNode; light?: boolean }[]; max?: number; label?: string }) {
  const top = max ?? Math.max(0, ...rows.map((x) => x.value));
  if (top <= 0) return null;
  return (
    <ul aria-label={label} style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10, minWidth: 0 }}>
      {rows.map((x, i) => (
        <li key={i} style={{ minWidth: 0 }}>
          <div className="ftp-body" style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <span style={{ minWidth: 0 }}>{x.label}</span>
            <span className="ftp-num" style={{ color: "var(--hue-deep)" }}>{x.text}</span>
          </div>
          <div aria-hidden style={{ height: 10, marginTop: 3, borderRadius: 5, background: "var(--ftp-surface-2)", overflow: "hidden" }}>
            <div style={{ height: "100%", width: x.value > 0 ? `${Math.min(100, Math.max(1, (x.value / top) * 100))}%` : 0, borderRadius: 5, background: (x.light ?? i > 0) ? "color-mix(in srgb, var(--hue) 45%, var(--hue-pop))" : "var(--hue)" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** WaterTank — a tank filled to `pct`: how full a dam is. The name stands under it, unless the card already says it (`caption={false}`). */
export function WaterTank({ pct, label, width = 112, height = 132, caption = true }: { pct: number; label: string; width?: number; height?: number; caption?: boolean }) {
  const tp = useTranslations("page_kit");
  const p = Math.max(0, Math.min(100, pct));
  return (
    <figure style={{ margin: 0, display: "inline-flex", flexDirection: "column", alignItems: "center", minWidth: 0 }}>
      <div role="img" aria-label={tp("percentFull", { label, n: Math.round(p) })} style={{ position: "relative", width, height, borderRadius: "10px 10px 18px 18px", border: "2px solid color-mix(in srgb, var(--hue) 45%, var(--ftp-border))", background: "var(--ftp-surface)", overflow: "hidden" }}>
        <div style={{ position: "absolute", insetInline: 0, bottom: 0, height: `${p}%`, background: "color-mix(in srgb, var(--hue-pop) 75%, var(--hue))", borderTop: p > 0 && p < 100 ? "2px solid var(--hue)" : undefined }} />
        {[25, 50, 75].map((n) => (
          <span key={n} style={{ position: "absolute", insetInlineEnd: 0, bottom: `${n}%`, width: 10, height: 2, background: "var(--hue-deep)", opacity: 0.4 }} />
        ))}
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span className="ftp-num" style={{ padding: "2px 10px", borderRadius: 14, background: "var(--ftp-surface)", fontSize: "var(--ftp-fs-20)", lineHeight: "26px", fontWeight: 700, color: "var(--hue-deep)" }}>{Math.round(p)}%</span>
        </span>
      </div>
      {caption && <figcaption aria-hidden className="ftp-body" style={{ marginTop: 8, textAlign: "center", maxWidth: width + 60 }}>{label}</figcaption>}
    </figure>
  );
}

/** The icon for a weather text ("light rain", "overcast clouds"); `hourIST` picks sun or moon. */
export function weatherIcon(conditions?: string | null, hourIST?: number): LucideIcon {
  const c = (conditions ?? "").toLowerCase();
  const night = hourIST !== undefined && (hourIST < 6 || hourIST >= 19);
  if (/thunder|storm/.test(c)) return CloudLightning;
  if (/drizzle|rain|shower/.test(c)) return CloudRain;
  if (/snow/.test(c)) return Snowflake;
  if (/mist|fog|haze|smoke|dust/.test(c)) return CloudFog;
  if (/overcast|broken/.test(c)) return Cloud;
  if (/scattered|few|partly|cloud/.test(c)) return night ? Cloud : CloudSun;
  if (/clear|sun/.test(c)) return night ? Moon : Sun;
  return CloudSun;
}

/** WeatherGlyph — the sky as one icon in the topic colour; the words stand beside it. */
export function WeatherGlyph({ conditions, size = 48, hourIST }: { conditions?: string | null; size?: number; hourIST?: number }) {
  return <span aria-hidden style={{ display: "inline-flex", color: "var(--hue)" }}>{React.createElement(weatherIcon(conditions, hourIST), { size, strokeWidth: 1.6 })}</span>;
}

// ─── Charts ──────────────────────────────────────────────────────────

/** Axis tick style for every Recharts chart. */
export const CHART_AXIS = { fontSize: 13, fill: "var(--ftp-text-2)", fontFamily: "var(--ftp-font-sans)" } as const;

/** Tooltip box for every Recharts chart. */
export const chartTooltipStyle: React.CSSProperties = {
  background: "var(--ftp-surface)",
  border: "1px solid var(--hue)",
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
 * @prop icon    A small line icon before the title.
 * @prop units   What the numbers are ("Lakh rupees").
 * @prop simple  The takeaway in one sentence.
 * @prop table   [{ label, value }] for "Table view" and the text version.
 *               Every drawn chart needs it.
 * @prop onCsv   Downloads the same rows; its button stands under the table view.
 * @prop legend  [{ label, swatch }] when there are two series; `dash` (the
 *                line's strokeDasharray, "" for solid) draws a piece of the line.
 */
export function ChartCard({
  title,
  units,
  simple,
  source,
  asOf,
  asOfPeriod,
  table,
  onCsv,
  legend,
  icon,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  emoji?: string;
  units?: string;
  simple?: React.ReactNode;
  source?: { label: string; href?: string };
  asOf?: string | Date | null;
  asOfPeriod?: string;
  table?: ChartRow[] | React.ReactNode;
  onCsv?: () => void;
  legend?: Array<{ label: string; swatch: string; dash?: string }>;
  children: React.ReactNode;
}) {
  const tk = useTranslations("kit");
  const tp = useTranslations("page_pagekit");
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
    <figure className="ftp-card ftp-edge-top" aria-labelledby={`${id}t`} style={{ margin: 0, padding: 16, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        {icon && <IconChip icon={icon} />}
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
              {l.dash === undefined ? (
                <span aria-hidden style={{ width: 12, height: 12, borderRadius: 2, background: l.swatch, flexShrink: 0 }} />
              ) : (
                <svg aria-hidden focusable="false" width={24} height={12} style={{ flexShrink: 0 }}><line x1={0} x2={24} y1={6} y2={6} stroke={l.swatch} strokeWidth={3} strokeDasharray={l.dash || undefined} /></svg>
              )}
              {l.label}
            </li>
          ))}
        </ul>
      )}
      <div style={{ marginTop: 12 }}>
        {asTable && hasTable ? (
          <>
            {rows ? <ChartTable caption={title} rows={rows} /> : (table as React.ReactNode)}
            {onCsv && (
              <div style={{ marginTop: 12 }}>
                <ToolbarButton icon={Download} onClick={onCsv} ariaLabel={`${tp("csv")}: ${title}`}>{tp("csv")}</ToolbarButton>
              </div>
            )}
          </>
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

/** HowItWorks — three to five steps, each with its number in a circle. `icon` and `emoji` are not drawn. */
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
            <span className="ftp-how-num" aria-hidden>{i + 1}</span>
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
 * The words come from the page, already translated; the bar only draws them.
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
  const now = useClientNow();
  const pct = Math.round(Math.min(100, Math.max(0, ((now - s) / Math.max(e - s, 1)) * 100)));
  return (
    <div className="ftp-countdown">
      <div className="ftp-countdown-label">{label}</div>
      <div
        className="ftp-countdown-track"
        aria-hidden
      >
        <div className="ftp-countdown-fill" style={{ width: `${pct}%` }} />
      </div>
      {sub && <div className="ftp-countdown-sub">{sub}</div>}
    </div>
  );
}
