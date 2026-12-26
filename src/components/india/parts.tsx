/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The few pieces every India page is made of (docs/DESIGN-SYSTEM.md v7). They
 * take ready text and draw in the colour of the group around them (--hue), so
 * a page is data plus these parts. Used by server pages and by UpdateList.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronRight, Clock, ExternalLink, Lightbulb } from "lucide-react";
import { hueClass, type Hue } from "@/lib/design/hues";
import s from "./india.module.css";

/** An icon or an emoji on a tile in the group's colour; the words stand beside it. */
export function Chip({ icon: Icon, emoji, size = "m" }: { icon?: LucideIcon; emoji?: string; size?: "s" | "m" }) {
  return (
    <span aria-hidden className={`ftp-icon-chip ${size === "s" ? s.chipS : s.chipM}`}>
      {emoji ? <span className="ftp-emoji">{emoji}</span> : Icon ? <Icon size={size === "s" ? 16 : 20} /> : null}
    </span>
  );
}

// ── Top of a page ───────────────────────────────────────────────────

/** A date or a source in the header card; amber when the data is old. */
export function FactChip({ children, href, late, title, kind = "date" }: { children: ReactNode; href?: string; late?: boolean; title?: string; kind?: "date" | "source" }) {
  const chip = (
    <span className="ftp-fact" data-tone={late ? "late" : undefined}>
      {kind === "date" && <Clock size={14} aria-hidden />}
      <span>{children}</span>
      {href && <ExternalLink size={14} aria-hidden />}
    </span>
  );
  if (!href) return chip;
  return <a href={href} target="_blank" rel="noopener noreferrer" className="ftp-fact-link" title={title}>{chip}</a>;
}

/** The white card at the top: picture, title, one line, then date and source. */
export function PageCard({ back, icon, emoji, title, lead, facts }: { back?: ReactNode; icon?: LucideIcon; emoji?: string; title: string; lead: ReactNode; facts?: ReactNode }) {
  const Icon = icon;
  return (
    <header className={s.header}>
      {back && <div className={s.back}>{back}</div>}
      <div className="ftp-card ftp-edge-left ftp-page-card">
        <span aria-hidden className="ftp-icon-chip ftp-page-chip">{emoji ? <span className="ftp-emoji">{emoji}</span> : Icon ? <Icon size={24} /> : null}</span>
        <h1 className="ftp-page-title">{title}</h1>
        <p className="ftp-page-desc">{lead}</p>
        {facts && <div className="ftp-page-meta">{facts}</div>}
      </div>
    </header>
  );
}

/** "In simple words": the main figure, large, what it is, and one sentence that explains it. */
export function Answer({ title, value, label, labelLang, simple }: { title: string; value: string; label?: string; labelLang?: "en"; simple?: string }) {
  return (
    <div role="note" className="ftp-card ftp-edge-left ftp-answer">
      <span className="ftp-icon-chip" aria-hidden><Lightbulb size={18} /></span>
      <p className="ftp-answer-title">{title}</p>
      <p className="ftp-answer-text">
        <strong className={s.big}>{value}</strong> {label && <b lang={labelLang}>{label}</b>}
        {simple && <span className={s.simple}>{simple}</span>}
      </p>
    </div>
  );
}

// ── Figures ─────────────────────────────────────────────────────────

export interface KeyFigure {
  label: string;
  labelLang?: "en";
  value: string;
  /** Date and source. */
  note: string;
  icon: LucideIcon;
  /** Only where each tile has a colour of its own; else the page's. */
  hue?: Hue;
  /** The topic it belongs to: the whole tile opens it. */
  href?: string;
}

