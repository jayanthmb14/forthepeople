/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The header of every page that is not a district topic: icon, title, the
// answer in one sentence, then one quiet line (date, source), in a white card
// with an edge in the page's colour. Same look and classes as the kit's
// PageHeader (docs/DESIGN-SYSTEM.md). No "use client", so server pages can use
// it too.

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ElementType } from "react";
import { hueClass, type Hue } from "@/lib/design/hues";
import { scriptLang } from "@/lib/utils/script-lang";

export default function SiteHeader({
  title,
  icon: Icon,
  hue,
  titleLocal,
  description,
  meta,
  backHref,
  backLabel,
  children,
}: {
  /** The page's one <h1>. */
  title: React.ReactNode;
  /** The picture of the page, a line icon. */
  icon?: ElementType;
  /** The page's colour, when SitePage does not set it. */
  hue?: Hue;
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
}) {
  return (
    <header className={`ftp-page-header${hue ? ` ${hueClass(hue)}` : ""}`}>
      {backHref && backLabel && (
        <Link href={backHref} className="ftp-page-back">
          <ArrowLeft size={16} aria-hidden />
          {backLabel}
        </Link>
      )}
      <div className="ftp-card ftp-edge-left ftp-page-card">
        {Icon && (
          <span className="ftp-icon-chip ftp-page-chip" aria-hidden>
            <Icon size={24} />
          </span>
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
      </div>
    </header>
  );
}
