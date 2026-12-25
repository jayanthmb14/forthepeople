/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A topic, drawn the same way everywhere: its one emoji in a chip tinted
// with its own hue, then its name (docs/DESIGN-SYSTEM.md, v7).
//
//   TopicIcon  the chip alone: side menu, page title, search result
//   TopicChip  a pill link: the row under the tabs, "See also"
//   TopicTile  a tile link: "All topics", the overview
//
// Names come from the reader's language unless `label` is given; the emoji
// from sidebar-modules.ts, the hue from lib/design/hues.ts.
"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useModuleText } from "@/i18n/client";
import { getModule } from "@/lib/constants/sidebar-modules";
import { hueClass } from "@/lib/design/hues";
import s from "./topic.module.css";

/** 24 px in menus, 36 in tiles, 44 beside a page title. */
export type TopicIconSize = "s" | "m" | "l";

export function TopicIcon({ slug, size = "m", muted }: { slug: string; size?: TopicIconSize; /** Grey: nothing collected yet. */ muted?: boolean }) {
  return (
    <span aria-hidden className={`${hueClass(slug)} ftp-emoji ${s.icon}`} data-size={size} data-muted={muted || undefined}>
      {getModule(slug)?.emoji}
    </span>
  );
}

export interface TopicLinkProps {
  slug: string;
  href: string;
  /** Instead of the topic's own name. */
  label?: ReactNode;
  /** The page you are on. */
  current?: boolean;
  onClick?: () => void;
}

export function TopicChip({ slug, href, label, current, onClick }: TopicLinkProps) {
  const mt = useModuleText();
  return (
    <Link href={href} onClick={onClick} className={`${hueClass(slug)} ${s.chip}`} aria-current={current ? "page" : undefined}>
      <span aria-hidden className={`ftp-emoji ${s.chipEmoji}`}>{getModule(slug)?.emoji}</span>
      {label ?? mt.label(slug)}
    </Link>
  );
}

export function TopicTile({ slug, href, label, note, current, muted, onClick }: TopicLinkProps & { /** A second, smaller line. */ note?: ReactNode; muted?: boolean }) {
  const mt = useModuleText();
  return (
    <Link href={href} onClick={onClick} className={`${hueClass(slug)} ${s.tile}`} data-muted={muted || undefined} aria-current={current ? "page" : undefined}>
      <TopicIcon slug={slug} muted={muted} />
      <span className={s.tileText}>
        <span className={s.tileName}>{label ?? mt.label(slug)}</span>
        {note && <span className={s.tileNote}>{note}</span>}
      </span>
    </Link>
  );
}