/** Up to five figures in one row, each with its icon. */
export function KeyFigures({ items }: { items: readonly KeyFigure[] }) {
  if (items.length === 0) return null;
  return (
    <dl className={`ftp-stat-strip ${s.figures}`} data-many={items.length > 4 || undefined} style={{ "--ftp-strip-cols": Math.max(2, items.length) } as React.CSSProperties}>
      {items.map((f) => (
        <div key={f.label} className={`ftp-card ${f.hue ? `ftp-edge-top ${hueClass(f.hue)} ` : ""}${f.href ? "ftp-card-link " : ""}${s.figure}`}>
          <dt>
            <Chip icon={f.icon} size="s" />
            {f.href ? <Link href={f.href} className={`ftp-label ${s.figureLink}`} lang={f.labelLang}>{f.label}</Link> : <span className="ftp-label" lang={f.labelLang}>{f.label}</span>}
          </dt>
          <dd className={`ftp-stat-value ${f.href ? s.figureValue : ""}`}>{f.value}{f.href && <ChevronRight size={16} aria-hidden />}</dd>
          <dd className={s.note}>{f.note}</dd>
        </div>
      ))}
    </dl>
  );
}

// ── Sections ────────────────────────────────────────────────────────

/** A heading, with the group's icon and colour when it has one; `id` makes it a target of the sticky bar. */
export function IndiaSection({ id, title, icon, hue, children }: { id?: string; title: string; icon?: LucideIcon; hue?: Hue; children: ReactNode }) {
  return (
    <section id={id} data-section={id} className={hue ? `${s.section} ${hueClass(hue)}` : s.section}>
      <div className={s.head}>
        {icon && <Chip icon={icon} />}
        <h2 className={s.h2}>{title}</h2>
      </div>
      {children}
    </section>
  );
}

export interface TopicCardData {
  key: string;
  href: string;
  emoji: string;
  name: string;
  value?: string;
  /** What the figure is, or what the page holds when it has no figure here. */
  label?: string;
  labelLang?: "en";
  /** What the figure means for one person. */
  mean?: string;
  /** Date and source. */
  note?: string;
  /** A small drawing under the words, for a topic without a figure of its own. */
  picture?: ReactNode;
}

/** Topics as cards, three across on a computer (four or five in one row), one under the other on a phone. The whole card is the link; `children` are PictureCardLinks. */
export function TopicCards({ topics, children }: { topics: readonly TopicCardData[]; children?: ReactNode }) {
  return (
    <ul className={s.cards} data-n={children ? undefined : topics.length}>
      {topics.map((c) => (
        <li key={c.key}>
          <Link href={c.href} className={`ftp-card ftp-card-link ${s.topic}`}>
            <Chip emoji={c.emoji} />
            <span className={s.topicName}>{c.name}</span>
            <ChevronRight size={16} aria-hidden className={s.topicGo} />
            <span className={s.topicBody}>
              {c.value && <strong className={s.topicValue}>{c.value}</strong>}
              {c.label && <span className={s.topicLabel} lang={c.labelLang}>{c.label}</span>}
              {c.mean && <span className={s.mean}>{c.mean}</span>}
              {c.picture}
              {c.note && <span className={s.note}>{c.note}</span>}
            </span>
          </Link>
        </li>
      ))}
      {children}
    </ul>
  );
}

/** Names to press, side by side: every state and union territory. */
export function PillLinks({ items }: { items: readonly { href: string; name: string }[] }) {
  return (
    <ul className={s.pills}>
      {items.map((x) => (
        <li key={x.href}><Link href={x.href}>{x.name}</Link></li>
      ))}
    </ul>
  );
}

// ── Lists ───────────────────────────────────────────────────────────

export interface ListRow {
  key: string;
  name: string;
  nameLang?: "en";
  value?: string;
  note?: string;
  /** Opens this page; without it the row is plain text. */
  href?: string;
  /** The picture before the row, and its colour when it is not the page's. */
  emoji?: string;
  icon?: LucideIcon;
  hue?: Hue;
}

function Row({ row }: { row: ListRow }) {
  const look = `${s.row}${row.hue ? ` ${hueClass(row.hue)}` : ""}`;
  const body = (
    <>
      {(row.emoji || row.icon) && <Chip emoji={row.emoji} icon={row.icon} />}
      <span className={s.rowText}>
        <span className={s.rowName} lang={row.nameLang}>{row.name}</span>
        {row.note && <span className={s.note}>{row.note}</span>}
      </span>
      {row.value && <span className={s.rowValue}>{row.value}</span>}
    </>
  );
  return <li>{row.href ? <Link href={row.href} className={look}>{body}</Link> : <div className={look}>{body}</div>}</li>;
}

