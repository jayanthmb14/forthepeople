/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// DetailSheet: the full story of one person, scheme, project or office
// without leaving the page. From the bottom on phones and tablets, a panel
// on the right from 1024 px.
//
// role="dialog" + aria-modal; focus moves to the title and back to the
// opener; Tab stays inside; Escape and the backdrop close it.
//
//   <DetailSheet open={!!open} onClose={() => setOpen(null)} title={open?.name}>
//     <DetailList rows={[{ label: t("role"), value: open.role }]} />
//   </DetailSheet>
"use client";

import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { HeadingLevel, IconChip, useTopicHue } from "./ui";
import { hasFigure } from "./kit-logic";

export function DetailSheet({
  open,
  onClose,
  title,
  subtitle,
  media,
  icon,
  hueClassName,
  titleLang,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  /** One plain line under the title ("MLA for Mandya since 2023"). */
  subtitle?: React.ReactNode;
  /** Accepted from older pages, not drawn. */
  emoji?: string;
  /** A line icon before the title. */
  icon?: LucideIcon;
  /** Another colour than the page's (`hueClass("water")`). */
  hueClassName?: string;
  /** Before the title instead of the icon: `<Initials>` for a person. */
  media?: React.ReactNode;
  /** lang of the title text when it is not in the page language. */
  titleLang?: string;
  children: React.ReactNode;
  /** Sticky bottom area for the main action (Apply, Call, Open source). */
  footer?: React.ReactNode;
}) {
  const t = useTranslations("kit");
  // The sheet hangs on <body>, outside the page that sets the colour.
  const topicHue = useTopicHue();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  // The latest onClose, so a page that passes a new function on every render
  // does not send the focus back to the title.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Focus the panel heading so screen readers announce what opened.
    const focusTimer = window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>("[data-sheet-title]")?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      } else if (e.key === "Tab" && panelRef.current) {
        // Keep Tab inside the panel.
        const nodes = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input, select, textarea, summary, [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((n) => n.getClientRects().length > 0); // not inside a closed <details>
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (!panelRef.current.contains(active)) {
          // A press on plain text dropped the focus on the page behind.
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && (active === first || active?.dataset.sheetTitle !== undefined)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className={`ftp-sheet-root ${hueClassName ?? topicHue}`}>
      <div className="ftp-sheet-backdrop" onClick={onClose} aria-hidden />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="ftp-sheet">
        <div className="ftp-sheet-head">
          {media ?? (icon && <IconChip icon={icon} size={40} />)}
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 id={titleId} data-sheet-title tabIndex={-1} lang={titleLang} className="ftp-sheet-title">
              {title}
            </h2>
            {subtitle && <p className="ftp-sheet-sub">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="ftp-sheet-close" aria-label={t("close")}>
            <X size={20} aria-hidden />
          </button>
        </div>
        {/* A focus stop, so the arrow keys scroll a long sheet that has no links. */}
        <div className="ftp-sheet-body" role="region" aria-labelledby={titleId} tabIndex={0}>
          <HeadingLevel.Provider value={3}>{children}</HeadingLevel.Provider>
        </div>
        {footer && <div className="ftp-sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/** Label and value rows for a DetailSheet. Rows without a value are left out. */
export function DetailList({
  rows,
}: {
  rows: { icon?: LucideIcon; emoji?: string; label: React.ReactNode; value: React.ReactNode | null | undefined; lang?: string }[];
}) {
  const shown = rows.filter((r) => (typeof r.value === "string" ? hasFigure(r.value) : r.value !== null && r.value !== undefined));
  if (shown.length === 0) return null;
  return (
    <dl className="ftp-detail-list">
      {shown.map((r, i) => (
        <div key={i} className="ftp-detail-row">
          <dt>
            {r.icon && <r.icon size={16} aria-hidden />}
            {r.label}
          </dt>
          <dd lang={r.lang}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
