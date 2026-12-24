/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */
// PlainList — the one list of the site pages (About, Contribute, Ideas, …):
// a white box with a line between rows. Each row has a name, a sentence and,
// if needed, something at the end. Long lists show the first rows and a
// "Show all" button.
"use client";

import Link from "next/link";
import { useShowAll } from "@/components/district/ui";
import styles from "./plain-list.module.css";

export interface PlainRow {
  key: string;
  title: React.ReactNode;
  /** Makes the name a link; an address starting with http opens in a new tab. */
  href?: string;
  text?: React.ReactNode;
  /** A figure, a word or a button at the end of the row. */
  aside?: React.ReactNode;
}

export default function PlainList({ rows, first = 6, label }: { rows: PlainRow[]; first?: number; label?: string }) {
  const list = useShowAll(rows, first);
  return (
    <>
      <ul className={`ftp-card ${styles.list}`} aria-label={label}>
        {list.rows.map((r) => (
          <li key={r.key} className={styles.row}>
            <div className={styles.name}>
              {!r.href ? (
                r.title
              ) : /^https?:/.test(r.href) ? (
                <a href={r.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
                  {r.title}
                </a>
              ) : (
                <Link href={r.href} className={styles.link}>
                  {r.title}
                </Link>
              )}
            </div>
            {r.text && <div className={styles.text}>{r.text}</div>}
            {r.aside && <div className={styles.aside}>{r.aside}</div>}
          </li>
        ))}
      </ul>
      {list.button}
    </>
  );
}
