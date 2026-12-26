/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Cards of the "Get help" pages (design v7, docs/DESIGN-SYSTEM.md).
//    CARD_COLS   the columns of a grid of these cards
//    PhoneCard   a number to call: the whole card dials it
//    LinkCard    a page or an official website: the whole card opens it
//    Lines       short lines with an icon each, inside a card
// Callers pass translated text.
"use client";

import type React from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { ChevronRight, ExternalLink, Phone } from "lucide-react";
import { IconChip } from "@/components/district/ui";
import { hueClass } from "@/lib/design/hues";
import { nameLang } from "@/lib/utils/script-lang";
import { telHref } from "./rows";
import s from "./cards.module.css";

/** Three cards in a row on a wide page, one on a phone. */
export const CARD_COLS = "repeat(auto-fill, minmax(min(300px, 100%), 1fr))";

/** PhoneCard — icon, name, the number in large digits, and when to call it; `pair` where two stand in a row on a phone. */
export function PhoneCard({ icon, name, number, when, hint, ariaLabel, pair = false }: { icon: LucideIcon; name: React.ReactNode; number: string; when?: React.ReactNode; hint: string; ariaLabel: string; pair?: boolean }) {
  return (
    <a href={telHref(number)} aria-label={ariaLabel} data-long={number.length > 8 || undefined} className={`ftp-card ftp-card-link ftp-edge-top ${s.phone} ${pair ? s.pair : ""}`}>
      <span className={s.phoneIcon}><IconChip icon={icon} size={40} /></span>
      <span className={`ftp-title ${s.phoneName}`}>{name}</span>
      <span className={s.phoneNumber}><Phone size={18} aria-hidden className={s.phoneSign} />{number}</span>
      {when && <span className={s.phoneWhen}>{when}</span>}
      <span className={`ftp-tap-hint ${s.phoneHint}`}><Phone size={16} aria-hidden /> {hint}</span>
    </a>
  );
}

/**
 * LinkCard — one place to go next: icon, name, one line, and what a tap does.
 *
 * @prop topic  Draw the card in another topic's colour, with its `emoji`.
 * @prop href   A page of this site, or another website (opens a new tab).
 */
export function LinkCard({ icon, emoji, topic, title, titleLang, sub, hint, href }: { icon?: LucideIcon; emoji?: string; topic?: string; title: React.ReactNode; titleLang?: string; sub?: React.ReactNode; hint: string; href: string }) {
  const locale = useLocale();
  const external = /^https?:/.test(href);
  const End = external ? ExternalLink : ChevronRight;
  const look = `ftp-card ftp-card-link ftp-edge-top ${topic ? `${hueClass(topic)} ` : ""}${s.link}`;
  const inner = (
    <>
      <span className={s.phoneIcon}><IconChip icon={icon} emoji={emoji} size={40} /></span>
      <span className={s.linkText}>
        <span lang={titleLang ?? nameLang(title, locale)} className="ftp-title">{title}</span>
        {sub && <span className={s.phoneWhen}>{sub}</span>}
      </span>
      <span className={`ftp-tap-hint ${s.phoneHint}`}>{hint} <End size={16} aria-hidden /></span>
    </>
  );
  return external ? <a href={href} target="_blank" rel="noopener noreferrer" className={look}>{inner}</a> : <Link href={href} className={look}>{inner}</Link>;
}

/** Lines — an address, a fee, a time: one icon and a few words each. Spans only, so it can stand in a button. */
export function Lines({ rows }: { rows: Array<{ icon: LucideIcon; text: React.ReactNode; lang?: string }> }) {
  const shown = rows.filter((r) => r.text);
  if (shown.length === 0) return null;
  return (
    <span className={s.lines}>
      {shown.map((r, i) => (
        <span key={i} className={s.line}>
          <r.icon size={16} aria-hidden />
          <span lang={r.lang}>{r.text}</span>
        </span>
      ))}
    </span>
  );
}
