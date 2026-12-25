/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The frame of a page that is not about a district: the kit's ModulePage with
// the page's own colour on everything inside (icons, edges, bars).
import { ModulePage } from "@/components/district/ui";
import { hueClass, type Hue } from "@/lib/design/hues";

export default function SitePage({ hue, children }: { hue: Hue; children: React.ReactNode }) {
  return (
    <ModulePage>
      <div className={hueClass(hue)}>{children}</div>
    </ModulePage>
  );
}
