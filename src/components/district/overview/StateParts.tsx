/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The parts of a state's page that read data in the browser: the districts
// that are not open yet with their votes, and the state's supporters.
"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { useShowAll } from "@/components/district/ui";
import { useFormat } from "@/i18n/client";
import { apiQuery, apiUrl } from "@/lib/api-client";
import { requestCounts, type DistrictRequest } from "@/lib/overview";
import PlaceList, { type ListedPlace } from "./PlaceList";
import SupporterLines, { type NamedSupporter } from "./SupporterLines";
import s from "./overview.module.css";

/** Districts that are not open yet, most votes first. Each page takes a vote. */
export function DistrictsToCome({ stateSlug, stateName, places }: { stateSlug: string; stateName: string; places: (ListedPlace & { nameEn: string })[] }) {
  const t = useTranslations("page_state");
  const f = useFormat();
  const locale = useLocale();
  const { data } = useQuery(apiQuery<{ all: DistrictRequest[] }>("/api/district-request?all=1"));
  const votes = requestCounts(data?.all ?? [], stateName);
  const count = (p: { nameEn: string }) => votes.get(p.nameEn.toLowerCase()) ?? 0;
  const sorted = [...places]
    .sort((a, b) => count(b) - count(a))
    .map((p) => {
      const n = count(p);
      return n > 0 ? { ...p, note: t("votes", { n, count: f.number(n) }), noteLang: undefined } : p;
    });
  const { rows, button } = useShowAll(sorted, 12);
  return (
    <>
      <p className="ftp-body">{t("comingNote")}</p>
      <PlaceList places={rows} base={`/${locale}/${stateSlug}`} />
      {button}
      <p className={s.links}>
        <Link href={`/${locale}/vote-district`} className={s.link}>{t("voteAllStates")}</Link>
      </p>
    </>
  );
}

export function StateSupporters({ stateSlug }: { stateSlug: string }) {
  const locale = useLocale();
  const { data } = useQuery(
    apiQuery<{ contributors: NamedSupporter[] }>(apiUrl("/api/data/contributors", { type: "state-page", state: stateSlug, limit: 60 })),
  );
  return <SupporterLines supporters={data?.contributors} stateSlug={stateSlug} allHref={`/${locale}/contributors`} />;
}
