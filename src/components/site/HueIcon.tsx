/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// A small line icon in its tinted square. The kit's IconChip for server pages
// (no "use client", so a page may hand it the icon itself). Colour: `hue`, or
// that of the part of the page it stands in.
import type { ElementType } from "react";
import { hueClass, type Hue } from "@/lib/design/hues";

export default function HueIcon({ icon: Icon, hue, size = 40 }: { icon: ElementType; hue?: Hue; size?: number }) {
  return (
    <span aria-hidden className={`ftp-icon-chip${hue ? ` ${hueClass(hue)}` : ""}`} style={{ width: size, height: size, borderRadius: Math.round(size * 0.28) }}>
      <Icon size={Math.round(size * 0.52)} />
    </span>
  );
}