/**
 * Rows in one white card. With `limit`, the rest open under "Show all N"
 * (`words`), unless only one or two would be hidden.
 */
export function RowList({ rows, limit, words }: { rows: readonly ListRow[]; limit?: number; words?: { all: string; less: string } }) {
  const cut = limit && words && rows.length > limit + 2 ? limit : rows.length;
  const list = (part: readonly ListRow[]) => (
    <ul className={s.list}>
      {part.map((r) => (
        <Row key={r.key} row={r} />
      ))}
    </ul>
  );
  return (
    <div className={s.card}>
      {list(rows.slice(0, cut))}
      {words && cut < rows.length && (
        <details className={`ftp-fold ${s.rest}`}>
          <summary>
            <span className={s.all}>{words.all}</span>
            <span className={s.less}>{words.less}</span>
          </summary>
          {list(rows.slice(cut))}
        </details>
      )}
    </div>
  );
}

/** A closed card the reader can open. */
export function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className={`ftp-fold ${s.section}`}>
      <summary>{title}</summary>
      <div className="ftp-fold-body">{children}</div>
    </details>
  );
}

/** Topics without figures, by name only: nothing to open, so no links. */
export function NotCollected({ title, body, topics }: { title: string; body: string; topics: readonly { name: string; emoji: string }[] }) {
  if (topics.length === 0) return null;
  return (
    <Fold title={title}>
      <p className={s.text}>{body}</p>
      <ul className={s.names}>
        {topics.map((x) => (
          <li key={x.name}><span aria-hidden className="ftp-emoji">{x.emoji}</span> {x.name}</li>
        ))}
      </ul>
    </Fold>
  );
}

// ── Pictures ────────────────────────────────────────────────────────

/** A card with one picture: coloured line on top, icon, name, what it says. */
export function PictureBox({ icon, title, takeaway, note, children }: { icon: LucideIcon; title: string; takeaway?: string; note?: string; children: ReactNode }) {
  return (
    <section className={`ftp-card ftp-edge-top ${s.picture}`}>
      <div className={s.head}>
        <Chip icon={icon} />
        <h2 className={s.h3}>{title}</h2>
      </div>
      {takeaway && <p className={s.takeaway}>{takeaway}</p>}
      {children}
      {note && <p className={s.note}>{note}</p>}
    </section>
  );
}

export interface Bar {
  key: string;
  name: string;
  value: number;
  text: string;
  icon?: LucideIcon;
  /** Only where each bar has a colour of its own. */
  hue?: Hue;
  /** The comparison: drawn in the light tone. */
  light?: boolean;
}

/**
 * Bars that are also a real table, so the picture, the numbers and the
 * screen-reader text are one thing. Bars start at zero; `max` is the length
 * of the longest one. The roles are written out because rows laid out with
 * CSS grid lose them in some browsers.
 */
