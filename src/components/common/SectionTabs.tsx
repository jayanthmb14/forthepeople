/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The one sticky bar under the header: real links, never hidden panels.
// A tab can have an icon and a hue: on a phone the icon stands above the
// name, so that six groups fit on one screen; wider, beside it.
//  • mode "pages":    each item is a page; the caller marks the current one.
//  • mode "sections": each href is "#id" on this page; the bar marks the
//                     section being read.
// The current item is scrolled into view inside the bar, so on a phone the
// reader always sees where they are. A jump stops below the two bars
// because of `scroll-padding-top` on html (globals.css).
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { hueClass, type Hue } from "@/lib/design/hues";
import { centreCurrent } from "./centre-current";
import styles from "./SectionTabs.module.css";

export interface SectionTab {
  key: string;
  href: string;
  label: string;
  /** A small line icon (about 18 px) or an emoji; never read aloud. */
  icon?: ReactNode;
  /** Colour of the icon and of the line under the current tab. */
  hue?: Hue;
}

/** What a tab shows. Also for the button in `end` (with sectionTabClass). */
export function TabFace({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <>
      {icon && <span aria-hidden className={`ftp-emoji ${styles.icon}`}>{icon}</span>}
      <span>{children}</span>
    </>
  );
}

interface Props {
  label: string;
  items: readonly SectionTab[];
  mode: "pages" | "sections";
  /** mode "pages": the key of the current item. */
  current?: string;
  /** One extra control that stays at the end of the bar, such as "All topics". */
  end?: ReactNode;
}

export default function SectionTabs({ label, items, mode, current, end }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const pathname = usePathname();
  const [seen, setSeen] = useState<string | undefined>(undefined);
  const active = mode === "pages" ? current : (seen ?? items[0]?.key);

  // Sections: the current one is the last whose top has passed the bar. The
  // sections near the end of a page can never reach the bar, so at the very
  // end it is the one just jumped to, or else the last one.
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
      const page = document.documentElement;
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2) {
        const asked = items.find((item) => item.href === window.location.hash);
        const top = asked && document.getElementById(asked.href.slice(1))?.getBoundingClientRect().top;
        found = asked && top !== undefined && top > line && top < window.innerHeight ? asked.key : items[items.length - 1]?.key;
      }
      setSeen(found);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onScroll);
    };
  }, [items, mode]);

  // Keep the current item visible in the bar without moving the page.
  useEffect(() => centreCurrent(listRef.current), [active]);

  return (
    <nav aria-label={label} className={styles.bar} data-section-tabs="">
      <div className={styles.inner}>
        <ul ref={listRef} className={styles.list} onFocus={(e) => e.target.scrollIntoView({ inline: "nearest", block: "nearest" })}>
          {items.map((item) => {
            const on = item.key === active;
            // A group's tab opens its first topic, so on its other topics the
            // tab is "current" but not the page itself.
            const mark = !on ? undefined : mode === "sections" ? ("location" as const) : item.href === pathname ? ("page" as const) : ("true" as const);
            const face = <TabFace icon={item.icon}>{item.label}</TabFace>;
            const shared = { className: item.hue ? `${styles.link} ${hueClass(item.hue)}` : styles.link, "aria-current": mark };
            return (
              <li key={item.key} className={styles.item}>
                {mode === "sections" ? <a href={item.href} {...shared}>{face}</a> : <Link href={item.href} {...shared}>{face}</Link>}
              </li>
            );
          })}
        </ul>
        {end && <div className={styles.end}>{end}</div>}
      </div>
    </nav>
  );
}

/** Class for a button placed in `end`, so it looks like the other items. */
export const sectionTabClass = styles.link;
