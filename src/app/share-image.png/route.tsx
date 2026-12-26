/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The picture shown with every shared link (src/lib/share-preview.ts). One
// file for the whole site, drawn once at build time; the page's own title and
// sentence stand next to it, so it holds no counts and nothing that ages.
import { ImageResponse } from "next/og";
import { SHARE_IMAGE } from "@/lib/share-preview";

export const dynamic = "force-static";

// next/og cannot read CSS variables: these are --ftp-text, --ftp-text-2 and --ftp-brand.
const TEXT = "#0F1B2D";
const TEXT_2 = "#4A5A70";
const BRAND = "#2563EB";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80 }}>
        <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: BRAND }}>ForThePeople.in</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 88, fontWeight: 700, lineHeight: 1.15, color: TEXT }}>
            <div style={{ display: "flex" }}>Your district.</div>
            <div style={{ display: "flex" }}>Your data. Your right.</div>
          </div>
          <div style={{ display: "flex", marginTop: 32, fontSize: 34, color: TEXT_2 }}>Independent. Not a government website.</div>
        </div>
      </div>
    ),
    { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height },
  );
}
