/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ShellBottom — what the district layout puts under every topic and taluk
// page: "See also", then "How we know this" (#verify). The overview draws
// its own in its own order, so nothing is added there.
"use client";

import { usePathname } from "next/navigation";
import RelatedModules from "@/components/layout/RelatedModules";
import { districtRoute } from "./path";
import VerifyPanel from "./VerifyPanel";

export function ShellBottom({ base, stateSlug, districtSlug }: { base: string; stateSlug: string; districtSlug: string }) {
  if (districtRoute(usePathname()).kind === "overview") return null;
  return (
    <div className="ftp-dshell-end">
      <RelatedModules base={base} stateSlug={stateSlug} districtSlug={districtSlug} />
      <VerifyPanel stateSlug={stateSlug} districtSlug={districtSlug} />
    </div>
  );
}
