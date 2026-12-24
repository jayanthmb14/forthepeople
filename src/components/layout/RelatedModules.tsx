/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// RelatedModules — "See also", one line of links at the end of a topic
// page: the topics in its registry `related` field (docs/MODULE-MAP.md), such
// as Govt offices near you and How to get certificates. Only topics with
// something to show in this district; pages with none draw nothing.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useFreshness } from "@/hooks/useFreshness";
import { useModuleText } from "@/i18n/client";
import { getRelatedModules } from "@/lib/constants/sidebar-modules";
import { topicHasContent } from "@/lib/freshness";
import { topicHref } from "@/lib/topics";
import { districtRoute } from "@/components/district/shell/path";

export default function RelatedModules({ base, stateSlug, districtSlug }: { base: string; stateSlug: string; districtSlug: string }) {
  const ts = useTranslations("sidebar");
  const mt = useModuleText();
  const { datasets } = useFreshness(stateSlug, districtSlug);
  const topic = districtRoute(usePathname()).module;
  const related = topic ? getRelatedModules(topic).filter((m) => topicHasContent(m.slug, datasets)) : [];
  if (related.length === 0) return null;

  return (
    <nav aria-labelledby="see-also" className="ftp-see-also">
      <h2 id="see-also">{ts("seeAlso")}</h2>
      <ul>
        {related.map((m) => (
          <li key={m.slug}>
            <Link href={topicHref(base, m.slug)}>{mt.label(m.slug)}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