export function BarTable({ title, columns, bars, max }: { title: string; columns: { name: string; value: string }; bars: readonly Bar[]; max?: number }) {
  const top = max ?? Math.max(...bars.map((b) => b.value));
  return (
    <table className={s.chart} role="table">
      <caption className={s.hidden}>{title}</caption>
      <thead className={s.hidden} role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">{columns.name}</th>
          <th scope="col" role="columnheader">{columns.value}</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {bars.map(({ icon: Icon, ...b }) => (
          <tr key={b.key} role="row" className={b.hue && hueClass(b.hue)}>
            <th scope="row" role="rowheader">
              {Icon && <Icon size={16} aria-hidden />}
              {b.name}
            </th>
            <td role="cell">{b.text}</td>
            <td aria-hidden="true" className={s.track}>
              <span className={s.bar} data-light={b.light || undefined} style={{ width: `${(b.value / top) * 100}%` }} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A small picture that stands beside the topic cards; the whole card opens the topic. */
export function PictureCardLink({ href, icon, title, note, children }: { href: string; icon: LucideIcon; title: string; note: string; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className={`ftp-card ftp-card-link ${s.topic}`}>
        <Chip icon={icon} />
        <span className={s.topicName}>{title}</span>
        <ChevronRight size={16} aria-hidden className={s.topicGo} />
        <span className={s.topicBody}>
          {children}
          <span className={s.note}>{note}</span>
        </span>
      </Link>
    </li>
  );
}

/** Shares of a whole as one bar, each part with its colour, name and share under it. */
export function MixStrip({ parts }: { parts: readonly { key: string; name: string; value: number; text: string; hue: Hue }[] }) {
  return (
    <>
      <span aria-hidden className={s.mix}>
        {parts.map((p) => <span key={p.key} className={hueClass(p.hue)} style={{ flexGrow: p.value }} />)}
      </span>
      <span className={s.mixNames}>
        {parts.map((p) => (
          <span key={p.key} className={hueClass(p.hue)}><i aria-hidden />{p.name} <b>{p.text}</b></span>
        ))}
      </span>
    </>
  );
}

/** One figure at several dates as standing bars, the newest in the full colour. */
export function YearColumns({ points }: { points: readonly { key: string; year: string; value: number; text: string }[] }) {
  const top = Math.max(...points.map((p) => p.value));
  return (
    <span className={s.years}>
      {points.map((p) => (
        <span key={p.key}>
          <b>{p.text}</b>
          <i aria-hidden style={{ height: Math.round((p.value / top) * 48) }} />
          <span>{p.year}</span>{" "}
        </span>
      ))}
    </span>
  );
}

/** Years on a line, each with what happened; the last one, when it was done, is filled. */
export function YearLine({ years }: { years: readonly { year: string; text: string }[] }) {
  return (
    <span className={s.yearLine}>
      {years.map((y) => <span key={y.year}><b>{y.year}</b> <span>{y.text}</span>{" "}</span>)}
    </span>
  );
}

/** Rows of seats: radius, number of dots. One dot stands for about 20 seats (543 and 245). */
const HOUSES = [
  [[18, 7], [26, 9], [34, 11]],
  [[18, 5], [26, 7]],
] as const;

/** The two houses of Parliament as half circles of seats, the larger one first; `names` say how many seats each has. */
export function TwoHouses({ names }: { names: readonly [string, string] }) {
  return (
    <span className={s.houses}>
      {HOUSES.map((rows, h) => (
        <span key={names[h]}>
          <svg viewBox="0 0 76 40" width="76" height="40" aria-hidden focusable="false" fill={h ? "var(--hue-pop)" : "var(--hue)"} stroke="var(--hue)">
            {rows.flatMap(([r, n]) =>
              Array.from({ length: n }, (_, i) => {
                const a = (Math.PI * i) / (n - 1);
                return <circle key={`${r}-${i}`} cx={(38 - r * Math.cos(a)).toFixed(1)} cy={(37 - r * Math.sin(a)).toFixed(1)} r="2.4" strokeWidth="0.8" />;
              }),
            )}
          </svg>
          {names[h]}
        </span>
      ))}
    </span>
  );
}

/** How much of a goal is reached, as a ring; the sentence beside it says the same. */
export function GoalRing({ pct, text }: { pct: number; text: string }) {
  const round = 2 * Math.PI * 42;
  return (
    <span className={s.ring} aria-hidden>
      <svg viewBox="0 0 96 96" width="96" height="96" focusable="false">
        <circle cx="48" cy="48" r="42" fill="none" stroke="var(--hue-pop)" strokeWidth="10" />
        <circle cx="48" cy="48" r="42" fill="none" stroke="var(--hue)" strokeWidth="10" strokeDasharray={`${(round * Math.min(100, pct)) / 100} ${round}`} transform="rotate(-90 48 48)" />
      </svg>
      <strong>{text}</strong>
    </span>
  );
}
