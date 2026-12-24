/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ShellBottom — what the district layout puts under every topic and taluk
// page: "See also", then "How we know this" (#verify). The overview draws
// its own in its own order. The overview and the taluk pages also get the
// Share button here; a topic page has it in its own last row (PageActions).
"use client";

import { usePathname } from "next/navigation";
import ShareButton from "@/components/district/ShareButton";
import RelatedModules from "@/components/layout/RelatedModules";
import { districtRoute } from "./path";
import VerifyPanel from "./VerifyPanel";

export function ShellBottom({ base, stateSlug, districtSlug }: { base: string; stateSlug: string; districtSlug: string }) {
  const { kind } = districtRoute(usePathname());
  // The same column and padding as the page above it (ftp-page).
  if (kind === "overview") {
    return (
      <div className="ftp-dshell-end">
        <ShareButton />
      </div>
    );
  }
  return (
    <div className="ftp-dshell-end">
      {kind !== "module" && (
        <div style={{ marginBottom: 20 }}>
          <ShareButton />
        </div>
      )}
      <RelatedModules base={base} stateSlug={stateSlug} districtSlug={districtSlug} />
      <VerifyPanel stateSlug={stateSlug} districtSlug={districtSlug} />
    </div>
  );
}
