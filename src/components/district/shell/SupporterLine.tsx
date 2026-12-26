/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One line at the end of every district page: who supports it, and the page
// with all of them; where no one does yet, the way to be the first. The
// names come with the page (district layout).
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { HandHeart } from "lucide-react";
import { useDistrictName, useFormat } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { supporterNames } from "@/lib/overview";

export default function SupporterLine({ base, stateSlug, districtSlug }: { base: string; stateSlug: string; districtSlug: string }) {
  const t = useTranslations("page_district-shell.end");
  const f = useFormat();
  const locale = useLocale();
  const place = useDistrictName(stateSlug, districtSlug);
  const { data } = useQuery(apiQuery(supporterNames(stateSlug, districtSlug)));
  const names = data?.names ?? [];
  const more = (data?.total ?? 0) - names.length;
  const some = names.length > 0;
  return (
    <Link href={some ? `${base}/contributors` : `/${locale}/support?tier=district&state=${stateSlug}&district=${districtSlug}`} className="ftp-end-link ftp-end-support">
      <HandHeart size={18} aria-hidden />
      <span>{some ? t("by", { names: [names.join(", "), more > 0 && t("more", { n: f.number(more) })].filter(Boolean).join(" ") }) : t("ask", { place })}</span>
    </Link>
  );
}
