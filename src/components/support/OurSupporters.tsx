/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";

// OurSupporters — the first supporters on /support, most important first.
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { LoadingShell } from "@/components/district/ui";
import { apiQuery } from "@/lib/api-client";
import SupporterRows, { type SupporterRow } from "./SupporterRows";
import { publicName } from "./public-name";
import { groupSupporters } from "./supporter-order";

export const ALL_SUPPORTERS_URL = "/api/data/contributors?limit=500";
export interface AllSupporters {
  subscribers: SupporterRow[];
  oneTime: SupporterRow[];
  subscribersTotal?: number;
  oneTimeTotal?: number;
}

export default function OurSupporters() {
  const t = useTranslations("page_support");
  const { data, isLoading } = useQuery<AllSupporters>(apiQuery<AllSupporters>(ALL_SUPPORTERS_URL));
  if (isLoading) return <LoadingShell rows={4} />;
  const g = groupSupporters(data?.subscribers ?? [], data?.oneTime ?? []);
  const list = [...g.india, ...g.monthly, ...g.once].filter((s) => publicName(s.name)).slice(0, 6);
  if (list.length === 0) return null;
  return <SupporterRows list={list} first={6} label={t("supportersTitle")} />;
}
