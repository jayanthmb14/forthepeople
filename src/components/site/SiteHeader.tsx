/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The header of every page that is not a district topic: title, the answer
// in one sentence, then one quiet line (date, source). Same look and classes
// as the kit's PageHeader (docs/DESIGN-SYSTEM.md). No "use client", so server
// pages can use it too.

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { scriptLang } from "@/lib/utils/script-lang";

export default function SiteHeader({
  title,
  titleLocal,
  description,
  meta,
  backHref,
  backLabel,
  children,
}: {
  /** The page's one <h1>. */
  title: React.ReactNode;
  /** Local-script name, shown beside the title (never machine-translated). */
  titleLocal?: string | null;
  /** The answer in one sentence. */
  description?: React.ReactNode;
  /** One quiet line under it: the date and the source. */
  meta?: React.ReactNode;
  /** For a page inside another one; needs `backLabel`. */
  backHref?: string;
  backLabel?: string;
  /** Buttons or links in a row under the text. */
  children?: React.ReactNode;
  /** Accepted from older pages, not drawn. */
  emoji?: string;
  chip?: string;
  icon?: LucideIcon;
}) {
  return (
    <header className="ftp-page-header">
      {backHref && backLabel && (
        <Link href={backHref} className="ftp-page-back">
          <ArrowLeft size={16} aria-hidden />
          {backLabel}
        </Link>
      )}
      <h1 className="ftp-page-title">
        {title}
        {titleLocal && (
          <>
            {" "}
            <span lang={scriptLang(titleLocal) ?? "und"} className="ftp-page-local">
              {titleLocal}
            </span>
          </>
        )}
      </h1>
      {description && <p className="ftp-page-desc">{description}</p>}
      {meta && <p className="ftp-page-meta" style={{ marginBottom: 0 }}>{meta}</p>}
      {children && <div className="ftp-page-actions">{children}</div>}
    </header>
  );
}
