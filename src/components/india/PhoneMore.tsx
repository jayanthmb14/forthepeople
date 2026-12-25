/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

"use client";

// On a phone, the first three cards of a long group, then "Show all". Wider
// screens (and a browser without scripts) show every card; the button is not
// drawn there. The cards stay in the page, so search engines read them all.
import { useState, type ReactNode } from "react";
import s from "./india.module.css";

export default function PhoneMore({ all, less, children }: { all: string; less: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.phoneMore} data-open={open || undefined}>
      {children}
      <button type="button" className={`ftp-btn ftp-btn-secondary ${s.button}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? less : all}
      </button>
    </div>
  );
}
