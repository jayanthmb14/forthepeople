/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// 404 inside a language (/kn/…): inside the locale layout, so the header, the
// footer and the text follow the reader's language.
"use client";

import { useLocale, useTranslations } from "next-intl";
import { House, MapPinOff, Vote } from "lucide-react";
import ErrorScreen from "@/components/common/ErrorScreen";

export default function LocaleNotFound() {
  const t = useTranslations("errors");
  const locale = useLocale();
  return (
    <ErrorScreen
      icon={MapPinOff}
      title={t("notFoundTitle")}
      body={t("notFoundBody")}
      links={[
        { href: `/${locale}`, label: t("home"), icon: House },
        { href: `/${locale}/vote-district`, label: t("vote"), icon: Vote },
      ]}
    />
  );
}
