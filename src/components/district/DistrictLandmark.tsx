/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// A live district's landmark drawing (sugar cane for Mandya, Charminar for
// Hyderabad…), the same one on the home page and on the district page. A
// district without one gets a map pin. Hidden from screen readers: the
// district's name always stands beside it. No "use client", so server pages
// can draw it too.
import { createElement } from "react";
import { MapPin } from "lucide-react";
import { DISTRICT_ICONS } from "./icons";

export default function DistrictLandmark({ slug, size = 28 }: { slug: string; size?: number }) {
  const icon = DISTRICT_ICONS[slug];
  return icon ? createElement(icon, { size }) : <MapPin size={Math.round(size * 0.7)} aria-hidden />;
}
