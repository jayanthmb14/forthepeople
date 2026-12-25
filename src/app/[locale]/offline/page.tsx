/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Lives under [locale] (route: /en/offline) so the service worker can
// precache a real 200 page; see public/sw.js. Text: "page_offline".

import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { House, WifiOff } from "lucide-react";
import ErrorScreen from "@/components/common/ErrorScreen";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "page_offline" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function OfflinePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "page_offline" });
  const te = await getTranslations({ locale, namespace: "errors" });
  return <ErrorScreen icon={WifiOff} title={t("title")} body={t("body")} links={[{ href: `/${locale}`, label: te("home"), icon: House }]} />;
}
