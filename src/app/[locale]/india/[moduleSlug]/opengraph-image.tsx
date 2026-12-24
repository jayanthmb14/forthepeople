/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The share picture of an India topic: the site's name and the topic's name.
 */

import { ImageResponse } from "next/og";
import { getIndiaModuleBySlug } from "@/lib/india/india-modules";

export const runtime = "edge";
export const alt = "An India topic on ForThePeople.in";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// next/og cannot read CSS variables: these are --ftp-text, --ftp-text-2 and --ftp-brand.
const TEXT = "#0F1B2D";
const TEXT_2 = "#4A5A70";
const BRAND = "#2563EB";

export default async function OgImage({ params }: { params: Promise<{ locale: string; moduleSlug: string }> }) {
  const { moduleSlug } = await params;
  const title = getIndiaModuleBySlug(moduleSlug)?.title ?? "India";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 700, color: BRAND }}>ForThePeople.in</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 700, lineHeight: 1.1, color: TEXT }}>{title}</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 34, color: TEXT_2 }}>India. Independent. Not a government website.</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
