/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The end of a topic page: related news, then the quiet Share / Compare row. Sources and
// the "not an official website" line are NOT here:
// the district layout adds one verification panel at the bottom of every
// page, so pages must not repeat them.
"use client";

import ModuleNews from "@/components/district/ModuleNews";
import { PageActions } from "@/components/district/page-kit";

export default function PageEnd({
  module,
  locale,
  state,
  district,
  shareText,
  onCsv,
  csvLabel,
  compare,
}: {
  /** Kept for callers; the words now come from page_pagekit. */
  ns?: string;
  module: string;
  locale: string;
  state: string;
  district: string;
  /** One translated sentence for the share sheet. */
  shareText?: string;
  onCsv?: () => void;
  csvLabel?: string;
  compare?: boolean;
}) {
  return (
    <>
      <ModuleNews district={district} state={state} locale={locale} module={module} />
      <div style={{ marginTop: 32 }}>
        <PageActions locale={locale} district={district} moduleSlug={module} shareText={shareText} onCsv={onCsv} csvLabel={csvLabel} compare={compare} />
      </div>
    </>
  );
}
