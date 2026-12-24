/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The few pieces every India page is made of. They take ready text, so a
 * page is data plus these parts and no page needs its own stylesheet.
 */

import Link from "next/link";
import type { ReactNode } from "react";
import s from "./india.module.css";

export interface KeyFigure {
  label: string;
  labelLang?: "en";
  value: string;
  /** Date and source. */
  note: string;
}

/** At most four figures at the top of a page, as the tiles of the district pages. */
export function KeyFigures({ items }: { items: readonly KeyFigure[] }) {
  if (items.length === 0) return null;
  return (
    <dl className="ftp-stat-strip">
      {items.map((f) => (
        <div key={f.label} className={`ftp-card ${s.figure}`}>
          <dt className="ftp-label" lang={f.labelLang}>{f.label}</dt>
          <dd className="ftp-stat-value">{f.value}</dd>
          <dd className="ftp-label">{f.note}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A heading and its content; `id` makes it a target of the sticky bar. */
export function IndiaSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} data-section={id} className={s.section}>
      <h2 className={s.h2}>{title}</h2>
      {children}
    </section>
  );
}

export interface ListRow {
  key: string;
  name: string;
  nameLang?: "en";
  value?: string;
  note?: string;
  /** Opens this page; without it the row is plain text. */
  href?: string;
}

function Row({ row }: { row: ListRow }) {
  const body = (
    <>
      <span className={s.rowName} lang={row.nameLang}>{row.name}</span>
      {row.value && <span className={s.rowValue}>{row.value}</span>}
      {row.note && <span className={s.rowNote}>{row.note}</span>}
    </>
  );
  return <li>{row.href ? <Link href={row.href} className={s.row}>{body}</Link> : <div className={s.row}>{body}</div>}</li>;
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
export function NotCollected({ title, body, names }: { title: string; body: string; names: readonly string[] }) {
  if (names.length === 0) return null;
  return (
    <Fold title={title}>
      <p className={s.text}>{body}</p>
      <ul className={s.names}>
        {names.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </Fold>
  );
}

export interface Bar {
  key: string;
  name: string;
  value: number;
  text: string;
}

/**
 * Bars that are also a real table, so the picture, the numbers and the
 * screen-reader text are one thing. Bars start at zero; `max` is the length
 * of the longest one.
 */
export function BarTable({ title, takeaway, columns, bars, note, max }: { title: string; takeaway: string; columns: { name: string; value: string }; bars: readonly Bar[]; note?: string; max?: number }) {
  const top = max ?? Math.max(...bars.map((b) => b.value));
  return (
    <IndiaSection title={title}>
      <div className={`${s.card} ${s.pad}`}>
        <p className={s.text}>{takeaway}</p>
        <table className={s.chart}>
          <caption className={s.hidden}>{title}</caption>
          <thead className={s.hidden}>
            <tr>
              <th scope="col">{columns.name}</th>
              <td aria-hidden="true" />
              <th scope="col">{columns.value}</th>
            </tr>
          </thead>
          <tbody>
            {bars.map((b) => (
              <tr key={b.key}>
                <th scope="row">{b.name}</th>
                <td aria-hidden="true">
                  <span className={s.bar} style={{ width: `${(b.value / top) * 100}%` }} />
                </td>
                <td>{b.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {note && <p className={s.small}>{note}</p>}
      </div>
    </IndiaSection>
  );
}
