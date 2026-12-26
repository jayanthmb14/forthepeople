/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// NewsList: every list of headlines on the site. A white list with thin
// dividers; the headline is never cut, and one grey line under it says who published it, when and what it is about.
//
// A row opens a detail sheet (`onOpen`, with the original story on its own
// button beside it) or is one link (`href`): other sites open in a new tab,
// `internal` links stay here. A long list shows its first rows, then "Show
// all N". Callers pass translated text.
"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { useShowAll } from "@/components/district/ui";
import { CategoryGlyph } from "@/components/graphics/CategoryGlyph";
import type { GlyphPick } from "@/components/graphics/category-map";
import s from "./NewsList.module.css";

/** Headlines shown before "Show all N". */
const FIRST_HEADLINES = 8;

export interface NewsRowItem {
  id: string;
  /** Already cleaned headline text. */
  headline: string;
  /** Language of the headline/summary when it differs from the page. */
  lang?: string;
  /** Optional summary under the headline, at most two lines. */
  summary?: string | null;
  /** Meta pieces, joined with " · ": publisher, <time>, topic. Empty ones are skipped. */
  meta: ReactNode[];
  /** What it is about (e.g. the topic page), at the end of the meta line. */
  tag?: ReactNode;
  /** A small picture of the topic before the headline (`newsStoryGlyph(story)`), in lists with mixed topics. */
  pick?: GlyphPick;
  /** The original story (or, with `internal`, a page on this site). */
  href?: string | null;
  /** `href` is a page on this site (no new tab). */
  internal?: boolean;
  /** Opens the story's detail sheet. The row becomes a button; `href` moves to the side button. */
  onOpen?: () => void;
}

export default function NewsList({
  items,
  newTabLabel,
  openOriginalLabel,
  flush = false,
  label,
}: {
  items: NewsRowItem[];
  /** Screen-reader note on external links: "(opens the original article in a new tab)". */
  newTabLabel: string;
  /** Accessible name of the side "open the original" button (rows with `onOpen`): "Open the story: <headline>". */
  openOriginalLabel?: (headline: string) => string;
  /** No own frame: the list sits inside a Card. */
  flush?: boolean;
  /** Accessible name of the list. */
  label?: string;
}) {
  const list = useShowAll(items, FIRST_HEADLINES);
  return (
    <>
      <ul className={`${s.list}${flush ? ` ${s.flush}` : ""}`} aria-label={label}>
        {list.rows.map((n) => (
          <NewsRow key={n.id} n={n} newTabLabel={newTabLabel} openOriginalLabel={openOriginalLabel} />
        ))}
      </ul>
      {list.button}
    </>
  );
}

function RowBody({ n, externalIcon }: { n: NewsRowItem; externalIcon: boolean }) {
  const meta = [...n.meta, n.tag].filter((m) => m !== null && m !== undefined && m !== false && m !== "");
  return (
    <>
      {n.pick && <CategoryGlyph pick={n.pick} size={36} chip className={s.pic} />}
      <span className={s.titleLine}>
        <span className={s.title} lang={n.lang}>
          {n.headline}
        </span>
        {externalIcon && <ExternalLink size={16} aria-hidden className={s.inlineIcon} />}
      </span>
      {n.summary && (
        <span className={s.summary} lang={n.lang}>
          {n.summary}
        </span>
      )}
      {meta.length > 0 && (
        <span className={s.meta}>
          {meta.map((m, i) => (
            <span key={i} className={s.metaItem}>
              {m}
              {i < meta.length - 1 && <span aria-hidden>·</span>}
            </span>
          ))}
        </span>
      )}
    </>
  );
}

function NewsRow({ n, newTabLabel, openOriginalLabel }: { n: NewsRowItem; newTabLabel: string; openOriginalLabel?: (headline: string) => string }) {
  const external = Boolean(n.href) && !n.internal;

  // Opens the sheet; the original story sits on its own button beside it.
  if (n.onOpen) {
    return (
      <li className={s.row}>
        <button type="button" className={n.pick ? `${s.main} ${s.withPic}` : s.main} onClick={n.onOpen} aria-haspopup="dialog">
          <RowBody n={n} externalIcon={false} />
        </button>
        {n.href && (
          <a
            href={n.href}
            target="_blank"
            rel="noopener noreferrer"
            className={s.ext}
            aria-label={`${openOriginalLabel?.(n.headline) ?? n.headline} ${newTabLabel}`}
          >
            <ExternalLink size={16} aria-hidden />
          </a>
        )}
      </li>
    );
  }

  if (n.href && n.internal) {
    return (
      <li className={s.row}>
        <Link href={n.href} className={n.pick ? `${s.main} ${s.withPic}` : s.main}>
          <RowBody n={n} externalIcon={false} />
        </Link>
      </li>
    );
  }

  if (n.href && external) {
    return (
      <li className={s.row}>
        <a href={n.href} target="_blank" rel="noopener noreferrer" className={n.pick ? `${s.main} ${s.withPic}` : s.main}>
          <RowBody n={n} externalIcon />
          <span className="sr-only"> {newTabLabel}</span>
        </a>
      </li>
    );
  }

  return (
    <li className={s.row}>
      <div className={n.pick ? `${s.main} ${s.withPic}` : s.main}>
        <RowBody n={n} externalIcon={false} />
      </div>
    </li>
  );
}
