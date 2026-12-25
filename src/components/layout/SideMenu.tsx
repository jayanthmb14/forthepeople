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
//  • The six groups open and close, each with its icon and how many topics
//    it has; the group of the open page is open. Each topic has its emoji in
//    a chip of its own hue. The open topic has a tinted ground and a hue edge.
//  • Only topics with something to show (districtTopics). The others stand
//    in one closed list at the end, so nobody wonders where hospitals are.
//  • Folds to a strip of icons; the browser remembers it. Then the name of
//    the icon under the mouse or the keyboard stands beside it. That label
//    is outside the menu, whose scroll box would cut it off. A topic without
//    data keeps its icon while it is the open one.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { districtRoute } from "@/components/district/shell/path";
import { useFreshness } from "@/hooks/useFreshness";
import { useModuleText } from "@/i18n/client";
import { MODULE_GROUPS, type ModuleGroup, type ModuleGroupKey } from "@/lib/constants/sidebar-modules";
import { hueClass } from "@/lib/design/hues";
import { districtTopics, topicHref } from "@/lib/topics";
import { TopicIcon } from "./TopicTile";
import s from "./side-menu.module.css";

const GROUP = Object.fromEntries(MODULE_GROUPS.map((g) => [g.key, g])) as Record<ModuleGroupKey, ModuleGroup>;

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

  // Folded: the name beside the icon that is pointed at, or reached with the keyboard.
  const [tip, setTip] = useState<{ text: string; top: number } | null>(null);
  const showTip = (el: HTMLElement, text: string) => {
    const box = el.getBoundingClientRect();
    setTip({ text, top: box.top + box.height / 2 });
  };
  const named = (text: string) =>
    folded
      ? {
          "aria-label": text,
          onPointerEnter: (e: React.PointerEvent<HTMLElement>) => e.pointerType === "mouse" && showTip(e.currentTarget, text),
          onPointerLeave: () => setTip(null),
          onFocus: (e: React.FocusEvent<HTMLElement>) => e.currentTarget.matches(":focus-visible") && showTip(e.currentTarget, text),
          onBlur: () => setTip(null),
          onKeyDown: (e: React.KeyboardEvent) => e.key === "Escape" && setTip(null),
        }
      : {};

  const row = (slug: string, muted?: boolean) => {
    const name = mt.label(slug);
    return (
      <li key={slug}>
        <Link
          href={topicHref(base, slug)}
          className={`${hueClass(slug)} ${s.row}`}
          data-muted={muted}
          {...named(name)}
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
      <nav ref={scroller} aria-label={t("groups")} className={s.menu} data-tour="district-topics" onScroll={() => setTip(null)}>
        <button type="button" className={s.fold} aria-label={fold} title={folded ? undefined : fold} {...named(fold)} aria-expanded={!folded} onClick={() => { setTip(null); writeFolded(!folded); }}>
          <Fold size={18} aria-hidden />
        </button>
        {groups.map((g) => {
          const list = <ul className={s.list}>{g.topics.map((m) => row(m.slug))}</ul>;
          if (folded) return <div role="group" key={g.key} aria-label={mt.group(g.key)}>{list}</div>;
          // Open: the group of the page you are on, and Today. A new key when
          // the page moves to another group, so that one opens too.
          const here = g.topics.some((m) => m.slug === current);
          const { icon: Icon, hue } = GROUP[g.key];
          return (
            <details key={`${g.key}${here ? "-here" : ""}`} className={s.section} open={here || g.key === "today"}>
              <summary className={hueClass(hue)}>
                <Icon size={18} aria-hidden />
                <span>{mt.group(g.key)}</span>
                <span className={s.count}>{g.topics.length}</span>
              </summary>
              {list}
            </details>
          );
        })}
        {folded && current && inMissing && (
          <div role="group" aria-label={t("missingShort", { n: missing.length })}>
            <ul className={s.list}>{row(current, true)}</ul>
          </div>
        )}
        {!folded && missing.length > 0 && (
          <details key={inMissing ? "in" : "out"} className={s.missing} open={inMissing}>
            <summary>{t("missingShort", { n: missing.length })}</summary>
            <ul className={s.list}>{missing.map((m) => row(m.slug, true))}</ul>
          </details>
        )}
      </nav>
      {folded && tip && <span aria-hidden className={s.tip} style={{ top: tip.top }}>{tip.text}</span>}
    </div>
  );
}
