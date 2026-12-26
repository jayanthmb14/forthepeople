/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ShellBottom — what the district layout puts under every page of a
// district, always in this order: Share, "See also", then one row: "How we
// know this" (#verify, opens under itself), who supports the page, and
// "Report a problem". A topic page has Share in its own last row
// (PageActions), and the overview at the top.
"use client";

import { usePathname } from "next/navigation";
import ReportButton from "@/components/common/ReportButton";
import ShareButton from "@/components/district/ShareButton";
import RelatedModules from "@/components/layout/RelatedModules";
import { FACT_TOPICS } from "@/lib/constants/sidebar-modules";
import { districtRoute } from "./path";
import SupporterLine from "./SupporterLine";
import VerifyPanel from "./VerifyPanel";

export function ShellBottom({ base, stateSlug, districtSlug }: { base: string; stateSlug: string; districtSlug: string }) {
  const { kind, module } = districtRoute(usePathname());
  return (
    <div className="ftp-dshell-end">
      {kind === "taluk" && (
        <div className="ftp-dshell-share">
          <ShareButton />
        </div>
      )}
      <RelatedModules base={base} stateSlug={stateSlug} districtSlug={districtSlug} />
      <div className="ftp-card ftp-end-row">
        {!(module && FACT_TOPICS.has(module)) && <VerifyPanel stateSlug={stateSlug} districtSlug={districtSlug} variant={kind === "overview" ? "overview" : undefined} />}
        <SupporterLine base={base} stateSlug={stateSlug} districtSlug={districtSlug} />
        <ReportButton inline />
      </div>
    </div>
  );
}
