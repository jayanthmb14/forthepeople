/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// HueScope — gives a district page the hue of its open topic, e.g.
// /…/mandya/weather → .ftp-hue-sky. The kit reads --hue, --hue-deep,
// --hue-pop and --hue-tint, so no page has to name its own colour.
"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { hueClass, moduleFromPath } from "@/lib/design/hues";

export default function HueScope({ className, children }: { className?: string; children: ReactNode }) {
  const slug = moduleFromPath(usePathname());
  return (
    <div className={`${className ?? ""} ${hueClass(slug)}`} data-module={slug}>
      {children}
    </div>
  );
}
