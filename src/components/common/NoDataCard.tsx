/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// NoDataCard — one sentence where a topic's list would be, when we have no
// rows for it. When the topic has nothing at all, the line under the title
// (StaleDataNotice) already says so with the official link, so nothing is
// drawn here: the same fact is never on the page twice.
"use client";

import { useTranslations } from "next-intl";
import { useFreshness } from "@/hooks/useFreshness";
import { useDistrictName } from "@/i18n/client";
import { topicHasContent } from "@/lib/freshness";

export default function NoDataCard({ module, district, state }: { module: string; district: string; state: string }) {
  const t = useTranslations("noData");
  const districtName = useDistrictName(state, district);
  const fresh = useFreshness(state, district);

  if (fresh.loading && fresh.datasets.length === 0) return null;
  if (fresh.primary(module)?.status === "not_collected" && !topicHasContent(module, fresh.datasets)) return null;
  return <p className="ftp-body ftp-prose">{t("generic.body", { district: districtName })}</p>;
}
