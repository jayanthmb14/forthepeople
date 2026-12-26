/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Plain lists (design v6): rows in one white card with a line between them.
// The first choice for anything with a handful of items; a grid of cards or
// a chart is for things a row cannot show. Callers pass translated text.
//
//    Rows     the list
//    Row      one item: opens a sheet (onOpen), is a link (href), or is text
//    RowFold  a closed list of the items that matter less ("19 without dates")
"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ChevronRight, ExternalLink } from "lucide-react";
import { nameLang } from "@/lib/utils/script-lang";
import s from "./rows.module.css";

/** A phone number as a tel: link target (spaces and dashes removed). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function Rows({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <div className="ftp-card">
      <ul className={s.list} aria-label={label}>
        {children}
      </ul>
    </div>
  );
}

/**
 * Row — one item of a list.
 *
 * @prop media   Something small before the name: `<IconChip icon={School} />`,
 *               `<Initials name={…} />`. For every row of a list or for none.
 * @prop aside   One short value at the end: a price, a status word, a number.
 * @prop longTitle  The name is a sentence: on a phone it takes the full width.
 * @prop onOpen  Opens the item's DetailSheet.
 * @prop href    A page of this site, another site (new tab) or a tel: link.
 */
export function Row({
  media,
  title,
  titleLang,
  sub,
  subLang,
  aside,
  longTitle,
  onOpen,
  href,
  ariaLabel,
}: {
  media?: React.ReactNode;
  title: React.ReactNode;
  titleLang?: string;
  sub?: React.ReactNode;
  subLang?: string;
  aside?: React.ReactNode;
  longTitle?: boolean;
  onOpen?: () => void;
  href?: string;
  ariaLabel?: string;
}) {
  const locale = useLocale();
  const external = href ? /^https?:/.test(href) : false;
  const phone = href?.startsWith("tel:") ?? false;
  const inner = (
    <>
      {media && <span className={s.media}>{media}</span>}
      <span className={s.main}>
        <span lang={titleLang ?? nameLang(title, locale)} className="ftp-title">{title}</span>
        {sub && <span lang={subLang ?? nameLang(sub, locale)} className={s.sub}>{sub}</span>}
      </span>
      {aside && <span className={s.aside}>{aside}</span>}
      {external ? (
        <ExternalLink size={16} aria-hidden className={s.end} />
      ) : (onOpen || href) && !phone ? (
        <ChevronRight size={16} aria-hidden className={s.end} />
      ) : null}
    </>
  );
  const text = longTitle ? `${s.row} ${s.long}` : s.row;
  const row = media ? `${text} ${s.withMedia}` : text;
  const press = `${row} ${s.press}`;
  return (
    <li>
      {onOpen ? (
        <button type="button" onClick={onOpen} aria-haspopup="dialog" aria-label={ariaLabel} className={press}>{inner}</button>
      ) : href && (external || phone) ? (
        <a href={href} className={press} aria-label={ariaLabel} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{inner}</a>
      ) : href ? (
        <Link href={href} className={press} aria-label={ariaLabel}>{inner}</Link>
      ) : (
        <div className={row}>{inner}</div>
      )}
    </li>
  );
}

/** A phone line: its name, when to use it, and the number. The whole row calls it. */
export function PhoneRow({ name, sub, number, ariaLabel, media }: { media?: React.ReactNode; name: React.ReactNode; sub?: React.ReactNode; number: string; ariaLabel: string }) {
  return (
    <Row
      media={media}
      title={name}
      sub={sub}
      href={telHref(number)}
      ariaLabel={ariaLabel}
      aside={<span className="ftp-title ftp-num" style={{ color: "var(--ftp-brand)" }}>{number}</span>}
    />
  );
}

/** Rows that stay closed until the reader asks for them. */
export function RowFold({ title, note, open, children }: { title: React.ReactNode; note?: React.ReactNode; open?: boolean; children: React.ReactNode }) {
  return (
    <details className={`ftp-fold ${s.fold}`} open={open}>
      <summary>{title}</summary>
      {note && <p className={`ftp-body ${s.foldNote}`}>{note}</p>}
      <ul className={s.list}>{children}</ul>
    </details>
  );
}
