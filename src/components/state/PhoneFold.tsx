/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// On a phone each group of the state page shows its first card and a button
// for the rest (what carries `data-more`). A wider screen, and a browser
// without scripts, shows every card. A link to a card in the closed part
// ("See more" on a tile at the top) opens it.
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import s from "./state.module.css";

export default function PhoneFold({ more, less, children }: { more: string; less: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const follow = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (target && target !== wrap.current && wrap.current?.contains(target)) setOpen(true);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  return (
    <div ref={wrap} className={s.fold} data-open={open || undefined}>
      {children}
      <button type="button" className={`ftp-btn ftp-btn-secondary ${s.foldButton}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? less : more}
      </button>
    </div>
  );
}
