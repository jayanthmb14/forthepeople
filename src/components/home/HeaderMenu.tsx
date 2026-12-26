/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The header's menu, last in the bar at every size: the pages that are not
// about one place, each with a small icon in its colour. A page that the bar
// itself shows on a wider screen (`inBar`) is left out of the menu there.
// Escape, a click outside or a tap on a link closes it.
"use client";

import Link from "next/link";
import { useCallback, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeftRight, Heart, IndianRupee, Info, Landmark, Lightbulb, MapPin, Menu, Search, X } from "lucide-react";
import { hueClass } from "@/lib/design/hues";
import { focusFirstItem, onMenuKeyDown, usePopover } from "./use-popover";
import styles from "./chrome.module.css";

const LINKS = [
  ["india", "indiaDashboard", Landmark, "indigo", "laptop"],
  ["prices", "pricesToday", IndianRupee, "amber"],
  ["compare", "compare", ArrowLeftRight, "teal"],
  ["vote-district", "voteDistrict", MapPin, "blue"],
  ["features", "voteFeatures", Lightbulb, "yellow", "wide"],
  ["support", "supportProject", Heart, "rose", "laptop"],
  ["about", "aboutUs", Info, "slate"],
] as const;

/** `onSearch` opens the search; the menu offers it where the bar has no room for its button. */
export default function HeaderMenu({ onSearch }: { onSearch: () => void }) {
  const t = useTranslations("header");
  const tf = useTranslations("footer2");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const close = useCallback(() => setOpen(false), []);
  usePopover(open, close, wrap, button);

  return (
    <div ref={wrap} className={styles.menu}>
      <button
        ref={button}
        type="button"
        className={styles.menuBtn}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t("menuAria")}
        onClick={() => setOpen((x) => !x)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            focusFirstItem(panel);
          }
        }}
      >
        {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
      </button>
      {open && (
        <div ref={panel} id={panelId} className={styles.menuPanel} onKeyDown={onMenuKeyDown}>
          <ul>
            <li className={styles.menuSearch}>
              <button
                type="button"
                data-menu-item
                aria-haspopup="dialog"
                onClick={() => {
                  close();
                  onSearch();
                }}
              >
                <span aria-hidden className={`${hueClass("blue")} ${styles.menuIcon}`}>
                  <Search size={18} />
                </span>
                {t("searchHint")}
              </button>
            </li>
            {LINKS.map(([path, key, Icon, hue, inBar]) => (
              <li key={path} data-in-bar={inBar}>
                <Link href={`/${locale}/${path}`} onClick={close} data-menu-item>
                  <span aria-hidden className={`${hueClass(hue)} ${styles.menuIcon}`}>
                    <Icon size={18} />
                  </span>
                  {tf(key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
