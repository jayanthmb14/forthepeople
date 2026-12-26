/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Pictures that topic pages share (design v7 "Hybrid", docs/DESIGN-SYSTEM.md).
//    TapPicture  a picture card that is one button and opens a sheet
//    Beside      a drawing with its figures at its side
//    Facts       two to four small figures, each with its icon
//    ShareBar    one bar in parts with a word and a number for each part
//    LevelTitle  icon, name and count: the heading over a group of cards
// All text comes translated from the page. The colour is the page's topic
// colour; ShareBar's green and grey mark what is finished and what stopped.
"use client";

import type React from "react";
import type { LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { nameLang } from "@/lib/utils/script-lang";
import { IconChip } from "./ui";
import s from "./pictures.module.css";

/**
 * TapPicture — a card with a coloured line on top that opens a DetailSheet.
 *
 * @prop title     The name, with `titleLang` when it is in another script.
 * @prop local     The same name in the other script, under it.
 * @prop badge     A Pill at the end of the first line.
 * @prop hint      What a press shows, instead of "See details".
 * @prop children  Spans and drawings only: the card is a button.
 */
export function TapPicture({
  media,
  title,
  titleLang,
  local,
  localLang,
  badge,
  onOpen,
  hint,
  children,
}: {
  media?: React.ReactNode;
  title: React.ReactNode;
  titleLang?: string;
  local?: React.ReactNode;
  localLang?: string;
  badge?: React.ReactNode;
  onOpen: () => void;
  hint?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("page_kit");
  const locale = useLocale();
  return (
    <button type="button" onClick={onOpen} aria-haspopup="dialog" className={`ftp-card ftp-card-link ftp-edge-top ${s.tap}`}>
      <span className={s.tapHead}>
        {media}
        <span className={s.tapName}>
          <span lang={titleLang ?? nameLang(title, locale)} className="ftp-title">{title}</span>
          {local && <span lang={localLang ?? nameLang(local, locale)} className={s.tapLocal}>{local}</span>}
        </span>
        {badge}
      </span>
      {children}
      <span className={`ftp-tap-hint ${s.tapFoot}`}>{hint ?? t("details")}</span>
    </button>
  );
}

/** A drawing and, at its side, the figures that belong to it. */
export function Beside({ picture, children }: { picture: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={s.beside}>
      {picture}
      <div>{children}</div>
    </div>
  );
}

/** Small figures with an icon each. A row without a value is left out. */
export function Facts({ rows, label }: { rows: { icon: LucideIcon; label: string; value: React.ReactNode }[]; label?: string }) {
  const shown = rows.filter((r) => r.value !== null && r.value !== undefined && r.value !== "");
  if (shown.length === 0) return null;
  return (
    <ul className={s.facts} aria-label={label}>
      {shown.map((r) => (
        <li key={r.label} className={s.fact}>
          <span className={s.factIcon}><IconChip icon={r.icon} size={36} /></span>
          <span className="ftp-label" style={{ fontWeight: 400 }}>{r.label}</span>
          <span className={s.factValue}>{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** What a part of a ShareBar stands for: going on, not begun, finished, stopped. */
export type ShareTone = "main" | "light" | "done" | "stopped";
const SHARE_FILL: Record<ShareTone, string> = {
  main: "var(--hue)",
  light: "color-mix(in srgb, var(--hue-pop) 80%, var(--hue))",
  done: "var(--ftp-live)",
  stopped: "color-mix(in srgb, var(--ftp-text-2) 60%, var(--ftp-surface))",
};

/**
 * ShareBar — a whole in parts: one bar, and under it each part with its
 * number and its name. A part of zero is left out.
 *
 * @prop parts  [{ key, label, value, text?, tone?, color?, ink? }]; `text` is
 *              the number as shown, `color` replaces the tone (a party's
 *              colour). With `ink`, the number also stands on its part.
 */
export function ShareBar({ parts, label }: { parts: { key: string; label: React.ReactNode; value: number; text?: string; tone?: ShareTone; color?: string; ink?: string }[]; label?: string }) {
  const shown = parts.filter((p) => p.value > 0);
  if (shown.length === 0) return null;
  const fill = (p: (typeof parts)[number]) => p.color ?? SHARE_FILL[p.tone ?? "main"];
  return (
    <div>
      <div aria-hidden className={shown.some((p) => p.ink) ? `${s.bar} ${s.marked}` : s.bar}>
        {shown.map((p) => <span key={p.key} className={s.part} style={{ flex: `${p.value} 1 0`, background: fill(p) }}>{p.ink && <span className={s.mark} style={{ color: p.ink }}>{p.text ?? p.value}</span>}</span>)}
      </div>
      <ul className={s.legend} aria-label={label}>
        {shown.map((p) => (
          <li key={p.key} className={s.legendItem}>
            <span aria-hidden className={s.swatch} style={{ background: fill(p) }} />
            <span className={s.legendValue}>{p.text ?? p.value}</span>
            <span className="ftp-label" style={{ fontWeight: 400 }}>{p.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The heading of one group of cards: icon, name, how many. For `Section title`. */
export function LevelTitle({ icon, children, count }: { icon: LucideIcon; children: React.ReactNode; count?: string }) {
  return (
    <span className={s.level}>
      <IconChip icon={icon} size={32} />
      <span>
        {children}
        {count && <span className={s.count}> ({count})</span>}
      </span>
    </span>
  );
}
