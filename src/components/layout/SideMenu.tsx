/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  SideMenu — a district's topics on a PC or laptop (design v7)
// ═══════════════════════════════════════════════════════════════════════
//
//  • From 1024 px, 232 px wide, under the header, with its own scroll.
//    Narrower screens have the tab bar and the pills (DistrictBar).
//  • The six groups as small headings; each topic with its emoji in a chip
//    of its own hue. The open topic has a tinted ground and a hue edge.
//  • Only topics with something to show (districtTopics). The others stand
//    in one closed list at the end, so nobody wonders where hospitals are.
//  • Folds to a strip of icons; the browser remembers it.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { districtRoute } from "@/components/district/shell/path";
import { useFreshness } from "@/hooks/useFreshness";
import { useModuleText } from "@/i18n/client";
import { hueClass } from "@/lib/design/hues";
import { districtTopics, topicHref } from "@/lib/topics";
import { TopicIcon } from "./TopicTile";
import s from "./side-menu.module.css";

// The folded flag. The page as published is unfolded; useSyncExternalStore
// reads the browser's own choice after that without a mismatch.
const KEY = "ftp.railCollapsed";
const listeners = new Set<() => void>();
function readFolded(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
function writeFolded(next: boolean) {
  try {
    window.localStorage.setItem(KEY, next ? "1" : "0");
  } catch {
    /* no storage: the menu stays as it is */
  }
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export default function SideMenu({ base, stateSlug, districtSlug }: { base: string; stateSlug: string; districtSlug: string }) {
  const t = useTranslations("page_shell.topics");
  const mt = useModuleText();
  const current = districtRoute(usePathname()).module;
  const folded = useSyncExternalStore(subscribe, readFolded, () => false);
  const { groups, missing } = districtTopics(useFreshness(stateSlug, districtSlug).datasets);
  const inMissing = missing.some((m) => m.slug === current);
  const scroller = useRef<HTMLElement>(null);

  // The open topic is in view inside the menu; the page itself never moves.
  useEffect(() => {
    const box = scroller.current;
    const el = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !el) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 40 || top + el.offsetHeight > box.clientHeight - 16) box.scrollTop += top - box.clientHeight / 2;
  }, [current, folded]);

  const row = (slug: string, muted?: boolean) => {
    const name = mt.label(slug);
    return (
      <li key={slug}>
        <Link
          href={topicHref(base, slug)}
          className={`${hueClass(slug)} ${s.row}`}
          data-muted={muted}
          title={folded ? name : undefined}
          aria-label={folded ? name : undefined}
          aria-current={slug === current ? "page" : undefined}
        >
          <TopicIcon slug={slug} size="s" muted={muted} />
          {!folded && <span>{name}</span>}
        </Link>
      </li>
    );
  };

  const fold = folded ? t("unfold") : t("fold");
  const Fold = folded ? PanelLeftOpen : PanelLeftClose;
  return (
    <div className={s.column} data-side-menu={folded ? "folded" : "open"}>
      <nav ref={scroller} aria-label={t("groups")} className={s.menu} data-tour="district-topics">
        <button type="button" className={s.fold} title={fold} aria-label={fold} aria-expanded={!folded} onClick={() => writeFolded(!folded)}>
          <Fold size={18} aria-hidden />
        </button>
        {groups.map((g) => (
          <section key={g.key} aria-labelledby={folded ? undefined : `menu-${g.key}`} aria-label={folded ? mt.group(g.key) : undefined}>
            {!folded && <p id={`menu-${g.key}`} className={s.group}>{mt.group(g.key)}</p>}
            <ul className={s.list}>{g.topics.map((m) => row(m.slug))}</ul>
          </section>
        ))}
        {!folded && missing.length > 0 && (
          <details key={inMissing ? "in" : "out"} className={s.missing} open={inMissing}>
            <summary>{t("missingShort", { n: missing.length })}</summary>
            <ul className={s.list}>{missing.map((m) => row(m.slug, true))}</ul>
          </details>
        )}
      </nav>
    </div>
  );
}
