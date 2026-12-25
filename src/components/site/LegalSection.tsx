/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Building blocks of the legal pages (Disclaimer, Privacy policy).
//    LegalPageHeader  title, the point in one sentence, last change
//    LegalPoints      the main points as a plain list
//    LegalLayout      clause list beside the text (closed list on phones)
//    LegalSection     one numbered clause
//    LegalTable       a table; one part per row on phones
//    LegalSeeAlso     links to the other legal pages
// The headings and navigation are translated. The long legal text stays in
// English in every language (the English text is the binding one): pages wrap
// it in <LegalBody>, which tags it lang="en", and <LegalEnglishNote> says so
// once. Server-safe: only next-intl hooks, which work on both sides.

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Scale, ShieldCheck } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import { intlLocale } from "@/i18n/languages";
import { formatDate } from "@/i18n/format-date";
import styles from "./legal.module.css";

/** Anchor id of clause n (the clause list links to it). */
const clauseId = (n: number) => `clause-${n}`;

/** @prop lastUpdated  ISO day of the last change, e.g. "2026-04-16". */
export function LegalPageHeader({ icon, title, description, lastUpdated }: { icon: "disclaimer" | "privacy"; title: string; description: string; lastUpdated: string }) {
  const locale = useLocale();
  const t = useTranslations("page_site");
  const date = formatDate(new Date(`${lastUpdated}T00:00:00+05:30`), intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  return <SiteHeader icon={icon === "privacy" ? ShieldCheck : Scale} hue={icon === "privacy" ? "green" : "amber"} title={title} description={description} meta={t("lastUpdated", { date })} />;
}

/** The page's main points, before the full text. */
export function LegalPoints({ items, label }: { items: string[]; label: string }) {
  return (
    <ul className={styles.points} aria-label={label}>
      {items.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );
}

/** One numbered clause: a heading with its number, then the text. */
export function LegalSection({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section id={clauseId(n)} className={styles.clause}>
      <h2 className="ftp-h2">
        {n}. {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Wraps English-only legal text. On a non-English page it carries
 * lang="en" so screen readers read it with an English voice.
 */
export function LegalBody({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  return (
    <div lang={locale === "en" ? undefined : "en"} className={styles.text}>
      {children}
    </div>
  );
}

/** Says once, on non-English pages, that the English text is the official one. */
export function LegalEnglishNote() {
  const locale = useLocale();
  const t = useTranslations("page_site");
  if (locale === "en") return null;
  return <p className={`ftp-title ${styles.englishNote}`}>{t("legalEnglishNote")}</p>;
}

/** Links to related pages at the end of a legal page. */
export function LegalSeeAlso({ links }: { links: Array<{ href: string; label: string }> }) {
  const t = useTranslations("page_site");
  return (
    <nav aria-label={t("seeAlso")} className={styles.seeAlso}>
      <span>{t("seeAlso")}</span>
      {links.map((l) => (
        <Link key={l.href} href={l.href} className={styles.seeAlsoLink}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/** The numbered clause list, as links to each clause. */
function ClauseList({ clauses }: { clauses: Array<{ n: number; title: string }> }) {
  return (
    <ol className={styles.tocList}>
      {clauses.map((c) => (
        <li key={c.n}>
          <a href={`#${clauseId(c.n)}`} className={styles.tocLink}>
            <span className={styles.tocNum}>{c.n}.</span>
            <span>{c.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * Clause list and text. On a laptop the list stays beside the text; on a
 * phone or tablet it is a closed "Jump to a part" above it.
 */
export function LegalLayout({ clauses, children }: { clauses: Array<{ n: number; title: string }>; children: React.ReactNode }) {
  const t = useTranslations("page_site");
  return (
    <div className={styles.layout}>
      <nav className={styles.toc} aria-label={t("tocTitle")}>
        <p className={`ftp-body ${styles.tocTitle}`}>{t("tocTitle")}</p>
        <ClauseList clauses={clauses} />
      </nav>
      <div style={{ minWidth: 0 }}>
        <details className={`ftp-fold ${styles.tocMobile}`}>
          <summary>{t("tocJump")}</summary>
          <ClauseList clauses={clauses} />
        </details>
        {children}
      </div>
    </div>
  );
}

/**
 * A legal table: a real table from 640 px up, one part per row on phones.
 * The first column names the row. Only one of the two is displayed at a time
 * (the other is display: none, so screen readers meet the rows once).
 */
export function LegalTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: Array<{ key: string; label: string }>;
  rows: Array<Record<string, React.ReactNode>>;
}) {
  const [first, ...rest] = columns;
  return (
    <div>
      <div className={`ftp-card ${styles.tableWrap}`}>
        <table className={styles.table}>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c.key}>{r[c.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={styles.phoneOnly}>
        <p className="ftp-body">{caption}</p>
        <ul className={`ftp-card ${styles.cards}`}>
          {rows.map((r, i) => (
            <li key={i} className={styles.row}>
              <p className="ftp-title">{r[first.key]}</p>
              <dl className={styles.cardRows}>
                {rest.map((c) => (
                  <div key={c.key}>
                    <dt className="ftp-label">{c.label}</dt>
                    <dd className="ftp-body">{r[c.key]}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
