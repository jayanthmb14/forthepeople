/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 *
 * Session 12 v7 — /vote-district route.
 *
 * Lists all locked (not-yet-live) districts with search / state filter / sort.
 * Vote button increments the existing DistrictRequest counter via
 * /api/district-request POST.
 *
 * The header search autocomplete deep-links here with `?d=<slug>` to
 * pre-select a district; the browser reads it, so this page is one file. Metadata is translated ("page_vote").
 */

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import VoteDistrictPage from "@/components/vote-district/VoteDistrictPage";
import { getPlatformFacts } from "@/lib/platform-facts";
import { NUMBER_LOCALE } from "@/i18n/languages";
import { sharePreview } from "@/lib/share-preview";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "page_vote" });
  // The "N districts waiting" count comes from the registry, never typed by hand.
  const { comingDistricts } = getPlatformFacts();
  const title = t("metaTitle");
  const description = t("metaDescription", { n: new Intl.NumberFormat(NUMBER_LOCALE).format(comingDistricts) });
  return { title, description, ...sharePreview({ locale, path: "/vote-district", title, description }) };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <VoteDistrictPage locale={locale} />;
}
