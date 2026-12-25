/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Cards of the "Get help" pages (design v7, docs/DESIGN-SYSTEM.md).
//    CARD_COLS   the columns of a grid of these cards
//    PhoneCard   a number to call: the whole card dials it
//    Lines       short lines with an icon each, inside a card
// Callers pass translated text.
"use client";

import type React from "react";
import type { LucideIcon } from "lucide-react";
import { Phone } from "lucide-react";
import { IconChip } from "@/components/district/ui";
import { telHref } from "./rows";
import s from "./cards.module.css";

/** Three cards in a row on a wide page, one on a phone. */
export const CARD_COLS = "repeat(auto-fill, minmax(min(300px, 100%), 1fr))";

/** PhoneCard — icon, name, the number in large digits, and when to call it. */
export function PhoneCard({ icon, name, number, when, hint, ariaLabel }: { icon: LucideIcon; name: React.ReactNode; number: string; when: React.ReactNode; hint: string; ariaLabel: string }) {
  return (
    <a href={telHref(number)} aria-label={ariaLabel} className={`ftp-card ftp-card-link ftp-edge-top ${s.phone}`}>
      <span className={s.phoneIcon}><IconChip icon={icon} size={40} /></span>
      <span className={`ftp-title ${s.phoneName}`}>{name}</span>
      <span className={s.phoneNumber}>{number}</span>
      <span className={s.phoneWhen}>{when}</span>
      <span className={`ftp-tap-hint ${s.phoneHint}`}><Phone size={16} aria-hidden /> {hint}</span>
    </a>
  );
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
