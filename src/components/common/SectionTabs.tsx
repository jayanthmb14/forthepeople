/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The one sticky bar under the header: real links, never hidden panels.
//  • mode "pages":    each item is a page; the caller marks the current one.
//  • mode "sections": each href is "#id" on this page; the bar marks the
//                     section being read.
// The current item is scrolled into view inside the bar, so on a phone the
// reader always sees where they are. Targets need `scroll-margin-top` of
// about 120 px (globals.css sets it for [data-section]).
"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import styles from "./SectionTabs.module.css";

export interface SectionTab {
  key: string;
  href: string;
  label: string;
}

interface Props {
  label: string;
  items: readonly SectionTab[];
  mode: "pages" | "sections";
  /** mode "pages": the key of the current item. */
  current?: string;
  /** One extra control at the end, such as "All topics". */
  end?: ReactNode;
}

export default function SectionTabs({ label, items, mode, current, end }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const [seen, setSeen] = useState<string | undefined>(undefined);
  const active = mode === "pages" ? current : (seen ?? items[0]?.key);

  // Sections: the current one is the last whose top has passed the bar.
  useEffect(() => {
    if (mode !== "sections") return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = 140;
      let found: string | undefined;
      for (const item of items) {
        const el = document.getElementById(item.href.slice(1));
        if (el && el.getBoundingClientRect().top <= line) found = item.key;
      }
      setSeen(found);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items, mode]);

  // Keep the current item visible in the bar without moving the page.
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !el) return;
    list.scrollLeft = el.offsetLeft - list.offsetLeft - (list.clientWidth - el.clientWidth) / 2;
  }, [active]);

  return (
    <nav aria-label={label} className={styles.bar} data-section-tabs="">
      <ul ref={listRef} className={styles.list}>
        {items.map((item) => {
          const on = item.key === active;
          const shared = { className: styles.link, "aria-current": on ? (mode === "pages" ? ("page" as const) : ("location" as const)) : undefined };
          return (
            <li key={item.key} className={styles.item}>
              {mode === "sections" ? <a href={item.href} {...shared}>{item.label}</a> : <Link href={item.href} {...shared}>{item.label}</Link>}
            </li>
          );
        })}
        {end && <li className={styles.item}>{end}</li>}
      </ul>
    </nav>
  );
}

/** Class for a button placed in `end`, so it looks like the other items. */
export const sectionTabClass = styles.link;
